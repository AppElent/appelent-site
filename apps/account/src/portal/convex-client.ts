// The real per-app client: one ConvexHttpClient per app deployment, signed in
// with the shared Clerk session's `convex` token. No WebSocket: the portal
// only makes one-shot reads, and the CSP then allows https to the configured hosts.
import { ConvexHttpClient } from 'convex/browser'
import { makeFunctionReference } from 'convex/server'
import { ConvexError } from 'convex/values'
import { convexSiteUrl } from '../lib/csp.ts'
import {
  type DownloadedFile,
  type ExportPage,
  type PortalClient,
  parseExportPage,
  parseSummary,
  type Summary,
} from './contract.ts'

/** `fresh`: skip Clerk's token cache (after an app refused the last one). */
export type TokenSource = (fresh?: boolean) => Promise<string | null>

/**
 * Convex itself refusing the token (HTTP 401, for example a token that
 * expired in transit) before any app code runs. The SDK would turn this into
 * a plain `Error`, so the client's fetch marks it.
 */
export class TokenRejected extends Error {
  override name = 'TokenRejected'
}

/** Fetch for the SDK: a 401 becomes `TokenRejected`, everything else passes. */
export const markTokenRejected: typeof fetch = async (input, init) => {
  const response = await globalThis.fetch(input, init)
  if (response.status === 401) {
    // The status is enough: a body cut off mid-read is still a refusal.
    const body = await response.text().catch(() => '')
    throw new TokenRejected(body || 'Unauthorized')
  }
  return response
}

/**
 * An app saying the caller is not signed in: Foundry's `unauthenticated`
 * code, Gather's `Not authenticated` or keyed `groups:not-signed-in`, or
 * Convex's 401. A cached token can expire between Clerk and the app, so this
 * earns one retry with a fresh token.
 */
export function isUnauthenticated(error: unknown): boolean {
  if (error instanceof TokenRejected) return true
  if (!(error instanceof ConvexError)) return false
  const data: unknown = error.data
  if (data === 'Not authenticated' || data === 'unauthenticated') return true
  if (typeof data !== 'object' || data === null) return false
  const { code, kind } = data as { code?: unknown; kind?: unknown }
  return (
    code === 'unauthenticated' ||
    code === 'signInRequired' ||
    kind === 'groups:not-signed-in'
  )
}

/** The `sub` claim of a JWT, without verifying it (the app does that). */
export function tokenSubject(jwt: string | null): string | null {
  const payload = jwt?.split('.')[1]
  if (!payload) return null
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'))
    const sub: unknown = (JSON.parse(json) as { sub?: unknown }).sub
    return typeof sub === 'string' ? sub : null
  } catch {
    return null
  }
}

/**
 * Only `owner`'s tokens: if another account becomes active mid-export, its
 * token is never sent with this account's cursor; the call fails as "no
 * token" instead.
 */
export function ownTokens(
  owner: string | null,
  source: TokenSource,
): TokenSource {
  return async (fresh) => {
    const jwt = await source(fresh)
    return owner !== null && tokenSubject(jwt) === owner ? jwt : null
  }
}

/**
 * The full URL for a `download` path on `site`, or null when the path would
 * leave that origin: the person's token goes to the app's own host only.
 */
export function downloadUrl(site: string, path: string): string | null {
  if (!/^\/[A-Za-z0-9/_-]+$/.test(path)) return null
  const url = new URL(path, site)
  return url.origin === new URL(site).origin ? url.href : null
}

const summaryRef = makeFunctionReference<'query', Record<string, never>>(
  'accountPortal:summary',
)
const exportPageRef = makeFunctionReference<'query', { cursor: string | null }>(
  'accountPortal:exportPage',
)

/** A call slower than this counts as unreachable. */
export const CALL_TIMEOUT_MS = 20_000

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Timed out')), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}

export function createConvexPortalClient(
  app: string,
  url: string,
  getToken: TokenSource,
): PortalClient {
  const client = new ConvexHttpClient(url, {
    logger: false,
    fetch: markTokenRejected,
  })
  function call<T>(run: (token: string) => Promise<T>): Promise<T> {
    // One deadline over the token and the query: a stalled token refresh is
    // as unreachable as a stalled app, and a late token starts nothing.
    let expired = false
    const once = async (fresh: boolean) => {
      const token = await getToken(fresh)
      if (expired) throw new Error('Timed out')
      // Never call an app anonymously: every portal function resolves the
      // caller from the token.
      if (!token) throw new Error('No Clerk session token')
      client.setAuth(token)
      return run(token)
    }
    const attempt = async () => {
      try {
        return await once(false)
      } catch (error) {
        if (expired || !isUnauthenticated(error)) throw error
        return once(true)
      }
    }
    return withTimeout(attempt(), CALL_TIMEOUT_MS).catch((error: unknown) => {
      expired = true
      throw error
    })
  }
  const site = convexSiteUrl(url)
  return {
    async summary(): Promise<Summary | null> {
      return parseSummary(await call(() => client.query(summaryRef, {})))
    },
    async exportPage(cursor: string | null): Promise<ExportPage> {
      return parseExportPage(
        await call(() => client.query(exportPageRef, { cursor })),
        app,
      )
    },
    async download(path: string): Promise<DownloadedFile | null> {
      const target = site ? downloadUrl(site, path) : null
      if (!target) throw new Error('Download path not allowed')
      // Through `call`: the same deadline, fresh-token retry and owner check.
      return call(async (token) => {
        const response = await markTokenRejected(target, {
          headers: { Authorization: `Bearer ${token}` },
        })
        if (response.status === 404) return null
        if (!response.ok) throw new Error(`Download failed: ${response.status}`)
        return {
          contentType: response.headers.get('Content-Type') ?? 'image/jpeg',
          bytes: new Uint8Array(await response.arrayBuffer()),
        }
      })
    },
  }
}
