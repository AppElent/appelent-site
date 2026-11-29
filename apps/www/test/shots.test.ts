import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { shotFiles } from '../src/content/shots.ts'
import { locales } from '../src/i18n/index.ts'

describe('screenshot assets', () => {
  it('has exactly the files the home page uses', () => {
    const onDisk = readdirSync(join(import.meta.dirname, '../assets/shots'))
    expect(onDisk.sort()).toEqual(shotFiles(locales).sort())
  })
})
