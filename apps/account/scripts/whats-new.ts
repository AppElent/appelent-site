// The maintainer's tool for the portal's "Wat is er nieuw" tab (APP-628).
// The daily maintainer round runs it where developer-home's `changelog`
// branch is readable; the steps are in content/whats-new/README.md (and the
// maintainer round's control-room-releases notes). From the repository root:
//
//   pnpm whats-new pending <changelog.json> [--since YYYY-MM-DD]
//       The user-facing rows no digest has handled yet, per app and week
//       file, as JSON. Default: from the Monday four weeks back. A week whose
//       rows went into more than one release gets one key per release:
//       `<week>` for the first, `<week>.v<version>` or
//       `<week>.web-<YYYY-MM-DD>` for another. A release keeps its file; a
//       change without a version waits until it is on the web.
//   pnpm whats-new shot <app> <week> <slug> <url-or-file>
//       Copies one screenshot into content/whats-new/<app>/img/, resized to
//       WebP under 150 KB, and prints the `screenshots[]` entry to paste.
//       Behind a proxy, set NODE_USE_ENV_PROXY=1 or pass a downloaded file.
//   pnpm whats-new sync <changelog.json>
//       Recomputes every week's stage, since, version and unreleased from the
//       rows in sources.json, and gives every change without an id its id
//       (`<week file>#<n>`, APP-1984). Text and existing ids are never
//       touched. Warns about a file whose rows went into more than one
//       release: split it.
//
// Each app folder holds `<yyyy>-W<ww>.json` (the digest the page shows; one
// `<yyyy>-W<ww>.v<version>.json` beside it per older release of that week) and
// `sources.json` (file name → the changelog row ids it covers, shown or skipped;
// never bundled, so no PR number reaches the page).
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import {
  CHANGE_ID,
  compareVersions,
  isoWeek,
  isWeekFile,
  MAX_SCREENSHOT_BYTES,
  type Stage,
  stages,
  weekOfFile,
  weekStart,
} from '../src/whats-new/digest.ts'

// apps.ts imports the app icons, which plain Node cannot load. Helm has no
// account-portal page, but the public site and the feed carry its digests.
export const appIds = [
  'gather',
  'foundry',
  'fairway',
  'arcade',
  'helm',
] as const

export const CONTENT = fileURLToPath(
  new URL('../../../content/whats-new/', import.meta.url),
)

interface StageEntry {
  at: string | null
}
export interface ChangelogRow {
  id: string
  app: string
  type: string
  title: string
  summary: string | null
  userFacing: boolean
  mergedAt: string
  screenshots: string[]
  version: string | null
  unreleased: boolean | null
  stages: {
    web: StageEntry | null
    preview: StageEntry | null
    production: StageEntry | null
    store: StageEntry | null
  }
}

const readJson = (path: string): unknown =>
  JSON.parse(readFileSync(path, 'utf8'))
const writeJson = (path: string, value: unknown) =>
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`)

export function readRows(path: string): ChangelogRow[] {
  const data = readJson(path) as { rows?: ChangelogRow[] }
  if (!Array.isArray(data.rows)) throw new Error(`${path}: no "rows"`)
  return data.rows
}

export const sourcesPath = (app: string) => join(CONTENT, app, 'sources.json')
export function readSources(app: string): Record<string, string[]> {
  const path = sourcesPath(app)
  return existsSync(path) ? (readJson(path) as Record<string, string[]>) : {}
}

/** The furthest stage a row reached: store, app update, or the web app. */
export function rowStage(row: ChangelogRow): Stage | null {
  if (row.stages.store) return 'store'
  if (row.stages.production) return 'app'
  if (row.stages.web) return 'web'
  return null
}
const stageEntry = (row: ChangelogRow, stage: Stage) =>
  row.stages[stage === 'app' ? 'production' : stage]

/** A week's release facts from its rows: what every change reached. */
export function weekFacts(rows: ChangelogRow[]) {
  let stage: Stage | null = rows.length ? 'store' : null
  for (const row of rows) {
    const reached = rowStage(row)
    if (
      reached === null ||
      (stage && stages.indexOf(reached) < stages.indexOf(stage))
    )
      stage = reached
    if (stage === null) break
  }
  const dates = stage
    ? rows
        .map((row) => stageEntry(row, stage)?.at)
        .filter((at): at is string => typeof at === 'string')
        .sort()
    : []
  const versions = rows
    .map((row) => row.version)
    .filter((v): v is string => typeof v === 'string')
    .sort(compareVersions)
  return {
    stage,
    since: dates.at(-1)?.slice(0, 10) ?? null,
    version: versions.at(-1) ?? null,
    unreleased: rows.some((row) => row.unreleased === true),
  }
}

const webDay = (row: ChangelogRow) => row.stages.web?.at?.slice(0, 10) ?? null

/**
 * The release a row belongs to: its version, or for a row without one the web
 * deploy of its day (`web-YYYY-MM-DD`); null while it is not on the web yet.
 */
export function releaseOf(row: ChangelogRow): string | null {
  if (row.version) return row.version
  const day = webDay(row)
  return day ? `web-${day}` : null
}

/**
 * The week file each row of one week goes in, one file per release, or null
 * for a row without a version that is not on the web yet (it waits). A
 * release keeps the file it already has in `sources`, so a file never changes
 * release. A new release takes `<week>` while no release has it (the newest
 * first), else `<week>.v<version>` or `<week>.web-<YYYY-MM-DD>`. Pass every
 * user-facing row of the week, handled ones too.
 */
export function releaseFiles(
  week: string,
  rows: readonly ChangelogRow[],
  sources: Record<string, readonly string[]> = {},
): Map<ChangelogRow, string | null> {
  const fileOf = new Map<string, string>()
  for (const [file, ids] of Object.entries(sources))
    if (weekOfFile(file) === week) for (const id of ids) fileOf.set(id, file)
  const files = new Map<string, string>()
  for (const row of rows) {
    const release = releaseOf(row)
    const file = fileOf.get(row.id)
    if (release && file && !files.has(release)) files.set(release, file)
  }
  const newestFirst = [
    ...new Set(rows.map(releaseOf).filter((r): r is string => r !== null)),
  ].sort((a, b) => {
    const web = (r: string) => r.startsWith('web-')
    if (web(a) !== web(b)) return web(a) ? 1 : -1
    return web(a) ? b.localeCompare(a) : compareVersions(b, a)
  })
  for (const release of newestFirst) {
    if (files.has(release)) continue
    const taken = new Set(files.values())
    files.set(
      release,
      !taken.has(week)
        ? week
        : release.startsWith('web-')
          ? `${week}.${release}`
          : `${week}.v${release}`,
    )
  }
  return new Map(
    rows.map((row) => {
      const release = releaseOf(row)
      return [row, release ? (files.get(release) ?? week) : null]
    }),
  )
}

/** The releases of the rows in one file, when there is more than one. */
export function mixedReleases(rows: readonly ChangelogRow[]): string[] {
  const releases = [
    ...new Set(rows.map(releaseOf).filter((r): r is string => r !== null)),
  ].sort()
  return releases.length > 1 ? releases : []
}

export function pending(rows: ChangelogRow[], since: string) {
  const out: Record<string, Record<string, unknown[]>> = {}
  for (const app of appIds) {
    const sources = readSources(app)
    const handled = new Set(Object.values(sources).flat())
    // Every user-facing row of a week, handled or not, decides its file names.
    const byWeek = new Map<string, ChangelogRow[]>()
    for (const row of rows) {
      if (row.app !== app || !row.userFacing) continue
      const week = isoWeek(row.mergedAt)
      byWeek.set(week, [...(byWeek.get(week) ?? []), row])
    }
    for (const [week, list] of byWeek) {
      for (const [row, file] of releaseFiles(week, list, sources)) {
        if (file === null || handled.has(row.id)) continue
        if (row.mergedAt.slice(0, 10) < since) continue
        out[app] ??= {}
        out[app][file] ??= []
        out[app][file].push({
          id: row.id,
          type: row.type,
          title: row.title,
          summary: row.summary,
          screenshots: row.screenshots,
          mergedAt: row.mergedAt,
          version: row.version,
        })
      }
    }
  }
  return out
}

type Change = Record<string, unknown> & { id?: unknown }

/** Every change id written in an app's week files. */
function appChangeIds(app: string): string[] {
  const dir = join(CONTENT, app)
  if (!existsSync(dir)) return []
  return readdirSync(dir)
    .filter(isWeekFile)
    .flatMap((file) => {
      const d = readJson(join(dir, file)) as { new?: unknown; fixed?: unknown }
      return [d.new, d.fixed]
        .flatMap((v) => (Array.isArray(v) ? (v as Change[]) : []))
        .flatMap((c) => (typeof c?.id === 'string' ? [c.id] : []))
    })
}

/**
 * Gives each change of a week file that has no id the next free number for
 * that file, new items first: `<name>#<n>`. Ids already there stay, so a
 * change keeps its id when its text is edited (APP-1984). `taken` holds the
 * ids in the app's other files: a change moved out keeps its id, so its
 * number is never handed out again.
 */
export function stampIds(
  name: string,
  news: readonly Change[],
  fixed: readonly Change[],
  taken: Iterable<string> = [],
): { new: Change[]; fixed: Change[] } {
  const ids = [...[...news, ...fixed].map((c) => c.id), ...taken].filter(
    (id): id is string => typeof id === 'string' && CHANGE_ID.test(id),
  )
  const used = ids
    .filter((id) => id.startsWith(`${name}#`))
    .map((id) => Number(id.slice(name.length + 1)))
  let next = Math.max(0, ...used) + 1
  // The id leads, so it reads first in the file.
  const stamp = (c: Change) =>
    c.id === undefined ? { id: `${name}#${next++}`, ...c } : c
  return { new: news.map(stamp), fixed: fixed.map(stamp) }
}

/** Rewrites the release facts of every week file; returns the files changed. */
export function sync(rows: ChangelogRow[]): {
  changed: string[]
  mixed: string[]
} {
  const byId = new Map(rows.map((row) => [row.id, row]))
  const changed: string[] = []
  const mixed: string[] = []
  for (const app of appIds) {
    const sources = readSources(app)
    const taken = appChangeIds(app)
    for (const [name, ids] of Object.entries(sources)) {
      const path = join(CONTENT, app, `${name}.json`)
      if (!existsSync(path)) continue
      // Developer-only rows are listed but never decide what readers see.
      const found = ids
        .map((id) => byId.get(id))
        .filter((r): r is ChangelogRow => r?.userFacing === true)
      const versions = mixedReleases(found)
      if (versions.length)
        mixed.push(`${app}/${name}.json: ${versions.join(', ')}`)
      const facts = weekFacts(found)
      const digest = readJson(path) as Record<string, unknown>
      const list = (v: unknown) => (Array.isArray(v) ? (v as Change[]) : [])
      const next: Record<string, unknown> = {
        ...digest,
        ...facts,
        ...stampIds(name, list(digest.new), list(digest.fixed), taken),
      }
      if (JSON.stringify(next) !== JSON.stringify(digest)) {
        writeJson(path, {
          week: next.week,
          stage: next.stage,
          since: next.since,
          version: next.version,
          unreleased: next.unreleased,
          new: next.new,
          fixed: next.fixed,
        })
        changed.push(`${app}/${name}.json`)
      }
    }
  }
  return { changed, mixed }
}

/** A full-page capture keeps its top, at most a tall phone screen's shape. */
const TALLEST = 2.17

/** Resized WebP under the size limit: smaller quality first, then smaller. */
export async function screenshot(input: Buffer) {
  const meta = await sharp(input).metadata()
  const tall =
    meta.width && meta.height && meta.height > meta.width * TALLEST
      ? {
          left: 0,
          top: 0,
          width: meta.width,
          height: Math.round(meta.width * TALLEST),
        }
      : null
  for (const [box, quality] of [
    [1400, 80],
    [1400, 70],
    [1200, 65],
    [1000, 60],
  ] as const) {
    const image = sharp(input)
    if (tall) image.extract(tall)
    const { data, info } = await image
      .resize({
        width: Math.round(box * 0.6),
        height: box,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality })
      .toBuffer({ resolveWithObject: true })
    if (data.length <= MAX_SCREENSHOT_BYTES)
      return { data, width: info.width, height: info.height }
  }
  throw new Error('Could not get the screenshot under 150 KB')
}

async function main(args: string[]) {
  const [command, ...rest] = args
  if (command === 'pending' && rest[0]) {
    const flag = rest.indexOf('--since')
    const fourWeeksBack = new Date(
      Date.parse(weekStart(isoWeek(Date.now()))) - 28 * 86_400_000,
    )
      .toISOString()
      .slice(0, 10)
    const since = flag >= 0 ? (rest[flag + 1] ?? '') : fourWeeksBack
    console.log(JSON.stringify(pending(readRows(rest[0]), since), null, 2))
    return
  }
  if (command === 'sync' && rest[0]) {
    const { changed, mixed } = sync(readRows(rest[0]))
    console.log(changed.length ? changed.join('\n') : 'Nothing changed.')
    for (const line of mixed)
      console.error(`More than one release, split the file: ${line}`)
    return
  }
  if (command === 'shot' && rest.length === 4) {
    const [app = '', week = '', slug = '', source = ''] = rest
    if (!(appIds as readonly string[]).includes(app))
      throw new Error(`Unknown app: ${app}`)
    weekStart(week)
    if (!/^[a-z0-9][a-z0-9-]*$/.test(slug))
      throw new Error('slug: lower case letters, digits and dashes')
    const input = /^https?:\/\//.test(source)
      ? Buffer.from(
          await (async () => {
            const res = await fetch(source)
            if (!res.ok) throw new Error(`${source}: HTTP ${res.status}`)
            return res.arrayBuffer()
          })(),
        )
      : readFileSync(source)
    const shot = await screenshot(input)
    const dir = join(CONTENT, app, 'img')
    mkdirSync(dir, { recursive: true })
    const file = `${week.toLowerCase()}-${slug}.webp`
    writeFileSync(join(dir, file), shot.data)
    console.log(
      JSON.stringify({
        file,
        width: shot.width,
        height: shot.height,
        alt: { nl: '', en: '' },
      }),
    )
    return
  }
  console.error(
    'Usage: pnpm whats-new pending <changelog.json> [--since YYYY-MM-DD]\n' +
      '       pnpm whats-new shot <app> <week> <slug> <url-or-file>\n' +
      '       pnpm whats-new sync <changelog.json>',
  )
  process.exit(2)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2))
}

/** For the content test: every image file of an app. */
export const imageFiles = (app: string) => {
  const dir = join(CONTENT, app, 'img')
  return existsSync(dir) ? readdirSync(dir) : []
}
