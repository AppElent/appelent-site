// The portal label check (APP-2357): reads each app's `main` from GitHub, so it
// runs on its own schedule (.github/workflows/portal-labels.yml), never in
// `pnpm test` or on pull requests.
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { include: ['test/live/*.live.ts'], testTimeout: 30_000 },
})
