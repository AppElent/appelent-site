---
name: verify
description: Verify that an AppElent Site change does what it should by running the checks and driving the affected page, not only tests or typecheck. Run before reporting a nontrivial change done.
---

# Verify (AppElent Site)

1. Run `pnpm verify` (Biome, typecheck, tests) and `pnpm check:project`. When the change can affect a build, also run `pnpm build`. CI runs these, then each app's smoke check.
2. Drive the page the change touches:
   - www (static site): `pnpm dev` builds it and serves it through `wrangler dev`. `pnpm --filter @appelent/www smoke http://127.0.0.1:8787` runs CI's smoke check against it.
   - account (portal): `pnpm dev:account` on `http://127.0.0.1:3481`, with the local build values from `apps/account/.env.example` (see `apps/account/README.md`). Sign in on the Clerk development instance, never with Eric's production account.
3. Without a dev server or credentials, the step 1 checks are the fallback. Say so in the PR.

The shared contract is [verification](../../../docs/standards/verification.md).
