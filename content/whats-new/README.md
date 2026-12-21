# What's new (APP-628, APP-1947)

The release notes of every app, grouped per release. Written, not generated:
the daily maintainer round reads developer-home's `changelog.json` (branch
`changelog`) and turns the new user-facing rows into a short digest per app and
ISO week. Readers never see the week: they see releases.

Where they show:

- `appelent.nl/apps/<app>/whats-new` (and `/en/apps/<app>/whats-new`): the
  public page, every release newest first.
- `appelent.nl/apps/<app>/whats-new.json`: the public feed the apps read for
  their own **Wat is er nieuw** screen (schema below).
- The account portal's **Wat is er nieuw** tab
  (`account.appelent.nl/apps/<app>/whats-new`), behind sign-in.
- The latest items on the app cards of the appelent.nl home page.

## Releases

A release is every week file with the same `version` (the version `sync`
stamps from the changelog: the app version the changes ship in). A week without
a version is a web-only release of its date. Inside a release each week shows
only as its date (`since`, the day it reached its stage, else the Sunday that
ends the week); weeks with the same date merge. The release's stage is the one
every week reached, and its date the newest week's. `releasesOf` in
`apps/account/src/whats-new/digest.ts` does this for every reader.

So the weekly files stay the unit you write, and no week was migrated: the
existing files map onto releases 1.0 and 1.1 through their `version`.

```
content/whats-new/<app>/<yyyy>-W<ww>.json   the digest the page shows (nl and en)
content/whats-new/<app>/img/*.webp          its screenshots, under 150 KB each
content/whats-new/<app>/sources.json        week -> changelog row ids it covers
```

`<app>` is `gather`, `foundry`, `fairway`, `arcade` or `helm`. Helm has no
account-portal page; its digests show on appelent.nl and in its feed.
Screenshots are bundled with the portal and with appelent.nl (served from each
site's own origin, no hotlinking). `sources.json` is never bundled.

## A week file

```json
{
  "week": "2026-W47",
  "stage": "web",
  "since": "2026-11-22",
  "version": "1.1.0",
  "unreleased": true,
  "new": [
    {
      "title": { "nl": "…", "en": "…" },
      "body": { "nl": "…", "en": "…" },
      "screenshots": [
        { "file": "2026-w47-shopping.webp", "width": 645, "height": 1400,
          "alt": { "nl": "…", "en": "…" } }
      ]
    }
  ],
  "fixed": [{ "nl": "…", "en": "…" }]
}
```

`stage`, `since`, `version` and `unreleased` are written by `pnpm whats-new
sync`; never edit them by hand. `stage` is what every change of the week
reached: `web` (production web app), `app` (production app update) or `store`.

## Writing rules

- Only what a user notices. Developer-only rows (CI, review rules, contracts,
  `/version`) go in `sources.json` but not on the page. A week with only
  developer-only rows gets a `sources.json` key and no week file; `sync` skips
  it and `pending` stops listing its rows.
- 3 to 6 `new` items with one or two plain sentences; the rest as one-line
  `fixed` bullets. Dutch first, plain words, no jargon.
- One or two screenshots per `new` item, phone shots first. Check every
  screenshot: no real names, emails, addresses or internal labels (issue ids,
  "Dev" builds, tool inspectors).
- No PR numbers, issue ids, links or email addresses in any text; the content
  test refuses them.

## The daily step

From the repository root, with developer-home's `changelog.json` downloaded:

```sh
pnpm whats-new pending changelog.json        # new rows per app and week
pnpm whats-new shot gather 2026-W48 slug URL # one screenshot, prints its entry
# write or extend the week files, add every handled row id to sources.json
pnpm whats-new sync changelog.json           # stage, since, version
pnpm verify                                  # the content test checks it all
```

Then open a pull request `docs(whats-new): <app> digest <week>`, tier `low`.
`sync` puts each week in its release; when an app version reaches the App
Store, its weeks move from "on the web" to "in the App Store" by themselves.
A new version starts a new release on the page: no other step.

## The feed

`/apps/<app>/whats-new.json`, served with `Access-Control-Allow-Origin: *` and
a five-minute cache. Schema 1 (`apps/www/src/content/whats-new.ts`, `Feed`):

```json
{
  "schemaVersion": 1,
  "app": "gather",
  "name": "Gather",
  "page": { "nl": "https://appelent.nl/apps/gather/whats-new", "en": "…" },
  "releases": [
    {
      "id": "1.1.0",
      "version": "1.1.0",
      "stage": "web",
      "unreleased": true,
      "date": "2026-12-14",
      "page": { "nl": "…/apps/gather/whats-new#release-1.1.0", "en": "…" },
      "updates": [
        {
          "date": "2026-12-14",
          "new": [{ "title": { "nl": "…", "en": "…" }, "body": { … },
                    "screenshots": [{ "url": "https://appelent.nl/assets/…",
                                      "width": 645, "height": 1400, "alt": { … } }] }],
          "fixed": [{ "nl": "…", "en": "…" }]
        }
      ]
    }
  ]
}
```

`releases` is newest first. `id` is the version, or `web-YYYY-MM-DD` for a
web-only release (then `version` is null). `stage` is `web`, `app`, `store`
or null (not out yet). An app shows the release of its own version once after
an update, and the whole list in its settings, linking to `page` for the rest.
Adding fields keeps schema 1; anything else raises it.
