// Makes the home page screenshots in assets/shots/ (APP-1026) from the store
// screenshot sets on Eric's Mac. Run by hand after a set changes:
//
//   node scripts/shots.ts [screenshots root, default ~/Developer/.screenshots]
//
// Look at every source image before adding it: demo or seed data only, no
// real names, emails, addresses or golf clubs. Fairway's seed rounds are
// played on a real course, so its club name is painted out (`redact`) and the
// screens that show it more than once (home, the hole map) stay out.

import { mkdirSync, readdirSync, rmSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import {
  type Shot,
  type ShotVariant,
  shotFile,
  shotSize,
  shots,
  shotWidths,
} from '../src/content/shots.ts'
import { locales } from '../src/i18n/index.ts'

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets/shots')
const root = process.argv[2] ?? join(homedir(), 'Developer/.screenshots')

const storeLocale = { nl: 'nl-NL', en: 'en-US' } as const

/** A box in source pixels (1320 × 2868), filled with the pixel left of it. */
interface Box {
  left: number
  top: number
  width: number
  height: number
}

interface Source {
  path: (variant: ShotVariant) => string
  redact?: Box[]
}

const store = (set: string, file: string, redact?: Box[]): Source => ({
  path: ({ locale }) =>
    join(root, set, 'iphone-6.9', storeLocale[locale], `${file}.png`),
  redact,
})

// Gather's store set (APP-234) shows empty groups; the 23 Nov design shots
// show the seeded sample household (convex/lib/seed/sampleHousehold.ts), in
// English, light and dark.
const gather = (screen: string): Source => ({
  path: ({ dark }) =>
    join(
      root,
      'gather-web-alignment',
      `ios-${screen}-ios-${dark ? 'dark' : 'light'}.png`,
    ),
})

const clubTitle = { scorecard: 430, round: 392 } as const

const sources: Record<string, Source> = {
  'gather-meals': gather('meal-planner'),
  'gather-recipes': gather('recipes'),
  'gather-recipe': gather('recipe-detail'),
  'gather-groceries': gather('groceries'),
  'gather-tasks': gather('task-list'),
  'foundry-home': store('APP-433/foundry', '01-home'),
  'foundry-session': store('APP-433/foundry', '03-session'),
  'foundry-progress': store('APP-433/foundry', '04-progress'),
  'foundry-nutrition': store('APP-433/foundry', '05-nutrition'),
  'foundry-week': store('APP-433/foundry', '06-week'),
  'fairway-stats': store('APP-433/fairway', '04-stats'),
  'fairway-scorecard': store('APP-433/fairway', '03-scorecard', [
    { left: 40, top: clubTitle.scorecard, width: 1000, height: 80 },
  ]),
  'fairway-round': store('APP-433/fairway', '05-round', [
    { left: 40, top: clubTitle.round, width: 1000, height: 76 },
  ]),
  'arcade-play': store('APP-62/arcade', '01-home'),
  'arcade-cards': store('APP-62/arcade', '03-card-club'),
  'arcade-pesten': store('APP-62/arcade', '04-pesten'),
  'arcade-sudoku': store('APP-62/arcade', '02-sudoku'),
  'arcade-backgammon': store('APP-62/arcade', '06-backgammon'),
}

async function load(source: Source, variant: ShotVariant): Promise<Buffer> {
  const image = sharp(source.path(variant)).resize(shotSize.width)
  if (!source.redact) return image.png().toBuffer()
  const { data, info } = await image.raw().toBuffer({ resolveWithObject: true })
  for (const box of source.redact) {
    const at = (box.top * info.width + box.left - 8) * info.channels
    const fill = data.subarray(at, at + info.channels)
    for (let y = box.top; y < box.top + box.height; y++) {
      for (let x = box.left; x < box.left + box.width; x++) {
        data.set(fill, (y * info.width + x) * info.channels)
      }
    }
  }
  return sharp(data, { raw: info }).png().toBuffer()
}

async function write(shot: Shot, variant: ShotVariant): Promise<void> {
  const source = sources[`${shot.app}-${shot.id}`]
  if (!source) throw new Error(`No source for ${shot.app}-${shot.id}`)
  const full = await load(source, variant)
  for (const width of shotWidths) {
    const resized = sharp(full).resize(width)
    await resized
      .clone()
      .avif({ quality: 50, effort: 6 })
      .toFile(join(out, shotFile(shot, variant, width, 'avif')))
    await resized
      .clone()
      .webp({ quality: 74, effort: 6 })
      .toFile(join(out, shotFile(shot, variant, width, 'webp')))
  }
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const shot of shots) {
  const langs = shot.localized ? locales : locales.slice(0, 1)
  for (const locale of langs) {
    for (const dark of shot.dark ? [false, true] : [false]) {
      await write(shot, { locale, dark })
    }
  }
}
console.log(`Wrote ${readdirSync(out).length} files to ${out}`)
