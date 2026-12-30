// Reads the `summary.counts` keys each app's `main` can send from its source,
// so the label check (`test/live/portal-labels.live.ts`, APP-2357) can list
// keys that have no portal label. Each app builds its keys differently; every
// reader parses one known shape with the TypeScript AST and throws when that
// shape is gone, so a refactor in an app fails the check instead of passing it.
import ts from 'typescript'
import type { AppId } from '../../src/portal/apps.ts'

type Localized = Record<'nl' | 'en', string>

export interface AppSource {
  /** The public AppElent repository whose `main` holds the source. */
  repo: string
  /** The repository paths the reader needs. */
  files: string[]
  /** The count keys, in the app's order, from the files' contents. */
  read: (files: Record<string, string>) => string[]
}

const parse = (path: string, text: string) =>
  ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)

const unwrap = (node: ts.Expression): ts.Expression => {
  let current = node
  while (
    ts.isAsExpression(current) ||
    ts.isSatisfiesExpression(current) ||
    ts.isParenthesizedExpression(current) ||
    ts.isTypeAssertionExpression(current)
  )
    current = current.expression
  return current
}

const walk = (node: ts.Node, visit: (node: ts.Node) => void) => {
  visit(node)
  node.forEachChild((child) => walk(child, visit))
}

const variable = (source: ts.SourceFile, name: string) => {
  let found: ts.Expression | undefined
  walk(source, (node) => {
    if (
      !found &&
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === name &&
      node.initializer
    )
      found = unwrap(node.initializer)
  })
  return found
}

const propertyName = (property: ts.ObjectLiteralElementLike) =>
  property.name &&
  (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))
    ? property.name.text
    : undefined

const stringProperty = (object: ts.Expression, name: string) => {
  if (!ts.isObjectLiteralExpression(object)) return undefined
  for (const property of object.properties) {
    if (!ts.isPropertyAssignment(property) || propertyName(property) !== name)
      continue
    const value = unwrap(property.initializer)
    if (ts.isStringLiteralLike(value)) return value.text
  }
  return undefined
}

const fail = (app: string, what: string, path: string): never => {
  throw new Error(
    `${app}: cannot read ${what} in ${path}; its shape changed. Update apps/account/scripts/lib/count-keys.ts.`,
  )
}

const nonEmpty = (app: string, what: string, path: string, keys: string[]) =>
  keys.length ? keys : fail(app, what, path)

/** `const NAME = [{ key: '…' }, …]`: each element's `key`. */
const arrayKeys = (app: string, path: string, text: string, name: string) => {
  const value = variable(parse(path, text), name)
  if (!value || !ts.isArrayLiteralExpression(value))
    return fail(app, `the array ${name}`, path)
  return nonEmpty(
    app,
    `the array ${name}`,
    path,
    value.elements.map(
      (element) =>
        stringProperty(unwrap(element), 'key') ??
        fail(app, `a literal key in ${name}`, path),
    ),
  )
}

/** `const NAME = { … }`: its property names (or string values). */
const objectEntries = (
  app: string,
  path: string,
  text: string,
  name: string,
) => {
  const value = variable(parse(path, text), name)
  if (!value || !ts.isObjectLiteralExpression(value))
    return fail(app, `the object ${name}`, path)
  return value.properties.map((property) => {
    if (!ts.isPropertyAssignment(property))
      return fail(app, `a plain property in ${name}`, path)
    return {
      name: propertyName(property) ?? fail(app, `a key in ${name}`, path),
      value: unwrap(property.initializer),
    }
  })
}

/** String literals given as `key: '…'` or as the first argument of `call(…)`. */
const literalsIn = (node: ts.Node, call?: string) => {
  const found: string[] = []
  walk(node, (child) => {
    if (
      ts.isPropertyAssignment(child) &&
      propertyName(child) === 'key' &&
      ts.isStringLiteralLike(unwrap(child.initializer))
    )
      found.push((unwrap(child.initializer) as ts.StringLiteralLike).text)
    if (
      call &&
      ts.isCallExpression(child) &&
      ts.isIdentifier(child.expression) &&
      child.expression.text === call &&
      child.arguments[0] &&
      ts.isStringLiteralLike(child.arguments[0])
    )
      found.push(child.arguments[0].text)
  })
  return found
}

const portal = 'convex/accountPortal.ts'

export const appSources: Record<AppId, AppSource> = {
  // `capped('groups', …)` first, then one key per `COUNTED` entry.
  gather: {
    repo: 'gather',
    files: [portal],
    read: (files) => {
      const text = files[portal] ?? ''
      const summary = variable(parse(portal, text), 'summary')
      const direct = summary ? literalsIn(summary, 'capped') : []
      return nonEmpty('gather', 'capped(…) in summary', portal, direct).concat(
        arrayKeys('gather', portal, text, 'COUNTED'),
      )
    },
  },
  // One key per `sources` table the export reads (no `export: false`).
  foundry: {
    repo: 'workouts',
    files: ['convex/lib/personalData.ts'],
    read: (files) => {
      const path = 'convex/lib/personalData.ts'
      return nonEmpty(
        'foundry',
        'exported tables in sources',
        path,
        objectEntries('foundry', path, files[path] ?? '', 'sources')
          .filter(({ value }) => {
            if (!ts.isObjectLiteralExpression(value)) return true
            return !value.properties.some(
              (property) =>
                ts.isPropertyAssignment(property) &&
                propertyName(property) === 'export' &&
                property.initializer.kind === ts.SyntaxKind.FalseKeyword,
            )
          })
          .map(({ name }) => name),
      )
    },
  },
  fairway: {
    repo: 'golf-app',
    files: [portal],
    read: (files) => arrayKeys('fairway', portal, files[portal] ?? '', 'COUNT_KEYS'),
  },
  // The values of `COUNT_KEYS` (table → key). An owner table without an
  // entry would send its table name, but games' own `accountPortal.test.ts`
  // fails until every owner table has one.
  arcade: {
    repo: 'games',
    files: [portal],
    read: (files) =>
      nonEmpty(
        'arcade',
        'COUNT_KEYS',
        portal,
        objectEntries('arcade', portal, files[portal] ?? '', 'COUNT_KEYS').map(
          ({ value }) =>
            ts.isStringLiteralLike(value)
              ? value.text
              : fail('arcade', 'a literal value in COUNT_KEYS', portal),
        ),
      ),
  },
  // Every table in `registry` is counted under its own name.
  archstudio: {
    repo: 'archstudio',
    files: ['convex/lib/account.ts'],
    read: (files) => {
      const path = 'convex/lib/account.ts'
      return nonEmpty(
        'archstudio',
        'registry',
        path,
        objectEntries('archstudio', path, files[path] ?? '', 'registry').map(
          ({ name }) => name,
        ),
      )
    },
  },
  // The literal `key:` entries in `summarize`, then one per `children` table.
  satisfactory: {
    repo: 'satisfactory',
    files: ['convex/lib/account.ts'],
    read: (files) => {
      const path = 'convex/lib/account.ts'
      const source = parse(path, files[path] ?? '')
      let summarize: ts.FunctionDeclaration | undefined
      walk(source, (node) => {
        if (ts.isFunctionDeclaration(node) && node.name?.text === 'summarize')
          summarize = node
      })
      if (!summarize) return fail('satisfactory', 'summarize', path)
      const children = variable(source, 'children')
      if (!children || !ts.isArrayLiteralExpression(children))
        return fail('satisfactory', 'the array children', path)
      return nonEmpty(
        'satisfactory',
        'key: literals in summarize',
        path,
        literalsIn(summarize),
      ).concat(
        children.elements.map((element) =>
          ts.isStringLiteralLike(element)
            ? element.text
            : fail('satisfactory', 'a literal in children', path),
        ),
      )
    },
  },
}

/** Keys without a non-blank Dutch and English label, in the app's order. */
export const unlabelled = (
  keys: string[],
  labels: Record<string, Localized>,
): string[] =>
  [...new Set(keys)].filter((key) => {
    const label = Object.hasOwn(labels, key) ? labels[key] : undefined
    return !label?.nl?.trim() || !label?.en?.trim()
  })

/** The raw URL of a file on a repository's `main`. */
export const rawUrl = (repo: string, path: string) =>
  `https://raw.githubusercontent.com/AppElent/${repo}/main/${path}`
