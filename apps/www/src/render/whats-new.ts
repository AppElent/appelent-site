// An app's public What's new page (APP-1947): every release, newest first,
// each with its dated updates. A week shows only as its date.

import {
  type Release,
  shortVersion,
} from '../../../account/src/whats-new/digest.ts'
import {
  type NewsAppId,
  newsApps,
  releaseAnchor,
  releaseStage,
  whatsNewPaths,
} from '../content/whats-new.ts'
import { fmt, type Locale } from '../i18n/index.ts'
import { type Html, html } from './html.ts'
import { arrowIcon } from './icons.ts'
import { document, type PageContext } from './layout.ts'

/** The app icon and the screenshots' URLs, filled in by the build. */
export interface NewsMedia {
  icon: string | null
  /** Screenshot file name → its URL. */
  shots: Record<string, string>
}

const dateLocale: Record<Locale, string> = { nl: 'nl-NL', en: 'en-GB' }

/** `2026-12-14` → "14 december 2026" / "14 December 2026". */
export function formatDate(day: string, locale: Locale): string {
  return new Intl.DateTimeFormat(dateLocale[locale], {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${day}T12:00:00Z`))
}

function releaseTitle(ctx: PageContext, release: Release): string {
  const t = ctx.copy.whatsNew
  return release.version
    ? fmt(t.version, { version: shortVersion(release.version) })
    : fmt(t.webRelease, { date: formatDate(release.date, ctx.locale) })
}

function releaseSection(
  ctx: PageContext,
  app: NewsAppId,
  release: Release,
  media: NewsMedia,
): Html {
  const { locale } = ctx
  const t = ctx.copy.whatsNew
  const id = releaseAnchor(release)
  const shown = releaseStage(app, release)
  const stage = shown
    ? fmt(t.stages[shown], { date: formatDate(release.date, locale) })
    : t.stages.coming
  return html`<section class="card release" id="${id}" aria-labelledby="${id}-title">
<div class="release-head">
<h2 id="${id}-title" class="section-title">${releaseTitle(ctx, release)}</h2>
<span class="pill-teal">${stage}</span>
${release.version && release.unreleased ? html`<span class="small muted">${t.notInStore}</span>` : ''}
</div>
${release.updates.map(
  (update) => html`<div class="release-update">
<h3 class="release-date"><time datetime="${update.date}">${formatDate(update.date, locale)}</time></h3>
${
  update.new.length
    ? html`<ul class="release-new" aria-label="${t.newLabel}">
${update.new.map(
  (item) => html`<li>
<strong>${item.title[locale]}</strong>
<p class="muted">${item.body[locale]}</p>
${
  item.screenshots.length
    ? html`<div class="release-shots">${item.screenshots.map((shot) => {
        const src = media.shots[shot.file]
        return src
          ? html`<img src="${src}" width="${shot.width}" height="${shot.height}" alt="${shot.alt[locale]}" loading="lazy" decoding="async">`
          : ''
      })}</div>`
    : ''
}
</li>`,
)}
</ul>`
    : ''
}
${
  update.fixed.length
    ? html`<p class="eyebrow">${t.fixedLabel}</p>
<ul class="release-fixed">
${update.fixed.map((line) => html`<li>${line[locale]}</li>`)}
</ul>`
    : ''
}
</div>`,
)}
</section>`
}

export function whatsNewPage(
  ctx: PageContext,
  app: NewsAppId,
  releases: readonly Release[],
  media: NewsMedia,
): string {
  const t = ctx.copy.whatsNew
  const info = newsApps.find((a) => a.id === app)
  if (!info) throw new Error(`Unknown app: ${app}`)
  const name = info.name
  const main = html`<div class="narrow">
<div class="page-head">
<div class="app-head">
${media.icon ? html`<img class="app-icon" src="${media.icon}" alt="" width="64" height="64">` : ''}
<h1 class="display-2">${fmt(t.title, { app: name })}</h1>
</div>
<p class="lead muted">${t.lead}</p>
<p><a class="news-open" href="${info.web}">${fmt(t.openWeb, { app: name })}${arrowIcon}</a></p>
</div>
${
  releases.length
    ? html`<div class="releases">${releases.map((r) => releaseSection(ctx, app, r, media))}</div>`
    : html`<section class="card"><p class="muted">${fmt(t.empty, { app: name })}</p></section>`
}
</div>`

  return document(ctx, {
    page: null,
    paths: whatsNewPaths(app),
    title: fmt(t.metaTitle, { app: name }),
    description: fmt(t.description, { app: name }),
    main,
  })
}
