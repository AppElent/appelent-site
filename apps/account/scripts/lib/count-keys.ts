// Reads the `summary.counts` keys each app's `main` can send from its source,
// so the label check (`test/live/portal-labels.live.ts`, APP-2357) can list
// keys that have no portal label. Each app builds its keys differently; every
// reader parses one known shape with the TypeScript AST and throws when that
// shape is gone. It also checks every key the app's `summary` builds: a
// literal is a key, the registry's expression is known, and anything else
// fails. What it cannot see is a registry the app consumes in a new way while
// keeping the same expression; the app's own tests cover its registry.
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

/** The function named `name`, or the handler of `const name = query({ … })`. */
const counter = (source: ts.SourceFile, name: string) => {
  let found: ts.Node | undefined
  walk(source, (node) => {
    if (found) return
    if (ts.isFunctionDeclaration(node) && node.name?.text === name) found = node
    else if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === name &&
      node.initializer
    )
      found = node.initializer
  })
  // `query({ args, returns, handler })`: only the handler builds counts.
  if (found && ts.isCallExpression(found)) {
    const options = found.arguments[0] && unwrap(found.arguments[0])
    const handler =
      options && ts.isObjectLiteralExpression(options)
        ? options.properties.find((property) => propertyName(property) === 'handler')
        : undefined
    if (handler && ts.isMethodDeclaration(handler)) return handler
    // A handler written elsewhere (`handler: buildSummary`) is not followed.
    if (
      handler &&
      ts.isPropertyAssignment(handler) &&
      (ts.isArrowFunction(unwrap(handler.initializer)) ||
        ts.isFunctionExpression(unwrap(handler.initializer)))
    )
      return handler.initializer
    return undefined
  }
  return found
}

const bindingNames = (name: ts.BindingName): string[] =>
  ts.isIdentifier(name)
    ? [name.text]
    : name.elements.flatMap((element) =>
        ts.isBindingElement(element) ? bindingNames(element.name) : [],
      )

/**
 * The names a known expression reads (`key`, `table`) must come from the
 * registry: a callback parameter or a `for … of` over a named collection,
 * never a `const key = '…'` or an assignment, which would hide a new key.
 */
const checkBindings = (
  app: string,
  path: string,
  name: string,
  node: ts.Node,
  names: Set<string>,
) => {
  walk(node, (child) => {
    if (ts.isVariableDeclaration(child)) {
      const list = child.parent
      const loop = list?.parent
      const fromRegistry =
        loop &&
        ts.isForOfStatement(loop) &&
        loop.initializer === list &&
        !ts.isArrayLiteralExpression(unwrap(loop.expression))
      for (const bound of bindingNames(child.name))
        if (names.has(bound) && !fromRegistry)
          fail(app, `a count key bound as \`${bound}\` in ${name}`, path)
    }
    if (
      ts.isBinaryExpression(child) &&
      child.operatorToken.kind >= ts.SyntaxKind.FirstAssignment &&
      child.operatorToken.kind <= ts.SyntaxKind.LastAssignment &&
      ts.isIdentifier(child.left) &&
      names.has(child.left.text)
    )
      fail(app, `a count key assigned to \`${child.left.text}\` in ${name}`, path)
  })
}

/**
 * Every count key `name` builds itself. Each `key` property (and, with
 * `call`, each first argument of `call(…)`) is either a string literal, which
 * is a key, or exactly one of `known`: the expression that sends the keys of
 * the app's registry. Anything else fails, so a new key the reader cannot
 * follow never passes silently.
 */
const counted = (
  app: string,
  path: string,
  text: string,
  name: string,
  known: string[],
  call?: string,
) => {
  const source = parse(path, text)
  const node = counter(source, name)
  if (!node) return fail(app, name, path)
  const read = new Set<string>()
  for (const expression of known)
    walk(parse(path, expression), (child) => {
      if (ts.isIdentifier(child)) read.add(child.text)
    })
  read.delete('COUNT_KEYS')
  checkBindings(app, path, name, node, read)
  const found: string[] = []
  const seen = new Set<string>()
  const take = (expression: ts.Expression) => {
    const value = unwrap(expression)
    const text = value.getText(source)
    if (ts.isStringLiteralLike(value)) found.push(value.text)
    else if (known.includes(text)) seen.add(text)
    else fail(app, `the count key \`${text}\` in ${name}`, path)
  }
  walk(node, (child) => {
    if (ts.isPropertyAssignment(child) && propertyName(child) === 'key')
      take(child.initializer)
    else if (
      ts.isShorthandPropertyAssignment(child) &&
      child.name.text === 'key'
    )
      take(child.name)
    else if (
      call &&
      ts.isCallExpression(child) &&
      ts.isIdentifier(child.expression) &&
      child.expression.text === call &&
      child.arguments[0]
    )
      take(child.arguments[0])
  })
  // Counts built in a helper the handler calls would pass with no keys.
  for (const expression of known)
    if (!seen.has(expression))
      fail(app, `the registry's count keys (\`${expression}\`) in ${name}`, path)
  return found
}

const portal = 'convex/accountPortal.ts'
const planner = 'convex/lib/account.ts'

export const appSources: Record<AppId, AppSource> = {
  // `capped('groups', …)` first, then `capped(key, …)` per `COUNTED` entry.
  gather: {
    repo: 'gather',
    files: [portal],
    read: (files) => {
      const text = files[portal] ?? ''
      return counted('gather', portal, text, 'summary', ['key'], 'capped').concat(
        arrayKeys('gather', portal, text, 'COUNTED'),
      )
    },
  },
  // One key per `exportTables` entry: the `sources` tables without
  // `export: false`.
  foundry: {
    repo: 'workouts',
    files: [portal, 'convex/lib/personalData.ts'],
    read: (files) => {
      const path = 'convex/lib/personalData.ts'
      const registry = objectEntries('foundry', path, files[path] ?? '', 'sources')
        .filter(({ value }) => {
          if (!ts.isObjectLiteralExpression(value)) return true
          return !value.properties.some(
            (property) =>
              ts.isPropertyAssignment(property) &&
              propertyName(property) === 'export' &&
              property.initializer.kind === ts.SyntaxKind.FalseKeyword,
          )
        })
        .map(({ name }) => name)
      return counted('foundry', portal, files[portal] ?? '', 'summary', [
        'key',
      ]).concat(
        nonEmpty('foundry', 'exported tables in sources', path, registry),
      )
    },
  },
  fairway: {
    repo: 'golf-app',
    files: [portal],
    read: (files) => {
      const text = files[portal] ?? ''
      return counted('fairway', portal, text, 'summary', ['key']).concat(
        arrayKeys('fairway', portal, text, 'COUNT_KEYS'),
      )
    },
  },
  // The values of `COUNT_KEYS` (table → key). An owner table without an
  // entry would send its table name (`?? table`); games' own
  // `accountPortal.test.ts` fails until every owner table has one, so this
  // check leaves that case to it.
  arcade: {
    repo: 'games',
    files: [portal],
    read: (files) => {
      const text = files[portal] ?? ''
      return counted('arcade', portal, text, 'summary', [
        'COUNT_KEYS[table] ?? table',
      ]).concat(
        nonEmpty(
          'arcade',
          'COUNT_KEYS',
          portal,
          objectEntries('arcade', portal, text, 'COUNT_KEYS').map(({ value }) =>
            ts.isStringLiteralLike(value)
              ? value.text
              : fail('arcade', 'a literal value in COUNT_KEYS', portal),
          ),
        ),
      )
    },
  },
  // Every table in `registry` is counted under its own name.
  archstudio: {
    repo: 'archstudio',
    files: [planner],
    read: (files) => {
      const text = files[planner] ?? ''
      return counted('archstudio', planner, text, 'summarize', ['key']).concat(
        nonEmpty(
          'archstudio',
          'registry',
          planner,
          objectEntries('archstudio', planner, text, 'registry').map(
            ({ name }) => name,
          ),
        ),
      )
    },
  },
  // The literal keys in `summarize`, then one per `children` table.
  satisfactory: {
    repo: 'satisfactory',
    files: [planner],
    read: (files) => {
      const text = files[planner] ?? ''
      const children = variable(parse(planner, text), 'children')
      if (!children || !ts.isArrayLiteralExpression(children))
        return fail('satisfactory', 'the array children', planner)
      return nonEmpty(
        'satisfactory',
        'literal keys in summarize',
        planner,
        counted('satisfactory', planner, text, 'summarize', ['key']),
      ).concat(
        children.elements.map((element) =>
          ts.isStringLiteralLike(element)
            ? element.text
            : fail('satisfactory', 'a literal in children', planner),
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
