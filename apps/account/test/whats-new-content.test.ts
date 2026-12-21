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
  mixedVersions,
  releaseFiles,
  weekFacts,
} from '../scripts/whats-new.ts'
import {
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

describe('one file per release', () => {
  const row = (id: string, version: string | null) =>
    ({ id, version }) as ChangelogRow

  it('sends an older version of the week to its own file', () => {
    const rows = [row('a', '1.1.0'), row('b', '1.0.0'), row('c', null)]
    expect([...releaseFiles('2026-W48', rows).values()]).toEqual([
      '2026-W48',
      '2026-W48.v1.0.0',
      '2026-W48',
    ])
    expect(mixedVersions(rows)).toEqual(['1.0.0', '1.1.0'])
    expect(mixedVersions([row('a', '1.1.0'), row('c', null)])).toEqual([])
  })
})
