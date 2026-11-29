// The screenshot strip on each app card and its tap-to-enlarge view
// (APP-1026). No client JavaScript: each thumbnail is a button that opens a
// native popover (Esc, the close button or a tap outside closes it). Images
// are lazy, in AVIF with a WebP fallback, at three widths; a closed popover's
// large image is not fetched until it opens.

import type { AppId } from '../content/apps.ts'
import {
  appShots,
  type Shot,
  type ShotFormat,
  type ShotVariant,
  shotFile,
  shotSize,
  shotWidths,
} from '../content/shots.ts'
import type { ShotCopy } from '../i18n/en.ts'
import { fmt, type Messages } from '../i18n/index.ts'
import { type Html, html } from './html.ts'
import type { PageContext } from './layout.ts'

const thumbSizes = '140px'
const largeSizes = `min(calc(100vw - 32px), calc((100vh - 176px) * ${(shotSize.width / shotSize.height).toFixed(3)}), 480px)`

/** The catalog's caption and alt text for a screenshot. */
export function shotCopy(copy: Messages, shot: Shot): ShotCopy | undefined {
  const own: Record<string, ShotCopy> = copy.apps[shot.app].shots
  return own[shot.id]
}

export function shotId(shot: Shot): string {
  return `shot-${shot.app}-${shot.id}`
}

function srcset(
  ctx: PageContext,
  shot: Shot,
  variant: ShotVariant,
  format: ShotFormat,
): string {
  return shotWidths
    .map((w) => `${shotUrl(ctx, shotFile(shot, variant, w, format))} ${w}w`)
    .join(', ')
}

function shotUrl(ctx: PageContext, file: string): string {
  const url = ctx.assets.shots[file]
  if (!url) throw new Error(`Missing screenshot asset ${file}`)
  return url
}

function picture(ctx: PageContext, shot: Shot, sizes: string): Html {
  const { locale } = ctx
  const light = { locale, dark: false }
  const dark = { locale, dark: true }
  const alt = shotCopy(ctx.copy, shot)?.alt ?? ''
  const source = (variant: ShotVariant, format: ShotFormat, media: string) =>
    html`<source type="image/${format}"${media ? html` media="${media}"` : ''} srcset="${srcset(ctx, shot, variant, format)}" sizes="${sizes}">`
  const darkMedia = '(prefers-color-scheme: dark)'
  return html`<picture>${shot.dark ? [source(dark, 'avif', darkMedia), source(dark, 'webp', darkMedia)] : ''}${source(light, 'avif', '')}${source(light, 'webp', '')}<img src="${shotUrl(ctx, shotFile(shot, light, 440, 'webp'))}" alt="${alt}" width="${shotSize.width}" height="${shotSize.height}" loading="lazy" decoding="async"></picture>`
}

export function shotGallery(ctx: PageContext, app: AppId, name: string): Html {
  const list = appShots(app)
  if (list.length === 0) return html``
  const t = ctx.copy.home.apps
  return html`<ul class="shots" aria-label="${fmt(t.shotsLabel, { app: name })}">
${list.map((shot) => html`<li><button type="button" class="shot" popovertarget="${shotId(shot)}">${picture(ctx, shot, thumbSizes)}</button></li>`)}
</ul>
${list.map((shot) => {
  const caption = shotCopy(ctx.copy, shot)?.caption ?? ''
  return html`<div popover id="${shotId(shot)}" class="lightbox" role="dialog" aria-label="${caption}">
<button type="button" class="lightbox-close" popovertarget="${shotId(shot)}" popovertargetaction="hide">${t.shotClose}</button>
<figure>
${picture(ctx, shot, largeSizes)}
<figcaption>${caption}</figcaption>
</figure>
</div>`
})}`
}
