// The latest What's new items per app for the home page cards (APP-1029).
// Read at build time from the same committed digests the account portal
// shows (`content/whats-new/<app>/<yyyy>-W<ww>.json`), validated by the
// portal's own parser, so a week the portal drops is dropped here too. Text
// only: the cards already carry the app's screenshots, so the digests' images
// are not copied to this site.

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  type Localized,
  parseWeek,
  type WeekDigest,
} from '../../../account/src/whats-new/digest.ts'
import type { Locale } from '../i18n/index.ts'
import { accountUrl } from '../routes.ts'
import { type AppId, appIds } from './apps.ts'

export interface NewsItem {
  week: string
  title: Localized
  body: Localized
}

/** How many items each card shows. */
export const newsPerApp = 3

/** content/whats-new at the repository root. */
export const whatsNewDir = fileURLToPath(
  new URL('../../../../content/whats-new/', import.meta.url),
)

const WEEK_FILE = /^\d{4}-W\d{2}\.json$/

/** Every week file of one app that the portal would show. */
export function readWeeks(dir: string, app: AppId): WeekDigest[] {
  let files: string[]
  try {
    files = readdirSync(join(dir, app))
  } catch {
    return []
  }
  return files
    .filter((file) => WEEK_FILE.test(file))
    .flatMap((file) => {
      const raw: unknown = JSON.parse(
        readFileSync(join(dir, app, file), 'utf8'),
      )
      const { digest, problems } = parseWeek(raw, file.replace(/\.json$/, ''))
      return problems.length === 0 ? [digest] : []
    })
}

/** The newest `count` new items, newest week first, in the week's own order. */
export function latestNews(
  weeks: readonly WeekDigest[],
  count = newsPerApp,
): NewsItem[] {
  return [...weeks]
    .sort((a, b) => b.week.localeCompare(a.week))
    .flatMap((w) =>
      w.new.map((item) => ({
        week: w.week,
        title: item.title,
        body: item.body,
      })),
    )
    .slice(0, count)
}

export function loadNews(dir: string): News {
  return Object.fromEntries(
    appIds.map((app) => [app, latestNews(readWeeks(dir, app))]),
  ) as News
}

export type News = Record<AppId, NewsItem[]>

export const noNews: News = Object.fromEntries(
  appIds.map((app) => [app, []]),
) as unknown as News

/** The app's What's new tab in the account portal (behind sign-in), in the page's language. */
export function whatsNewUrl(app: AppId, locale: Locale): string {
  return `${accountUrl}/apps/${app}/whats-new?lang=${locale}`
}
