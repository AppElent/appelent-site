# Release notes per release (APP-1947)

Eric, 21 Dec 2026: every change on the changelog, shown on appelent.nl and in
the apps, grouped per release.

## Decisions (defaults, no open product choice)

- **Mapped, not migrated.** The weekly digest files stay the unit the
  maintainer writes; `releasesOf` groups them per app version (`version`, which
  `sync` stamps). A week without a version is a web-only release of its date.
  No content file changed.
- **A week shows only as its date**: the day it reached its stage (`since`),
  else the Sunday ending the week. Weeks with the same date merge (1.0's three
  backfilled weeks all reached the store on 25 Nov, so they read as one).
- **Release status** is the stage every week reached; "not in the App Store
  yet" while the version is unreleased.
- **Public page** `/apps/<app>/whats-new`, `/en/apps/<app>/whats-new`: the site's
  page head (icon, title, lead, open-app link), then one card per release.
  Screenshots are copied into the site's `/assets/` (no hotlinking).
- **Feed** `/apps/<app>/whats-new.json`, schema 1, `Access-Control-Allow-Origin: *`,
  five-minute cache. Documented in `content/whats-new/README.md`.
- **Portal tab** shows the same releases (filters unchanged).
- **Helm** is a digest app with a page and a feed, not a home-page card. Its
  digests start once the changelog reads its (private) repository.
- The home cards' "All that's new" now opens the public page instead of the
  portal (public, no sign-in).

## Screens

| Gather, desktop (nl) | Foundry, phone (en) | Arcade Club, phone, dark |
| --- | --- | --- |
| ![](desktop-nl.webp) | ![](phone-en.webp) | ![](phone-nl-dark.webp) |

Helm without digests: ![](helm-empty.webp) · Home card link: ![](home-card.webp)
