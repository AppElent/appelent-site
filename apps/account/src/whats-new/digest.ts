// "What's new" (APP-628): a written weekly digest per app, stored as
// `content/whats-new/<app>/<yyyy>-W<ww>.json` with its screenshots beside it
// in `img/`. A week whose changes went into more than one release has one
// file per release: `<yyyy>-W<ww>.json` for the newest and
// `<yyyy>-W<ww>.<label>.json`, such as `2026-W48.v1.0.0.json`, for each other
// (APP-1947). Pure: the portal (content.ts) and the maintainer script
// (scripts/whats-new.ts) both parse and filter through here.
import type { Locale } from '../i18n/core.ts'

export type Localized = Record<Locale, string>

/** How far a week's changes got for everyone: web app, app update, store. */
export const stages = ['web', 'app', 'store'] as const
export type Stage = (typeof stages)[number]

export interface Screenshot {
  /** File name in the app's `img/` folder. */
  file: string
  width: number
  height: number
  alt: Localized
}

/**
 * A change's id, `<week file>#<n>` (APP-1984): `pnpm whats-new sync` stamps
 * it once and it never changes, so an app that noted the change still knows
 * it after its text is edited. The feed carries it.
 */
type WithId = { id?: string }

/** A fix line: its text, with its id. */
export type FixedLine = Localized & WithId

export interface NewItem extends WithId {
  title: Localized
  body: Localized
  screenshots: Screenshot[]
}

export interface WeekDigest {
  /** ISO week, `2026-W47`; the file name starts with it. */
  week: string
  /** The stage every change of the week reached; null: not out yet. */
  stage: Stage | null
  /** `YYYY-MM-DD` the week reached that stage, when known. */
  since: string | null
  /** Semver of the release the week belongs to, when known. */
  version: string | null
  /** The version is not in the App Store yet. */
  unreleased: boolean
  new: NewItem[]
  fixed: FixedLine[]
}

export const MAX_SCREENSHOT_BYTES = 150_000
const WEEK = /^(\d{4})-W(\d{2})$/
/** A week file's name without `.json`: the week, then an optional label. */
const FILE = /^(\d{4}-W\d{2})(?:\.([a-z0-9][a-z0-9.-]*))?$/
export const isWeekFile = (file: string) =>
  file.endsWith('.json') && FILE.test(file.slice(0, -5))
/** `2026-W48.v1.0.0` → `2026-W48`; null when it is not a week file's name. */
export const weekOfFile = (name: string) => FILE.exec(name)?.[1] ?? null
const DAY = /^\d{4}-\d{2}-\d{2}$/
const SEMVER = /^\d+\.\d+\.\d+$/
const IMAGE = /^[a-z0-9][a-z0-9-]*\.(webp|jpg)$/
/** `2026-W48#3`, `2026-W48.v1.0.0#1`. */
export const CHANGE_ID = /^\d{4}-W\d{2}(?:\.[a-z0-9][a-z0-9.-]*)?#[1-9]\d*$/

export const isDay = (value: unknown): value is string =>
  typeof value === 'string' &&
  DAY.test(value) &&
  !Number.isNaN(Date.parse(value))

/** Monday of an ISO week, as `YYYY-MM-DD`. */
export function weekStart(week: string): string {
  const match = WEEK.exec(week)
  if (!match) throw new Error(`Not an ISO week: ${week}`)
  const year = Number(match[1])
  const jan4 = Date.UTC(year, 0, 4)
  const monday1 = jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * 86_400_000
  const ms = monday1 + (Number(match[2]) - 1) * 7 * 86_400_000
  return new Date(ms).toISOString().slice(0, 10)
}

/** Sunday of an ISO week, as `YYYY-MM-DD`. */
export const weekEnd = (week: string) =>
  new Date(Date.parse(weekStart(week)) + 6 * 86_400_000)
    .toISOString()
    .slice(0, 10)

/** The ISO week a moment falls in (UTC), `2026-W47`. */
export function isoWeek(at: string | number | Date): string {
  const date = new Date(at)
  const day = Date.UTC(
    date.getUTCFullYear(),
    date.getUTCMonth(),
    date.getUTCDate(),
  )
  // The Thursday of this week decides the year.
  const thursday = new Date(
    day + (3 - ((new Date(day).getUTCDay() + 6) % 7)) * 86_400_000,
  )
  const year = thursday.getUTCFullYear()
  const week =
    Math.floor((thursday.getTime() - Date.UTC(year, 0, 1)) / 86_400_000 / 7) + 1
  return `${year}-W${String(week).padStart(2, '0')}`
}

/** Semver compare, newest first when sorting with `(a, b) => compare(b, a)`. */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number)
  const pb = b.split('.').map(Number)
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0)
    if (d !== 0) return d
  }
  return 0
}

/** "1.1.0" reads "1.1"; a patch release keeps its patch. */
export const shortVersion = (version: string) =>
  version.endsWith('.0') ? version.slice(0, -2) : version

// ---------- Parsing ----------

type Problems = string[]

function localized(value: unknown, where: string, problems: Problems) {
  const v = value as Partial<Localized> | null
  if (
    typeof v !== 'object' ||
    v === null ||
    typeof v.nl !== 'string' ||
    typeof v.en !== 'string' ||
    !v.nl.trim() ||
    !v.en.trim()
  ) {
    problems.push(`${where}: needs non-empty "nl" and "en"`)
    return { nl: '', en: '' }
  }
  return { nl: v.nl, en: v.en }
}

/** `{ id }` when the entry has one; a wrong id is a problem. */
function changeId(value: unknown, where: string, problems: Problems): WithId {
  const id = (value as { id?: unknown } | null)?.id
  if (id === undefined) return {}
  if (typeof id === 'string' && CHANGE_ID.test(id)) return { id }
  problems.push(`${where}.id: "<week file>#<n>", written by sync`)
  return {}
}

/**
 * Validates one week file. Returns the digest and every problem found, so the
 * content test can list them all; the portal drops a file with problems.
 */
export function parseWeek(
  raw: unknown,
  name: string,
): { digest: WeekDigest; problems: string[] } {
  const problems: Problems = []
  const r = (raw ?? {}) as Record<string, unknown>
  const week = weekOfFile(name) ?? name
  if (!WEEK.test(week))
    problems.push(`file name: "${name}" is not YYYY-Www or YYYY-Www.<label>`)
  if (r.week !== week) problems.push(`week: must be "${week}"`)
  /** The value when `ok`, else null and a problem. */
  const check = <T>(value: unknown, ok: boolean, problem: string) => {
    if (ok) return value as T
    problems.push(problem)
    return null
  }
  const stage = check<Stage | null>(
    r.stage,
    r.stage === null || stages.includes(r.stage as Stage),
    'stage: web, app, store or null',
  )
  const since = check<string | null>(
    r.since,
    r.since === null || isDay(r.since),
    'since: YYYY-MM-DD or null',
  )
  const version = check<string | null>(
    r.version,
    r.version === null ||
      (typeof r.version === 'string' && SEMVER.test(r.version)),
    'version: x.y.z or null',
  )
  if (typeof r.unreleased !== 'boolean') problems.push('unreleased: boolean')
  const news = Array.isArray(r.new) ? r.new : []
  if (!Array.isArray(r.new)) problems.push('new: must be a list')
  const fixedRaw = Array.isArray(r.fixed) ? r.fixed : []
  if (!Array.isArray(r.fixed)) problems.push('fixed: must be a list')
  if (news.length + fixedRaw.length === 0) problems.push('the week is empty')
  if (news.length > 6) problems.push('new: at most 6 items')

  const digest: WeekDigest = {
    week,
    stage,
    since,
    version,
    unreleased: r.unreleased === true,
    new: news.map((item: unknown, i: number) => {
      const it = (item ?? {}) as Record<string, unknown>
      const shots = Array.isArray(it.screenshots) ? it.screenshots : []
      if (!Array.isArray(it.screenshots))
        problems.push(`new[${i}].screenshots: must be a list`)
      if (shots.length > 2) problems.push(`new[${i}]: at most 2 screenshots`)
      return {
        ...changeId(it, `new[${i}]`, problems),
        title: localized(it.title, `new[${i}].title`, problems),
        body: localized(it.body, `new[${i}].body`, problems),
        screenshots: shots.map((shot: unknown, j: number) => {
          const s = (shot ?? {}) as Record<string, unknown>
          const where = `new[${i}].screenshots[${j}]`
          if (typeof s.file !== 'string' || !IMAGE.test(s.file))
            problems.push(`${where}.file: a .webp or .jpg name in img/`)
          for (const key of ['width', 'height'] as const) {
            const n = s[key]
            if (typeof n !== 'number' || !Number.isInteger(n) || n <= 0)
              problems.push(`${where}.${key}: a positive integer`)
          }
          return {
            file: String(s.file),
            width: Number(s.width),
            height: Number(s.height),
            alt: localized(s.alt, `${where}.alt`, problems),
          }
        }),
      }
    }),
    fixed: fixedRaw.map((line: unknown, i: number) => ({
      ...changeId(line, `fixed[${i}]`, problems),
      ...localized(line, `fixed[${i}]`, problems),
    })),
  }
  // The page keys items by their English text.
  const keys = [
    ...digest.new.map((n) => n.title.en),
    ...digest.fixed.map((f) => f.en),
  ]
  for (const key of new Set(keys.filter((k, i) => keys.indexOf(k) !== i)))
    problems.push(`"${key}": appears twice in the week`)
  const ids = changeIds(digest)
  for (const id of new Set(ids.filter((k, i) => ids.indexOf(k) !== i)))
    problems.push(`id "${id}": appears twice in the week`)
  for (const text of textOf(digest)) {
    const leak = leaks(text)
    if (leak) problems.push(`"${text}": ${leak}`)
  }
  return { digest, problems }
}

/** The ids of a digest's changes, in order. */
export const changeIds = (d: WeekDigest): string[] =>
  [...d.new, ...d.fixed].flatMap((c) => (c.id ? [c.id] : []))

/** Every visible string of a digest. */
export function textOf(d: WeekDigest): string[] {
  return [
    ...d.new.flatMap((n) => [
      n.title.nl,
      n.title.en,
      n.body.nl,
      n.body.en,
      ...n.screenshots.flatMap((s) => [s.alt.nl, s.alt.en]),
    ]),
    ...d.fixed.flatMap((f) => [f.nl, f.en]),
  ]
}

/**
 * The page shows no PR numbers, Linear ids, links or addresses (APP-628,
 * "No personal info"). Returns why a string is not allowed, or null.
 */
export function leaks(text: string): string | null {
  if (/\b[A-Z]{2,5}-\d+\b/.test(text)) return 'looks like an issue id'
  if (/#\d+/.test(text)) return 'looks like a PR number'
  if (/https?:\/\/|www\./i.test(text)) return 'contains a link'
  if (/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) return 'contains an email address'
  return null
}

// ---------- Filters ----------

export type TypeFilter = 'all' | 'new' | 'fixed'

export interface Filters {
  type: TypeFilter
  /** A version, or null for all. */
  version: string | null
  /** `YYYY-MM-DD`: updates dated on or after it; null for all. */
  from: string | null
}

export interface FilterSearch {
  type?: 'new' | 'fixed'
  version?: string
  from?: string
}

/** The URL query as filters; anything unknown is dropped. */
export function parseFilters(search: Record<string, unknown>): FilterSearch {
  const out: FilterSearch = {}
  if (search.type === 'new' || search.type === 'fixed') out.type = search.type
  if (typeof search.version === 'string' && SEMVER.test(search.version))
    out.version = search.version
  if (isDay(search.from)) out.from = search.from
  return out
}

export const toFilters = (s: FilterSearch): Filters => ({
  type: s.type ?? 'all',
  version: s.version ?? null,
  from: s.from ?? null,
})

export const toSearch = (f: Filters): FilterSearch => ({
  ...(f.type === 'all' ? {} : { type: f.type }),
  ...(f.version ? { version: f.version } : {}),
  ...(f.from ? { from: f.from } : {}),
})

/** The versions to pick from, newest first, with whether each is still coming. */
export function versionsOf(
  weeks: readonly WeekDigest[],
): { version: string; unreleased: boolean }[] {
  const seen = new Map<string, boolean>()
  for (const w of weeks) {
    if (!w.version) continue
    seen.set(w.version, (seen.get(w.version) ?? false) || w.unreleased)
  }
  return [...seen]
    .map(([version, unreleased]) => ({ version, unreleased }))
    .sort((a, b) => compareVersions(b.version, a.version))
}

// ---------- Releases (APP-1947) ----------
//
// The weekly files stay the written unit; readers see them per release. A
// release is every week of one app version (the version `sync` stamps), or,
// for a week without a version, the web deploy of its day. Inside a release
// each week shows only as its date: the day it reached its stage (`since`),
// else the Sunday that ends the week. Weeks with the same date merge.

/** One dated part of a release. */
export interface ReleaseUpdate {
  /** `YYYY-MM-DD`. */
  date: string
  new: NewItem[]
  fixed: FixedLine[]
}

export interface Release {
  /** The version, or `web-YYYY-MM-DD` for a web-only release. */
  id: string
  version: string | null
  /** The stage every update of the release reached; null: not out yet. */
  stage: Stage | null
  /** The version is not in the App Store yet. */
  unreleased: boolean
  /** The newest update's date. */
  date: string
  /** Newest first. */
  updates: ReleaseUpdate[]
}

/** The date a week shows as inside its release. */
export const weekDate = (w: WeekDigest) => w.since ?? weekEnd(w.week)

/** The same change, whatever its id (one fix copied into two weeks). */
const same = (a: WithId, b: WithId) => {
  const { id: _a, ...restA } = a
  const { id: _b, ...restB } = b
  return JSON.stringify(restA) === JSON.stringify(restB)
}

/** The lowest stage of a list: what every one of them reached. */
function commonStage(list: readonly (Stage | null)[]): Stage | null {
  let out: Stage | null = 'store'
  for (const s of list) {
    if (s === null) return null
    if (out && stages.indexOf(s) < stages.indexOf(out)) out = s
  }
  return out
}

/** Groups weeks into releases, newest release first. */
export function releasesOf(weeks: readonly WeekDigest[]): Release[] {
  const groups = new Map<string, WeekDigest[]>()
  for (const w of weeks) {
    const id = w.version ?? `web-${weekDate(w)}`
    groups.set(id, [...(groups.get(id) ?? []), w])
  }
  const releases = [...groups].map(([id, list]): Release => {
    const byDate = new Map<string, ReleaseUpdate>()
    for (const w of [...list].sort((a, b) => b.week.localeCompare(a.week))) {
      const date = weekDate(w)
      const update = byDate.get(date) ?? { date, new: [], fixed: [] }
      // Only an exact repeat is dropped; anything that differs stays.
      for (const item of w.new)
        if (!update.new.some((n) => same(n, item))) update.new.push(item)
      for (const line of w.fixed)
        if (!update.fixed.some((f) => same(f, line))) update.fixed.push(line)
      byDate.set(date, update)
    }
    const updates = [...byDate.values()].sort((a, b) =>
      b.date.localeCompare(a.date),
    )
    return {
      id,
      version: list[0]?.version ?? null,
      stage: commonStage(list.map((w) => w.stage)),
      unreleased: list.some((w) => w.unreleased),
      date: updates[0]?.date ?? '',
      updates,
    }
  })
  return releases.sort(
    (a, b) =>
      b.date.localeCompare(a.date) ||
      compareVersions(b.version ?? '0.0.0', a.version ?? '0.0.0'),
  )
}

/**
 * The releases that match the filters. Releases are grouped from every week
 * first, so a release keeps its own date and stage; `from` compares against
 * the date each update shows.
 */
export function filterReleases(
  releases: readonly Release[],
  f: Filters,
): Release[] {
  return releases
    .filter((r) => f.version === null || r.version === f.version)
    .map((r) => ({
      ...r,
      updates: r.updates
        .filter((u) => f.from === null || u.date >= f.from)
        .map((u) => ({
          ...u,
          new: f.type === 'fixed' ? [] : u.new,
          fixed: f.type === 'new' ? [] : u.fixed,
        }))
        .filter((u) => u.new.length + u.fixed.length > 0),
    }))
    .filter((r) => r.updates.length > 0)
}

/**
 * The stage a reader sees. A store build reaches TestFlight first; it counts
 * as "in the App Store" only once the app is live there.
 */
export type ShownStage = Stage | 'testflight'
export const shownStage = (
  stage: Stage | null,
  inAppStore: boolean,
): ShownStage | null =>
  stage === 'store' && !inAppStore ? 'testflight' : stage
