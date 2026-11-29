import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { leaks, type WeekDigest } from '../../account/src/whats-new/digest.ts'
import { appIds } from '../src/content/apps.ts'
import { shotFiles } from '../src/content/shots.ts'
import {
  latestNews,
  loadNews,
  type News,
  newsPerApp,
  noNews,
  readWeeks,
  whatsNewDir,
} from '../src/content/whats-new.ts'
import { locales, messages } from '../src/i18n/index.ts'
import { homePage } from '../src/render/home.ts'
import { type AssetUrls, context } from '../src/render/layout.ts'

const text = (en: string) => ({ nl: `${en} (nl)`, en })

function week(name: string, titles: string[]): WeekDigest {
  return {
    week: name,
    stage: 'web',
    since: null,
    version: null,
    unreleased: false,
    new: titles.map((t) => ({
      title: text(t),
      body: text(`${t} body`),
      screenshots: [],
    })),
    fixed: [],
  }
}

describe('latestNews', () => {
  it('takes the newest items, newest week first, in the week’s order', () => {
    const items = latestNews([
      week('2026-W46', ['old']),
      week('2026-W48', ['a', 'b']),
      week('2026-W47', ['c', 'd']),
    ])
    expect(items.map((i) => i.title.en)).toEqual(['a', 'b', 'c'])
    expect(items.map((i) => i.week)).toEqual([
      '2026-W48',
      '2026-W48',
      '2026-W47',
    ])
  })
})

describe('readWeeks', () => {
  it('skips files the portal would drop and files that are not weeks', () => {
    const dir = mkdtempSync(join(tmpdir(), 'whats-new-'))
    mkdirSync(join(dir, 'gather'))
    const good = { ...week('2026-W48', ['Fine']), unreleased: false }
    writeFileSync(join(dir, 'gather', '2026-W48.json'), JSON.stringify(good))
    const bad = week('2026-W47', ['See APP-123'])
    writeFileSync(join(dir, 'gather', '2026-W47.json'), JSON.stringify(bad))
    writeFileSync(join(dir, 'gather', 'sources.json'), '{}')
    expect(readWeeks(dir, 'gather').map((w) => w.week)).toEqual(['2026-W48'])
    expect(readWeeks(dir, 'arcade')).toEqual([])
  })
})

describe('the committed digests', () => {
  const news = loadNews(whatsNewDir)

  it.each(appIds)('give %s two or three items without ids or links', (app) => {
    expect(news[app].length).toBeGreaterThanOrEqual(2)
    expect(news[app].length).toBeLessThanOrEqual(newsPerApp)
    for (const item of news[app]) {
      for (const s of [
        item.title.nl,
        item.title.en,
        item.body.nl,
        item.body.en,
      ])
        expect(leaks(s)).toBeNull()
    }
  })
})

describe('home page What’s new', () => {
  const assets: AssetUrls = {
    css: '/c.css',
    mark: '/m.svg',
    fonts: { text: '/t.woff2', display: '/d.woff2' },
    appIcons: { gather: '/g', foundry: '/f', fairway: '/w', arcade: '/a' },
    badges: { nl: '/nl.svg', en: '/en.svg' },
    shots: Object.fromEntries(shotFiles(locales).map((f) => [f, `/${f}`])),
  }
  const news: News = {
    ...noNews,
    gather: latestNews([week('2026-W48', ['Energy <beta>', 'Web'])]),
  }

  it.each(locales)(
    '%s: lists the items in the page language and links to the portal',
    (locale) => {
      const out = homePage(context(locale, assets, news))
      const t = messages[locale].home.apps
      expect(out).toContain('aria-labelledby="news-gather"')
      expect(out).toContain(
        `>${t.newsTitle}<span class="sr-only">: Gather</span>`,
      )
      expect(out).toContain(
        `<strong>${locale === 'en' ? 'Energy &lt;beta&gt;' : 'Energy &lt;beta&gt; (nl)'}</strong>`,
      )
      expect(out).toContain(
        `href="https://account.appelent.nl/apps/gather/whats-new?lang=${locale}">${t.newsAll}`,
      )
      // An app without digests shows no empty panel.
      expect(out).not.toContain('news-foundry')
    },
  )

  it('renders no panel at all without news', () => {
    expect(homePage(context('nl', assets))).not.toContain('class="app-news"')
  })
})
