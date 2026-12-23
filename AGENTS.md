# AppElent Site

Run `pnpm verify` before reporting a change done (CI runs it, then the project rules, build and smoke checks).

## Factory workflow

Follow the [factory runbook](https://github.com/AppElent/developer-home/blob/main/RUNBOOK.md) at `~/Developer/developer-home/RUNBOOK.md` for ownership, delivery, review and approvals.

Linear team `APP`, www uses `app:site`, account uses `app:account`. Use `<type>/app-123-short-slug`. Link the issue in the PR, explain the risk and match the `blast-radius:*` label. Attach UI evidence when relevant. Never read production secrets, run direct production deploys from the Mac, or approve manual production releases. Bounded, reviewed PR merges to `main` through CI follow `RUNBOOK.md`.

<!-- appelent-guidelines:start -->
Before implementing or reviewing code, read CODING_STANDARDS.md.
For UI work, also read DESIGN_SYSTEM.md. Follow their task-specific links.
<!-- appelent-guidelines:end -->
