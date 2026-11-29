// Screenshots on the home page's app cards (APP-1026). This module holds only
// data; captions and alt text live in the catalog under `apps.<id>.shots`.
// `scripts/shots.ts` makes the image files in assets/shots/ from the store
// screenshot sets; the build fingerprints them like the app icons.

import type { Locale } from '../i18n/core.ts'
import type { AppId } from './apps.ts'

export interface Shot {
  app: AppId
  /** Key under `apps.<app>.shots` in the catalog, and part of the file name. */
  id: string
  /** One image per locale (the app's NL and EN store sets), or one for both. */
  localized: boolean
  /** Also a dark-mode image, shown when the OS prefers dark. */
  dark: boolean
}

export const shots: readonly Shot[] = [
  { app: 'gather', id: 'meals', localized: false, dark: true },
  { app: 'gather', id: 'recipes', localized: false, dark: true },
  { app: 'gather', id: 'recipe', localized: false, dark: true },
  { app: 'gather', id: 'groceries', localized: false, dark: true },
  { app: 'gather', id: 'tasks', localized: false, dark: true },
  { app: 'foundry', id: 'home', localized: true, dark: false },
  { app: 'foundry', id: 'session', localized: true, dark: false },
  { app: 'foundry', id: 'progress', localized: true, dark: false },
  { app: 'foundry', id: 'nutrition', localized: true, dark: false },
  { app: 'foundry', id: 'week', localized: true, dark: false },
  { app: 'fairway', id: 'stats', localized: true, dark: false },
  { app: 'fairway', id: 'scorecard', localized: true, dark: false },
  { app: 'fairway', id: 'round', localized: true, dark: false },
  { app: 'arcade', id: 'play', localized: true, dark: false },
  { app: 'arcade', id: 'cards', localized: true, dark: false },
  { app: 'arcade', id: 'pesten', localized: true, dark: false },
  { app: 'arcade', id: 'sudoku', localized: true, dark: false },
  { app: 'arcade', id: 'backgammon', localized: true, dark: false },
]

/** Every image is a phone screenshot at this aspect (iPhone 6.9"). */
export const shotSize = { width: 1320, height: 2868 } as const
export const shotWidths = [220, 440, 900] as const
export const shotFormats = ['avif', 'webp'] as const
export type ShotFormat = (typeof shotFormats)[number]

export interface ShotVariant {
  locale: Locale
  dark: boolean
}

/** The file name under assets/shots/, e.g. `foundry-home-nl-440.avif`. */
export function shotFile(
  shot: Shot,
  variant: ShotVariant,
  width: number,
  format: ShotFormat,
): string {
  const lang = shot.localized ? variant.locale : 'all'
  const theme = variant.dark ? '-dark' : ''
  return `${shot.app}-${shot.id}-${lang}${theme}-${width}.${format}`
}

/** Every file the site needs, without duplicates. */
export function shotFiles(locales: readonly Locale[]): string[] {
  const files = new Set<string>()
  for (const shot of shots) {
    for (const locale of locales) {
      for (const dark of shot.dark ? [false, true] : [false]) {
        for (const width of shotWidths) {
          for (const format of shotFormats) {
            files.add(shotFile(shot, { locale, dark }, width, format))
          }
        }
      }
    }
  }
  return [...files]
}

export function appShots(app: AppId): Shot[] {
  return shots.filter((shot) => shot.app === app)
}
