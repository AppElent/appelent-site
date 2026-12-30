// The readers behind the portal label check (APP-2357), on trimmed copies of
// each app's source shape. The live check itself is test/live.
import { describe, expect, it } from 'vitest'
import { appSources, rawUrl, unlabelled } from '../scripts/lib/count-keys.ts'
import { apps } from '../src/portal/apps.ts'

const portal = 'convex/accountPortal.ts'

describe('count-key readers', () => {
  it('reads Gather’s groups key and COUNTED keys', () => {
    const text = `
      export const COUNTED = [
        { key: 'recipes', tables: ['recipes'] },
        { key: 'houseRecords', tables: ['houses', 'loanParts'] },
      ] as const satisfies readonly Counted[]
      export const summary = query({
        handler: async (ctx) => {
          const counts = [capped('groups', groups.length, false)]
          return counts
        },
      })`
    expect(appSources.gather.read({ [portal]: text })).toEqual([
      'groups',
      'recipes',
      'houseRecords',
    ])
  })

  it('reads Foundry’s exported sources, skipping export: false', () => {
    const path = 'convex/lib/personalData.ts'
    const text = `
      const sources = {
        watchDevices: { export: false, read: (db, u) => db.query('watchDevices') },
        workoutSessions: { read: (db, u) => db.query('workoutSessions') },
        enduranceGoals: { read: (db, u) => db.query('enduranceGoals') },
      } as const;`
    expect(appSources.foundry.read({ [path]: text })).toEqual([
      'workoutSessions',
      'enduranceGoals',
    ])
  })

  it('reads Fairway’s COUNT_KEYS keys', () => {
    const text = `
      export const COUNT_KEYS: readonly { table: TableNames; key: string }[] = [
        { table: "rounds", key: "rounds" },
        { table: "courses", key: "courseCopies" },
      ];`
    expect(appSources.fairway.read({ [portal]: text })).toEqual([
      'rounds',
      'courseCopies',
    ])
  })

  it('reads Arcade Club’s COUNT_KEYS values', () => {
    const text = `
      export const COUNT_KEYS: Partial<Record<TableNames, string>> = {
        sessionParticipants: "gameSeats",
        pushTokens: "pushDevices",
      };`
    expect(appSources.arcade.read({ [portal]: text })).toEqual([
      'gameSeats',
      'pushDevices',
    ])
  })

  it('reads ArchStudio’s registry tables', () => {
    const path = 'convex/lib/account.ts'
    const text = `
      const registry = {
        items: "by_user",
        aiUsage: "by_user",
      } satisfies Record<TableNames, "by_user">;`
    expect(appSources.archstudio.read({ [path]: text })).toEqual([
      'items',
      'aiUsage',
    ])
  })

  it('reads Satisfactory’s summarize keys and children', () => {
    const path = 'convex/lib/account.ts'
    const text = `
      const children = ["factories", "transports"] as const;
      export async function summarize(ctx, subject) {
        const counts = [
          { key: "games", count: 1, more: false },
          { key: "gameMembers", count: 1, more: false },
        ];
        for (const key of children) counts.push({ key, count: 0, more: false });
        return counts;
      }`
    expect(appSources.satisfactory.read({ [path]: text })).toEqual([
      'games',
      'gameMembers',
      'factories',
      'transports',
    ])
  })

  it('fails when an app’s source no longer has the shape it reads', () => {
    expect(() =>
      appSources.fairway.read({ [portal]: 'export const KEYS = []' }),
    ).toThrow(/fairway: cannot read the array COUNT_KEYS/)
    expect(() => appSources.arcade.read({ [portal]: '' })).toThrow(/arcade/)
    expect(() =>
      appSources.arcade.read({
        [portal]: 'export const COUNT_KEYS = { a: KEY }',
      }),
    ).toThrow(/a literal value in COUNT_KEYS/)
  })
})

describe('unlabelled', () => {
  it('reports a key the portal has no label for', () => {
    const text = `
      export const COUNT_KEYS = {
        sessionParticipants: "gameSeats",
        newTable: "brandNewKey",
      };`
    const keys = appSources.arcade.read({ [portal]: text })
    expect(unlabelled(keys, apps.arcade.labels)).toEqual(['brandNewKey'])
  })

  it('reports a key with a blank locale, once', () => {
    expect(
      unlabelled(['a', 'b', 'b', 'c', 'toString'], {
        a: { nl: 'A', en: 'A' },
        b: { nl: ' ', en: 'B' },
      }),
    ).toEqual(['b', 'c', 'toString'])
  })

  it('reads from the public main branch', () => {
    expect(rawUrl('golf-app', portal)).toBe(
      'https://raw.githubusercontent.com/AppElent/golf-app/main/convex/accountPortal.ts',
    )
  })
})
