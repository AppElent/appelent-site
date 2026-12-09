// Where each app stands, for the status line on the home page cards
// (APP-1391). Read at build time from the committed `content/apps/status.json`,
// which `pnpm app-status` (scripts/status.ts) writes. The file is public: only
// the fields below, and no build numbers, commits, channels or paths.

import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import type { Locale } from '../i18n/index.ts'
import { type AppId, appIds } from './apps.ts'

export const appStages = ['in-development', 'testflight', 'app-store'] as const
export type AppStage = (typeof appStages)[number]

export interface AppStatus {
  stage: AppStage
  /** `x.y.z` of the newest submitted production build; null: none yet. */
  version: string | null
  /** `YYYY-MM-DD` a user-facing change last reached visitors; null: never. */
  lastUpdated: string | null
  /** `YYYY-MM-DD` one of the fields above last changed. */
  updatedAt: string
}

/** An app that is missing from the file gets no status line. */
export type Statuses = Partial<Record<AppId, AppStatus>>

/** content/apps/status.json at the repository root. */
export const statusFile = fileURLToPath(
  new URL('../../../../content/apps/status.json', import.meta.url),
)

const FIELDS = ['stage', 'version', 'lastUpdated', 'updatedAt']

export const isVersion = (value: unknown): value is string =>
  typeof value === 'string' && /^\d+\.\d+\.\d+$/.test(value)

/** A real calendar day; `Date` alone would roll 30 February over to March. */
export function isCalendarDay(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value))
    return false
  const date = new Date(`${value}T00:00:00Z`)
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().startsWith(`${value}T`)
  )
}

/** The valid entries of a status file, and every problem found in the rest. */
export function parseStatuses(raw: unknown): {
  statuses: Statuses
  problems: string[]
} {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw))
    return { statuses: {}, problems: ['must be an object of apps'] }
  const statuses: Statuses = {}
  const problems: string[] = []
  for (const [app, value] of Object.entries(raw)) {
    if (!(appIds as readonly string[]).includes(app)) {
      problems.push(`${app}: unknown app`)
      continue
    }
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
      problems.push(`${app}: must be an object`)
      continue
    }
    const entry = value as Record<string, unknown>
    const own = Object.keys(entry)
      .filter((field) => !FIELDS.includes(field))
      .map((field) => `${app}.${field}: unknown field`)
    if (!(appStages as readonly unknown[]).includes(entry.stage))
      own.push(`${app}.stage: ${appStages.join(', ')}`)
    if (entry.version !== null && !isVersion(entry.version))
      own.push(`${app}.version: x.y.z or null`)
    if (entry.lastUpdated !== null && !isCalendarDay(entry.lastUpdated))
      own.push(`${app}.lastUpdated: YYYY-MM-DD or null`)
    if (!isCalendarDay(entry.updatedAt))
      own.push(`${app}.updatedAt: YYYY-MM-DD`)
    if (own.length > 0) problems.push(...own)
    else statuses[app as AppId] = value as AppStatus
  }
  return { statuses, problems }
}

/** The committed file; a file that breaks the schema fails the build. */
export function loadStatuses(path: string): Statuses {
  const { statuses, problems } = parseStatuses(
    JSON.parse(readFileSync(path, 'utf8')),
  )
  if (problems.length > 0) throw new Error(`${path}: ${problems.join('; ')}`)
  return statuses
}

const dateLocale: Record<Locale, string> = { nl: 'nl-NL', en: 'en-GB' }

/** "9 dec 2026" / "9 Dec 2026". */
export const formatDay = (day: string, locale: Locale): string =>
  new Intl.DateTimeFormat(dateLocale[locale], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T00:00:00Z`))
