// Writes content/apps/status.json, the status line on the home page's app
// cards (APP-1391). From the repository root:
//
//   pnpm app-status <changelog.json> [--builds <dir>]
//
// `changelog.json` is the file on developer-home's `changelog` branch. `--builds`
// is the folder with the local build records, default ~/Developer/.builds.
// An entry's `updatedAt` moves only when its other fields do, so a second run
// on the same input leaves the file as it is.

import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { type ChangelogRow, readRows } from '../../account/scripts/whats-new.ts'
import { compareVersions } from '../../account/src/whats-new/digest.ts'
import { type App, type AppId, apps } from '../src/content/apps.ts'
import {
  type AppStatus,
  isVersion,
  parseStatuses,
  type Statuses,
  statusFile,
} from '../src/content/status.ts'

/** The build folders are named after the repositories, not the apps. */
const buildFolders: Record<AppId, string> = {
  gather: 'gather',
  foundry: 'workouts',
  fairway: 'golf-app',
  arcade: 'games',
}

export interface BuildRecord {
  version: string
  builtAt: string
  /** When the build went to App Store Connect; null: made, not submitted. */
  submittedAt: string | null
}

/** The kept production builds of one app; none when it has no folder. */
export function readBuilds(dir: string, app: AppId): BuildRecord[] {
  const folder = join(dir, buildFolders[app], 'production', 'ios')
  if (!existsSync(folder)) return []
  return readdirSync(folder)
    .filter((file) => file.endsWith('.json'))
    .map((file) => JSON.parse(readFileSync(join(folder, file), 'utf8')))
}

/**
 * The version of the newest submitted production build. Old records are
 * pruned, so without one the changelog's newest store build counts.
 */
export function submittedVersion(
  builds: readonly BuildRecord[],
  rows: readonly ChangelogRow[],
): string | null {
  const newest = builds
    .filter((build) => build.submittedAt)
    .sort((a, b) => a.builtAt.localeCompare(b.builtAt))
    .at(-1)
  if (newest) return newest.version
  return (
    rows
      .filter((row) => row.stages.store)
      .map((row) => row.version)
      .filter(isVersion)
      .sort(compareVersions)
      .at(-1) ?? null
  )
}

/**
 * The newest day a user-facing change reached the web app, a production update
 * or a store build. Preview builds are internal and do not count.
 */
export function lastUpdated(rows: readonly ChangelogRow[]): string | null {
  return (
    rows
      .filter((row) => row.userFacing)
      .flatMap(({ stages }) => [stages.web, stages.production, stages.store])
      .flatMap((stage) => (stage?.at ? [stage.at.slice(0, 10)] : []))
      .sort()
      .at(-1) ?? null
  )
}

export function appStatus(
  app: Pick<App, 'id' | 'appStore'>,
  builds: readonly BuildRecord[],
  allRows: readonly ChangelogRow[],
  previous: AppStatus | undefined,
  today: string,
): AppStatus {
  const rows = allRows.filter((row) => row.app === app.id)
  const version = submittedVersion(builds, rows)
  const facts = {
    stage:
      app.appStore === 'live'
        ? 'app-store'
        : version
          ? 'testflight'
          : 'in-development',
    version,
    lastUpdated: lastUpdated(rows),
  } as const
  const same =
    previous?.stage === facts.stage &&
    previous.version === facts.version &&
    previous.lastUpdated === facts.lastUpdated
  return { ...facts, updatedAt: same ? previous.updatedAt : today }
}

/** Writes the file when an app's status changed; returns the apps that did. */
export function writeStatuses(options: {
  changelog: string
  builds: string
  out: string
  today: string
}): AppId[] {
  const { changelog, builds, out, today } = options
  // A wrong path would otherwise read as "no app was ever submitted".
  if (!existsSync(builds)) throw new Error(`${builds}: no build records`)
  const rows = readRows(changelog)
  const before = existsSync(out) ? readFileSync(out, 'utf8') : '{}'
  const previous = parseStatuses(JSON.parse(before)).statuses
  const next: Statuses = Object.fromEntries(
    apps.map((app) => [
      app.id,
      appStatus(app, readBuilds(builds, app.id), rows, previous[app.id], today),
    ]),
  )
  const { problems } = parseStatuses(next)
  if (problems.length > 0) throw new Error(problems.join('; '))
  const text = `${JSON.stringify(next, null, 2)}\n`
  if (text !== before) {
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, text)
  }
  return apps
    .map((app) => app.id)
    .filter((id) => JSON.stringify(next[id]) !== JSON.stringify(previous[id]))
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      builds: {
        type: 'string',
        default: join(homedir(), 'Developer', '.builds'),
      },
    },
  })
  const [changelog] = positionals
  if (!changelog || positionals.length > 1) {
    console.error('Usage: pnpm app-status <changelog.json> [--builds <dir>]')
    process.exit(2)
  }
  const changed = writeStatuses({
    changelog,
    builds: values.builds,
    out: statusFile,
    today: new Date().toISOString().slice(0, 10),
  })
  console.log(
    changed.length ? `Changed: ${changed.join(', ')}` : 'Nothing changed.',
  )
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main()
