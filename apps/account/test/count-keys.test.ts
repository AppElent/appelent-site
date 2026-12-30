// The readers behind the portal label check (APP-2357), on trimmed copies of
// each app's source shape. The live check itself is test/live.
import { describe, expect, it } from 'vitest'
import { appSources, rawUrl, unlabelled } from '../scripts/lib/count-keys.ts'
import { apps } from '../src/portal/apps.ts'

const portal = 'convex/accountPortal.ts'

// The summary each reader expects, as the apps write it on main.
const fairwaySummary = (extra = '') => `
  export const summary = query({
    args: {},
    returns: v.object({ key: v.string() }),
    handler: async (ctx) => {
      const counts = await Promise.all(
        COUNT_KEYS.map(async ({ table, key }) => ({ key, count: 0, more: false })),
      );${extra}
      return counts;
    },
  });`
const arcadeSummary = `
  export const summary = query({
    handler: async (ctx) =>
      ownerRows(ctx.db, userId).map(([table]) => ({
        key: COUNT_KEYS[table] ?? table,
        count: 0,
        more: false,
      })),
  });`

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
          for (const { key } of COUNTED) counts.push(capped(key, 0, false))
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
    const summary = `
      export const summary = query({
        handler: async (ctx) =>
          exportTables.map(async (key) => ({ key, count: 0, more: false })),
      });`
    expect(
      appSources.foundry.read({ [path]: text, [portal]: summary }),
    ).toEqual(['workoutSessions', 'enduranceGoals'])
  })

  it('reads Fairway’s COUNT_KEYS keys', () => {
    const text = `
      export const COUNT_KEYS: readonly { table: TableNames; key: string }[] = [
        { table: "rounds", key: "rounds" },
        { table: "courses", key: "courseCopies" },
      ];${fairwaySummary()}`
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
      };${arcadeSummary}`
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
      } satisfies Record<TableNames, "by_user">;
      const tables = Object.keys(registry);
      export async function summarize(ctx, userId) {
        const counts = [];
        for (const key of tables) counts.push({ key, count: 0, more: false });
        return counts;
      }`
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

  it('reads a new literal key the summary sends besides its registry', () => {
    const text = `
      export const COUNT_KEYS = [{ table: "rounds", key: "rounds" }];
      ${fairwaySummary(`
      counts.push({ key: "brandNewKey", count: 1, more: false });`)}`
    expect(appSources.fairway.read({ [portal]: text })).toEqual([
      'brandNewKey',
      'rounds',
    ])
  })

  it('reads a new capped key in Gather’s summary, through casts', () => {
    const text = `
      export const COUNTED = [{ key: 'recipes', tables: ['recipes'] }]
      export const summary = query({
        handler: async () => [
          capped('groups', 1, false),
          capped('brandNewKey' as const, 1, false),
          ...COUNTED.map(({ key }) => capped(key, 0, false)),
        ],
      })`
    expect(appSources.gather.read({ [portal]: text })).toEqual([
      'groups',
      'brandNewKey',
      'recipes',
    ])
  })

  it('fails on a count key the summary builds in a way it cannot follow', () => {
    const fairway = `
      export const COUNT_KEYS = [{ table: "rounds", key: "rounds" }];
      ${fairwaySummary(`
      counts.push({ key: NEW_KEY, count: 1, more: false });`)}`
    expect(() => appSources.fairway.read({ [portal]: fairway })).toThrow(
      /fairway: cannot read the count key `NEW_KEY` in summary/,
    )
    const gather = `
      export const COUNTED = [{ key: 'recipes', tables: ['recipes'] }]
      export const summary = query({
        handler: async () => [capped(groupKey, 1, false)],
      })`
    expect(() => appSources.gather.read({ [portal]: gather })).toThrow(
      /`groupKey`/,
    )
    const satisfactory = `
      const children = ["factories"] as const;
      export async function summarize() {
        return [{ key: "games" }, { key: other }];
      }`
    expect(() =>
      appSources.satisfactory.read({ 'convex/lib/account.ts': satisfactory }),
    ).toThrow(/`other`/)
  })

  it('fails on a key bound outside the registry', () => {
    const fairway = `
      export const COUNT_KEYS = [{ table: "rounds", key: "rounds" }];
      ${fairwaySummary(`
      const key = "brandNewKey";
      counts.push({ key, count: 1, more: false });`)}`
    expect(() => appSources.fairway.read({ [portal]: fairway })).toThrow(
      /a count key bound as `key` in summary/,
    )
    const satisfactory = `
      const children = ["factories"] as const;
      export async function summarize() {
        const counts = [{ key: "games" }];
        for (const key of ["brandNewKey"]) counts.push({ key });
        return counts;
      }`
    expect(() =>
      appSources.satisfactory.read({ 'convex/lib/account.ts': satisfactory }),
    ).toThrow(/bound as `key`/)
    const reassigned = `
      export const COUNT_KEYS = [{ table: "rounds", key: "rounds" }];
      ${fairwaySummary(`
      let key = "rounds"; key = "brandNewKey";`)}`
    expect(() => appSources.fairway.read({ [portal]: reassigned })).toThrow(
      /`key`/,
    )
  })

  it('fails on a summary handler it cannot follow', () => {
    const delegated = `
      export const COUNT_KEYS = [{ table: "rounds", key: "rounds" }];
      export const summary = query({
        handler: async (ctx) => buildSummary(ctx),
      });`
    expect(() => appSources.fairway.read({ [portal]: delegated })).toThrow(
      /fairway: cannot read the registry's count keys \(`key`\) in summary/,
    )
    const gather = `
      export const COUNTED = [{ key: 'recipes', tables: ['recipes'] }]
      export const summary = query({ args: {}, handler: buildSummary })`
    expect(() => appSources.gather.read({ [portal]: gather })).toThrow(
      /gather: cannot read summary/,
    )
  })

  it('fails when an app’s source no longer has the shape it reads', () => {
    expect(() =>
      appSources.fairway.read({
        [portal]: `export const KEYS = []${fairwaySummary()}`,
      }),
    ).toThrow(/fairway: cannot read the array COUNT_KEYS/)
    expect(() => appSources.arcade.read({ [portal]: '' })).toThrow(/arcade/)
    expect(() =>
      appSources.arcade.read({
        [portal]: `export const COUNT_KEYS = { a: KEY }${arcadeSummary}`,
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
      };${arcadeSummary}`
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
