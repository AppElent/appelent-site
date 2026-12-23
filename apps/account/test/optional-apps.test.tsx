import { screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { convexUrlProblems } from '../scripts/lib/build-values.ts'

const arch = 'https://fortunate-okapi-118.convex.cloud'
const sat = 'https://intent-anteater-262.convex.cloud'
const original = ['gather', 'foundry', 'fairway', 'arcade']
afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

it('rejects a swapped or unexpected deployment before it can receive a token', async () => {
  const values = {
    VITE_ARCHSTUDIO_CONVEX_URL: sat,
    VITE_SATISFACTORY_CONVEX_URL: 'https://unknown.convex.cloud',
  }
  expect(convexUrlProblems(values)).toHaveLength(2)
  for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value)
  const { appIds, isAppId } = await import('../src/portal/apps.ts')
  expect(appIds).toEqual(original)
  expect(isAppId('archstudio')).toBe(false)
  const { convexUrls } = await import('../src/config.ts')
  expect(convexUrls.satisfactory).toBeUndefined()
  expect(convexUrls.archstudio).toBeUndefined()
})
it('can enable one app independently', async () => {
  vi.stubEnv('VITE_ARCHSTUDIO_CONVEX_URL', arch)
  vi.stubEnv('VITE_SATISFACTORY_CONVEX_URL', '')
  const { appIds } = await import('../src/portal/apps.ts')
  expect(appIds).toEqual([...original, 'archstudio'])
})
it('includes both approved apps in the overview and uses the actual total', async () => {
  const values = {
    VITE_ARCHSTUDIO_CONVEX_URL: arch,
    VITE_SATISFACTORY_CONVEX_URL: sat,
  }
  expect(convexUrlProblems(values)).toEqual([])
  for (const [key, value] of Object.entries(values)) vi.stubEnv(key, value)
  const { fakeClients } = await import('../src/portal/fake.ts')
  const { renderScreen } = await import('./render.tsx')
  const { Overview } = await import('../src/screens/Overview.tsx')
  renderScreen(<Overview user={{ firstName: 'Sam', email: null }} />, {
    clients: fakeClients('regular'),
  })
  expect(await screen.findByText('5 van 6 in gebruik')).toBeInTheDocument()
  expect(
    screen.getByText(/Voor ArchStudio en Satisfactory Planner/),
  ).toBeInTheDocument()
  expect(screen.getByText('ArchStudio')).toBeInTheDocument()
  expect(screen.getByText('Satisfactory Planner')).toBeInTheDocument()
})
