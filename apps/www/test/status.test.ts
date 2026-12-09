import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  statSync,
  utimesSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { ChangelogRow } from '../../account/scripts/whats-new.ts'
import {
  appStatus,
  type BuildRecord,
  lastUpdated,
  submittedVersion,
  writeStatuses,
} from '../scripts/status.ts'
import { appIds } from '../src/content/apps.ts'
import { shotFiles } from '../src/content/shots.ts'
import {
  type AppStatus,
  loadStatuses,
  parseStatuses,
  type Statuses,
  statusFile,
} from '../src/content/status.ts'
import { type Locale, locales } from '../src/i18n/index.ts'
import { homePage } from '../src/render/home.ts'
import { type AssetUrls, context } from '../src/render/layout.ts'

const good: AppStatus = {
  stage: 'testflight',
  version: '1.2.0',
  lastUpdated: '2026-12-08',
  updatedAt: '2026-12-09',
}

const build = (
  version: string,
  builtAt: string,
  submittedAt: string | null = builtAt,
): BuildRecord => ({ version, builtAt, submittedAt })

function row(
  over: Partial<Omit<ChangelogRow, 'stages'>> & {
    stages?: Partial<ChangelogRow['stages']>
  } = {},
): ChangelogRow {
  return {
    id: 'gather#1',
    app: 'gather',
    type: 'new',
    title: 'Something',
    summary: null,
    userFacing: true,
    mergedAt: '2026-12-01T10:00:00Z',
    screenshots: [],
    version: null,
    unreleased: null,
    ...over,
    stages: {
      web: null,
      preview: null,
      production: null,
      store: null,
      ...over.stages,
    },
  }
}

describe('the committed status file', () => {
  const raw = readFileSync(statusFile, 'utf8')

  it('follows the schema and covers every app', () => {
    const { statuses, problems } = parseStatuses(JSON.parse(raw))
    expect(problems).toEqual([])
    expect(Object.keys(statuses).sort()).toEqual([...appIds].sort())
  })

  it('holds only a known stage, versions and days: nothing internal', () => {
    for (const entry of Object.values(JSON.parse(raw)))
      for (const value of Object.values(entry as Record<string, unknown>))
        expect(value ?? '1.0.0').toMatch(
          /^(in-development|testflight|app-store|\d+\.\d+\.\d+|\d{4}-\d{2}-\d{2})$/,
        )
  })
})

describe('parseStatuses', () => {
  it('accepts an app without a version or an update', () => {
    const entry = { ...good, version: null, lastUpdated: null }
    expect(parseStatuses({ gather: entry })).toEqual({
      statuses: { gather: entry },
      problems: [],
    })
  })

  it.each([
    ['an unknown app', { workouts: good }, 'workouts: unknown app'],
    [
      'an unknown field',
      { gather: { ...good, buildNumber: '28' } },
      'gather.buildNumber: unknown field',
    ],
    [
      'an unknown stage',
      { gather: { ...good, stage: 'production' } },
      'gather.stage',
    ],
    [
      'a version with a build number',
      { gather: { ...good, version: '1.0.0(28)' } },
      'gather.version',
    ],
    [
      'a short version',
      { gather: { ...good, version: '1.0' } },
      'gather.version',
    ],
    [
      'a day that does not exist',
      { gather: { ...good, lastUpdated: '2026-02-30' } },
      'gather.lastUpdated',
    ],
    [
      'a timestamp',
      { gather: { ...good, updatedAt: '2026-12-09T10:00:00Z' } },
      'gather.updatedAt',
    ],
    ['a missing field', { gather: { stage: 'testflight' } }, 'gather.version'],
    ['an entry that is no object', { gather: 'testflight' }, 'gather: must'],
    ['a list', [good], 'must be an object'],
  ])('refuses %s', (_, raw, problem) => {
    const { statuses, problems } = parseStatuses(raw)
    expect(statuses).toEqual({})
    expect(problems.join('\n')).toContain(problem)
  })

  it('fails the build on a broken file', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'status-')), 'status.json')
    writeFileSync(path, JSON.stringify({ gather: { ...good, stage: 'beta' } }))
    expect(() => loadStatuses(path)).toThrow('gather.stage')
  })
})

describe('submittedVersion', () => {
  it('takes the newest submitted build, not a newer unsubmitted one', () => {
    expect(
      submittedVersion(
        [
          build('1.2.0', '2026-12-04T10:00:00Z', null),
          build('1.1.0', '2026-11-25T10:00:00Z'),
          build('1.0.0', '2026-11-18T10:00:00Z'),
        ],
        [],
      ),
    ).toBe('1.1.0')
  })

  it('falls back to the newest store build in the changelog', () => {
    const store = { at: '2026-11-25T10:00:00Z' }
    expect(
      submittedVersion(
        [build('1.11.0', '2026-12-04T10:00:00Z', null)],
        [
          row({ version: '1.9.0', stages: { store } }),
          row({ version: '1.10.0', stages: { store } }),
          row({ version: '1.11.0', unreleased: true }),
        ],
      ),
    ).toBe('1.10.0')
  })

  it('is null when nothing was submitted', () => {
    expect(
      submittedVersion([build('1.0.0', '2026-12-04T10:00:00Z', null)], [row()]),
    ).toBeNull()
  })
})

describe('lastUpdated', () => {
  it('takes the newest web, production or store day of a user-facing change', () => {
    const at = (day: string) => ({ at: `${day}T10:00:00Z` })
    const rows = [
      row({ stages: { web: at('2026-12-05') } }),
      row({ stages: { production: at('2026-12-06') } }),
      row({ stages: { store: at('2026-12-04') } }),
      row({ stages: { web: { at: null } } }),
      // Internal preview builds and developer-only changes do not count.
      row({ stages: { preview: at('2026-12-08') } }),
      row({ userFacing: false, stages: { web: at('2026-12-09') } }),
    ]
    expect(lastUpdated(rows)).toBe('2026-12-06')
    expect(lastUpdated([rows[2] as ChangelogRow])).toBe('2026-12-04')
    expect(lastUpdated([rows[4] as ChangelogRow])).toBeNull()
  })
})

describe('appStatus', () => {
  const soon = { id: 'gather', appStore: 'soon' } as const
  const submitted = [build('1.2.0', '2026-11-25T10:00:00Z')]
  const unsubmitted = [build('1.2.0', '2026-12-04T10:00:00Z', null)]
  const rows = [row({ stages: { web: { at: '2026-12-08T10:00:00Z' } } })]
  const stage = (app: Parameters<typeof appStatus>[0], builds: BuildRecord[]) =>
    appStatus(app, builds, rows, undefined, '2026-12-09').stage

  it('ranks App Store, then a submitted build, then in development', () => {
    expect(stage({ ...soon, appStore: 'live' }, submitted)).toBe('app-store')
    expect(stage(soon, submitted)).toBe('testflight')
    expect(stage(soon, unsubmitted)).toBe('in-development')
    expect(stage(soon, [])).toBe('in-development')
  })

  it('moves updatedAt only when another field changed', () => {
    const run = (previous: AppStatus) =>
      appStatus(soon, submitted, rows, previous, '2026-12-20').updatedAt
    expect(run(good)).toBe('2026-12-09')
    expect(run({ ...good, version: '1.1.0' })).toBe('2026-12-20')
    expect(run({ ...good, stage: 'in-development' })).toBe('2026-12-20')
    expect(run({ ...good, lastUpdated: '2026-12-07' })).toBe('2026-12-20')
  })

  it('reads only the app’s own rows', () => {
    const other = { ...rows[0], app: 'arcade' } as ChangelogRow
    expect(
      appStatus(soon, submitted, [other], undefined, '2026-12-09').lastUpdated,
    ).toBeNull()
  })
})

describe('writeStatuses', () => {
  function setup() {
    const dir = mkdtempSync(join(tmpdir(), 'status-'))
    const builds = join(dir, 'builds')
    // Foundry's builds are kept under its repository name.
    const folder = join(builds, 'workouts', 'production', 'ios')
    mkdirSync(folder, { recursive: true })
    const record = {
      ...build('1.1.0', '2026-11-25T11:42:10Z'),
      buildNumber: '32',
      fingerprint: '8b574a6b',
      gitCommit: '13bc263c6da8966e2f209039c29df3fb3df9b95c',
      channel: 'production',
      file: '1.1.0(32)-8b574a6b.ipa',
    }
    writeFileSync(
      join(folder, '1.1.0(32)-8b574a6b.json'),
      JSON.stringify(record),
    )
    writeFileSync(join(folder, '1.1.0(32)-8b574a6b.ipa'), 'not json')
    const changelog = join(dir, 'changelog.json')
    const web = { at: '2026-12-08T10:00:00Z' }
    writeFileSync(
      changelog,
      JSON.stringify({ rows: [row({ app: 'foundry', stages: { web } })] }),
    )
    return { changelog, builds, out: join(dir, 'apps', 'status.json') }
  }

  it('writes every app, and nothing on a second run', () => {
    const options = setup()
    expect(writeStatuses({ ...options, today: '2026-12-09' })).toEqual(appIds)
    const first = readFileSync(options.out, 'utf8')
    expect(JSON.parse(first).foundry).toEqual({
      stage: 'testflight',
      version: '1.1.0',
      lastUpdated: '2026-12-08',
      updatedAt: '2026-12-09',
    })
    expect(JSON.parse(first).gather.stage).toBe('in-development')

    utimesSync(options.out, 1, 1)
    expect(writeStatuses({ ...options, today: '2026-12-10' })).toEqual([])
    expect(readFileSync(options.out, 'utf8')).toBe(first)
    expect(statSync(options.out).mtimeMs).toBe(1000)
  })

  it('refuses a build folder that does not exist', () => {
    const options = { ...setup(), builds: '/nowhere', today: '2026-12-09' }
    expect(() => writeStatuses(options)).toThrow('no build records')
  })
})

describe('home page status line', () => {
  const assets: AssetUrls = {
    css: '/c.css',
    mark: '/m.svg',
    fonts: { text: '/t.woff2', display: '/d.woff2' },
    appIcons: { gather: '/g', foundry: '/f', fairway: '/w', arcade: '/a' },
    badges: { nl: '/nl.svg', en: '/en.svg' },
    shots: Object.fromEntries(shotFiles(locales).map((f) => [f, `/${f}`])),
  }
  /** The text of every status line on the page, in card order. */
  const lines = (locale: Locale, statuses: Statuses) =>
    [
      ...homePage(context(locale, assets, undefined, statuses)).matchAll(
        /<p class="app-status[^>]*>(.*?)<\/p>/g,
      ),
    ].map((m) => (m[1] ?? '').replace(/<[^>]+>/g, '').trim())

  it('shows stage, version and date in the page language', () => {
    expect(lines('nl', { gather: good })).toEqual([
      'TestFlight-beta · Versie 1.2.0 · Laatst bijgewerkt 8 dec 2026',
    ])
    expect(lines('en', { gather: good })).toEqual([
      'TestFlight beta · Version 1.2.0 · Last updated 8 Dec 2026',
    ])
  })

  it('names every stage, and leaves out a missing version or date', () => {
    const statuses: Statuses = {
      gather: { ...good, stage: 'in-development', version: null },
      foundry: { ...good, stage: 'app-store', lastUpdated: null },
    }
    expect(lines('nl', statuses)).toEqual([
      'In ontwikkeling · Laatst bijgewerkt 8 dec 2026',
      'App Store · Versie 1.2.0',
    ])
    expect(lines('en', statuses)).toEqual([
      'In development · Last updated 8 Dec 2026',
      'App Store · Version 1.2.0',
    ])
  })

  it('shows no line for an app that is missing from the file', () => {
    expect(lines('nl', {})).toEqual([])
  })

  it.each(locales)('%s: the committed file gives four public lines', (l) => {
    const out = lines(l, loadStatuses(statusFile))
    expect(out).toHaveLength(appIds.length)
    for (const line of out) {
      // No build number, commit or fingerprint, path, or channel.
      expect(line).not.toMatch(/\(\d+\)|\b[0-9a-f]{7,}\b|[/\\_#]/)
      expect(line).not.toMatch(
        /\b(preview|production|internal|workouts|golf)\b/i,
      )
    }
  })
})
