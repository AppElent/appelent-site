// What's new per app, read at build time from the committed digests
// (`content/whats-new/<app>/<yyyy>-W<ww>.json`) that the account portal also
// shows, validated by the portal's own parser, so a week the portal drops is
// dropped here too.
//
// - The home page cards show the latest items (APP-1029).
// - Every app gets a public page per release, `/apps/<app>/whats-new`, and a
//   JSON feed beside it, `/apps/<app>/whats-new.json`, that the apps read
//   (APP-1947). Helm has no home card but has a page and a feed.

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  compareVersions,
  type FixedLine,
  isWeekFile,
  type Localized,
  parseWeek,
  type Release,
  releasesOf,
  type ShownStage,
  shownStage,
  type WeekDigest,
  weekDate,
} from '../../../account/src/whats-new/digest.ts'
import type { Locale } from '../i18n/index.ts'
import { origin } from '../routes.ts'
import { type AppId, apps } from './apps.ts'

export interface NewsItem {
  week: string
  title: Localized
  body: Localized
}

/** The apps with release notes: the four on the home page, and Helm. */
export const newsApps = [
  ...apps.map(({ id, name, web }) => ({ id, name, web })),
  { id: 'helm', name: 'Helm', web: 'https://helm.appelent.nl' },
] as const satisfies readonly { id: string; name: string; web: string }[]
export type NewsAppId = AppId | 'helm'
export const newsAppIds: readonly NewsAppId[] = newsApps.map((a) => a.id)

/** How many items each card shows. */
export const newsPerApp = 3

/** content/whats-new at the repository root. */
export const whatsNewDir = fileURLToPath(
  new URL('../../../../content/whats-new/', import.meta.url),
)

/** Every week file of one app that the portal would show. */
export function readWeeks(dir: string, app: NewsAppId): WeekDigest[] {
  let files: string[]
  try {
    files = readdirSync(join(dir, app))
  } catch {
    return []
  }
  return files.filter(isWeekFile).flatMap((file) => {
    const raw: unknown = JSON.parse(readFileSync(join(dir, app, file), 'utf8'))
    const { digest, problems } = parseWeek(raw, file.replace(/\.json$/, ''))
    return problems.length === 0 ? [digest] : []
  })
}

/** The newest `count` new items, newest week first, in the week's own order. */
export function latestNews(
  weeks: readonly WeekDigest[],
  count = newsPerApp,
): NewsItem[] {
  // A week split per release lists its newest release first: by the date it
  // shows, then by version.
  return [...weeks]
    .sort(
      (a, b) =>
        b.week.localeCompare(a.week) ||
        weekDate(b).localeCompare(weekDate(a)) ||
        compareVersions(b.version ?? '0.0.0', a.version ?? '0.0.0'),
    )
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
    apps.map((app) => [app.id, latestNews(readWeeks(dir, app.id))]),
  ) as News
}

export type News = Record<AppId, NewsItem[]>

export const noNews: News = Object.fromEntries(
  apps.map((app) => [app.id, []]),
) as unknown as News

export type Releases = Record<NewsAppId, Release[]>

/** Every app's releases, newest first. */
export function loadReleases(dir: string): Releases {
  return Object.fromEntries(
    newsAppIds.map((app) => [app, releasesOf(readWeeks(dir, app))]),
  ) as Releases
}

/** The screenshot files a list of releases shows. */
export const releaseImages = (releases: readonly Release[]): string[] => [
  ...new Set(
    releases.flatMap((r) =>
      r.updates.flatMap((u) =>
        u.new.flatMap((n) => n.screenshots.map((s) => s.file)),
      ),
    ),
  ),
]

/** Whether the app is live in the App Store; until then a store build is TestFlight. */
export const inAppStore = (app: NewsAppId) =>
  apps.find((a) => a.id === app)?.appStore === 'live'

/** The stage a release shows on the page and in the feed. */
export const releaseStage = (app: NewsAppId, release: Release) =>
  shownStage(release.stage, inAppStore(app))

/** The public What's new page of an app. */
export function whatsNewPaths(app: NewsAppId): Record<Locale, string> {
  return { nl: `/apps/${app}/whats-new`, en: `/en/apps/${app}/whats-new` }
}

/** The app's What's new page in the page's language (the home cards link here). */
export const whatsNewUrl = (app: NewsAppId, locale: Locale) =>
  whatsNewPaths(app)[locale]

/** The JSON feed the apps read. */
export const feedPath = (app: NewsAppId) => `/apps/${app}/whats-new.json`

/** The anchor of a release on its page. */
export const releaseAnchor = (release: Release) => `release-${release.id}`

// ---------- Feed ----------

export interface FeedScreenshot {
  url: string
  width: number
  height: number
  alt: Localized
}

/**
 * The public feed, schema 1. Apps show `releases[0]` (or the one matching
 * their version) after an update and link to `page` for the rest. Additive
 * changes keep schema 1; anything else raises it.
 */
export interface Feed {
  schemaVersion: 1
  app: NewsAppId
  name: string
  page: Record<Locale, string>
  releases: {
    id: string
    version: string | null
    /**
     * How far every change got: `web`, `app` (an app update), `testflight`
     * (a store build, while the app is not in the App Store), `store` (in the
     * App Store), or null: not out yet.
     */
    stage: ShownStage | null
    unreleased: boolean
    date: string
    page: Record<Locale, string>
    updates: {
      date: string
      /** `id`: the change's stable id, `<week file>#<n>` (APP-1984). */
      new: {
        id?: string
        title: Localized
        body: Localized
        screenshots: FeedScreenshot[]
      }[]
      fixed: FixedLine[]
    }[]
  }[]
}

const absolute = (paths: Record<Locale, string>, hash = '') =>
  ({
    nl: `${origin}${paths.nl}${hash}`,
    en: `${origin}${paths.en}${hash}`,
  }) satisfies Record<Locale, string>

/** `shotUrl` maps a screenshot file to its URL path on this site. */
export function feed(
  app: NewsAppId,
  releases: readonly Release[],
  shotUrl: (file: string) => string,
): Feed {
  const name = newsApps.find((a) => a.id === app)?.name ?? app
  const paths = whatsNewPaths(app)
  return {
    schemaVersion: 1,
    app,
    name,
    page: absolute(paths),
    releases: releases.map((r) => ({
      id: r.id,
      version: r.version,
      stage: releaseStage(app, r),
      unreleased: r.unreleased,
      date: r.date,
      page: absolute(paths, `#${releaseAnchor(r)}`),
      updates: r.updates.map((u) => ({
        date: u.date,
        new: u.new.map((n) => ({
          ...(n.id ? { id: n.id } : {}),
          title: n.title,
          body: n.body,
          screenshots: n.screenshots.map((s) => ({
            url: `${origin}${shotUrl(s.file)}`,
            width: s.width,
            height: s.height,
            alt: s.alt,
          })),
        })),
        fixed: u.fixed.map((f) => ({
          ...(f.id ? { id: f.id } : {}),
          nl: f.nl,
          en: f.en,
        })),
      })),
    })),
  }
}
