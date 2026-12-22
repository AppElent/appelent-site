// @vitest-environment node
// The committed digests: what the maintainer round writes must parse, point
// at screenshots that exist and stay small, and keep its sources in step.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  appIds,
  type ChangelogRow,
  CONTENT,
  mixedReleases,
  releaseFiles,
  stampIds,
  weekFacts,
} from '../scripts/whats-new.ts'
import {
  changeIds,
  isWeekFile,
  MAX_SCREENSHOT_BYTES,
  parseWeek,
} from '../src/whats-new/digest.ts'

const weekFiles = (app: string) =>
  readdirSync(join(CONTENT, app)).filter(isWeekFile)

describe.each(appIds)('content/whats-new/%s', (app) => {
  const dir = join(CONTENT, app)

  // Helm joined after the backfill (APP-1947).
  it.skipIf(app === 'helm')('has at least the backfilled weeks', () => {
    expect(weekFiles(app).length).toBeGreaterThanOrEqual(3)
  })

  it('parses every week, and its screenshots exist under 150 KB', () => {
    const used = new Set<string>()
    for (const file of weekFiles(app)) {
      const week = file.replace('.json', '')
      const raw = JSON.parse(readFileSync(join(dir, file), 'utf8'))
      const { digest, problems } = parseWeek(raw, week)
      expect(problems, `${app}/${file}`).toEqual([])
      for (const shot of digest.new.flatMap((n) => n.screenshots)) {
        const path = join(dir, 'img', shot.file)
        expect(existsSync(path), path).toBe(true)
        expect(statSync(path).size).toBeLessThanOrEqual(MAX_SCREENSHOT_BYTES)
        used.add(shot.file)
      }
    }
    const images = existsSync(join(dir, 'img'))
      ? readdirSync(join(dir, 'img'))
      : []
    expect(
      images.filter((f) => !used.has(f)),
      'images no week uses',
    ).toEqual([])
  })

  // The apps know a change by its id (APP-1984): every change has one, and
  // no two changes of an app share it.
  it('gives every change an id of its own', () => {
    const seen = new Map<string, string>()
    for (const file of weekFiles(app)) {
      const raw = JSON.parse(readFileSync(join(dir, file), 'utf8'))
      const { digest } = parseWeek(raw, file.replace('.json', ''))
      const count = digest.new.length + digest.fixed.length
      const ids = changeIds(digest)
      expect(ids, `${app}/${file}: run pnpm whats-new sync`).toHaveLength(count)
      for (const id of ids) {
        expect(seen.get(id), `${app}: "${id}" twice`).toBeUndefined()
        seen.set(id, file)
      }
    }
  })

  // A week with only developer-only rows has a sources key and no week file.
  it('records the sources of every week', () => {
    const sources = JSON.parse(
      readFileSync(join(dir, 'sources.json'), 'utf8'),
    ) as Record<string, string[]>
    const keys = Object.keys(sources)
    for (const file of weekFiles(app)) {
      expect(keys, `${app}/${file}`).toContain(file.replace('.json', ''))
    }
    for (const key of keys) {
      expect(isWeekFile(`${key}.json`), key).toBe(true)
    }
  })
})

describe('weekFacts', () => {
  const row = (stages: Partial<ChangelogRow['stages']>, extra = {}) =>
    ({
      id: 'x#1',
      app: 'gather',
      type: 'new',
      title: 't',
      summary: null,
      userFacing: true,
      mergedAt: '2026-11-20T10:00:00Z',
      screenshots: [],
      version: '1.1.0',
      unreleased: true,
      stages: {
        web: null,
        preview: null,
        production: null,
        store: null,
        ...stages,
      },
      ...extra,
    }) as ChangelogRow

  it('takes the stage every change reached, and its latest date', () => {
    expect(
      weekFacts([
        row({
          web: { at: '2026-11-20T10:00:00Z' },
          production: { at: '2026-11-22T06:00:00Z' },
        }),
        row({ web: { at: '2026-11-21T09:00:00Z' } }),
      ]),
    ).toEqual({
      stage: 'web',
      since: '2026-11-21',
      version: '1.1.0',
      unreleased: true,
    })
  })

  it('is not out while one change is not', () => {
    expect(weekFacts([row({ web: { at: null } }), row({})]).stage).toBeNull()
  })

  it('reads the store once every change is in it', () => {
    expect(
      weekFacts([
        row(
          { store: { at: '2026-12-01T00:00:00Z' } },
          { unreleased: false, version: '1.1.0' },
        ),
      ]),
    ).toEqual({
      stage: 'store',
      since: '2026-12-01',
      version: '1.1.0',
      unreleased: false,
    })
  })
})

describe('stampIds', () => {
  it('numbers changes without an id after the ones that have one', () => {
    const out = stampIds(
      '2026-W48.v1.0.0',
      [{ title: 'a' }, { id: '2026-W48.v1.0.0#2', title: 'b' }],
      [{ nl: 'c' }],
    )
    expect(out).toEqual({
      new: [
        { id: '2026-W48.v1.0.0#3', title: 'a' },
        { id: '2026-W48.v1.0.0#2', title: 'b' },
      ],
      fixed: [{ id: '2026-W48.v1.0.0#4', nl: 'c' }],
    })
  })

  it('never reuses the number of a change moved to another file', () => {
    // 2026-W50#3 moved to 2026-W51; the new change must not take #3.
    const out = stampIds(
      '2026-W50',
      [{ id: '2026-W50#1' }, { title: 'new' }],
      [{ id: '2026-W50#2' }],
      ['2026-W51#1', '2026-W50#3', '2026-W50.v1.0.0#9'],
    )
    expect(out.new[1]).toEqual({ id: '2026-W50#4', title: 'new' })
  })

  it('leaves a file whose changes all have ids as it is', () => {
    const news = [{ id: '2026-W50#1', title: 'a' }]
    const fixed = [{ id: '2026-W50#2', nl: 'b' }]
    expect(stampIds('2026-W50', news, fixed)).toEqual({ new: news, fixed })
  })
})

describe('one file per release', () => {
  const row = (
    id: string,
    version: string | null,
    web: string | null = '2026-11-25T10:00:00Z',
  ) =>
    ({
      id,
      version,
      stages: { web: web ? { at: web } : null },
    }) as ChangelogRow
  const files = (rows: ChangelogRow[], sources = {}) => [
    ...releaseFiles('2026-W48', rows, sources).values(),
  ]

  it('sends an older version of a new week to its own file', () => {
    const rows = [row('a', '1.1.0'), row('b', '1.0.0')]
    expect(files(rows)).toEqual(['2026-W48', '2026-W48.v1.0.0'])
    expect(mixedReleases(rows)).toEqual(['1.0.0', '1.1.0'])
  })

  it('makes each web-only deploy its own release, and waits for the web', () => {
    const rows = [
      row('a', null, '2026-11-23T09:00:00Z'),
      row('b', null, '2026-11-25T09:00:00Z'),
      row('c', null, null),
    ]
    expect(files(rows)).toEqual(['2026-W48.web-2026-11-23', '2026-W48', null])
    expect(mixedReleases(rows)).toEqual(['web-2026-11-23', 'web-2026-11-25'])
  })

  it('keeps a web-only deploy out of a version', () => {
    const rows = [row('a', '1.1.0'), row('b', null, '2026-11-24T09:00:00Z')]
    expect(files(rows)).toEqual(['2026-W48', '2026-W48.web-2026-11-24'])
  })

  it('keeps a written release in its file', () => {
    // Monday's deploy is written up in 2026-W48; Wednesday's gets its own.
    const monday = row('a', null, '2026-11-23T09:00:00Z')
    const wednesday = row('b', null, '2026-11-25T09:00:00Z')
    expect(files([monday, wednesday], { '2026-W48': ['a'] })).toEqual([
      '2026-W48',
      '2026-W48.web-2026-11-25',
    ])
    // A new 1.0.0 row joins the existing 1.0 file, whatever else is handled.
    expect(
      files([row('c', '1.1.0'), row('d', '1.0.0'), row('e', '1.0.0')], {
        '2026-W48': ['c'],
        '2026-W48.v1.0.0': ['d'],
      }),
    ).toEqual(['2026-W48', '2026-W48.v1.0.0', '2026-W48.v1.0.0'])
  })
})
