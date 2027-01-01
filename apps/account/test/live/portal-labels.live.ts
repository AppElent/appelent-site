// Every count key an app's `main` can send has a Dutch and English label in
// src/portal/apps.ts (APP-2357). Run with `pnpm check:labels`; what to do when
// it fails is in the account README ("Portal label check").
import { describe, expect, it } from 'vitest'
import { appSources, rawUrl, unlabelled } from '../../scripts/lib/count-keys.ts'
import { type AppId, apps } from '../../src/portal/apps.ts'

const fetchText = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`)
  return response.text()
}

describe('portal labels for every app count key on main', () => {
  it.each(Object.entries(appSources))('%s', async (app, source) => {
    const files = Object.fromEntries(
      await Promise.all(
        source.files.map(
          async (path) =>
            [path, await fetchText(rawUrl(source.repo, path))] as const,
        ),
      ),
    )
    const missing = unlabelled(source.read(files), apps[app as AppId].labels)
    expect(
      missing.map((key) => `${app}: ${key}`),
      `count keys ${source.repo} main sends without an nl + en label in apps/account/src/portal/apps.ts`,
    ).toEqual([])
  })
})
