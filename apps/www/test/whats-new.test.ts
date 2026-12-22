import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  leaks,
  releasesOf,
  type WeekDigest,
} from '../../account/src/whats-new/digest.ts'
import { appIds } from '../src/content/apps.ts'
import { shotFiles } from '../src/content/shots.ts'
import {
  feed,
  latestNews,
  loadNews,
  loadReleases,
  type News,
  newsAppIds,
  newsPerApp,
  noNews,
  readWeeks,
  whatsNewDir,
} from '../src/content/whats-new.ts'
import { locales, messages } from '../src/i18n/index.ts'
import { homePage } from '../src/render/home.ts'
import { type AssetUrls, context } from '../src/render/layout.ts'
import { formatDate, whatsNewPage } from '../src/render/whats-new.ts'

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

  it('takes a week’s web deploys newest first', () => {
    const deploy = (since: string, title: string) => ({
      ...week('2026-W48', [title]),
      since,
    })
    const items = latestNews([
      deploy('2026-11-26', 'thu'),
      deploy('2026-11-23', 'mon'),
      deploy('2026-11-24', 'tue'),
      deploy('2026-11-25', 'wed'),
    ])
    expect(items.map((i) => i.title.en)).toEqual(['thu', 'wed', 'tue'])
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
        `href="${locale === 'en' ? '/en' : ''}/apps/gather/whats-new">${t.newsAll}`,
      )
      // An app without digests shows no empty panel.
      expect(out).not.toContain('news-foundry')
    },
  )

  it('renders no panel at all without news', () => {
    expect(homePage(context('nl', assets))).not.toContain('class="app-news"')
  })
})

const releaseWeeks: WeekDigest[] = [
  {
    ...week('2026-W47', ['Loyalty cards']),
    stage: 'store',
    since: '2026-11-25',
    version: '1.0.0',
  },
  {
    ...week('2026-W50', ['Energy <prices>']),
    since: '2026-12-11',
    version: '1.1.0',
    unreleased: true,
    fixed: [text('Links are easier to read')],
  },
]
releaseWeeks[1]?.new[0]?.screenshots.push({
  file: '2026-w50-energy.webp',
  width: 600,
  height: 1300,
  alt: text('The energy screen'),
})

describe('an app’s What’s new page', () => {
  const assets: AssetUrls = {
    css: '/c.css',
    mark: '/m.svg',
    fonts: { text: '/t.woff2', display: '/d.woff2' },
    appIcons: { gather: '/g', foundry: '/f', fairway: '/w', arcade: '/a' },
    badges: { nl: '/nl.svg', en: '/en.svg' },
    shots: {},
  }
  const releases = releasesOf(releaseWeeks)
  const media = {
    icon: '/assets/gather.png',
    shots: { '2026-w50-energy.webp': '/assets/energy.abc.webp' },
  }

  it.each(locales)(
    '%s: lists every release, newest first, by date',
    (locale) => {
      const out = whatsNewPage(
        context(locale, assets),
        'gather',
        releases,
        media,
      )
      const t = messages[locale].whatsNew
      const prefix = locale === 'en' ? '/en' : ''
      expect(out).toContain(`<html lang="${locale}">`)
      expect(out).toContain(
        `<link rel="canonical" href="https://appelent.nl${prefix}/apps/gather/whats-new">`,
      )
      expect(out).toContain(
        'hreflang="en" href="https://appelent.nl/en/apps/gather/whats-new"',
      )
      expect(out).not.toContain('noindex')
      const newer = out.indexOf('id="release-1.1.0"')
      const older = out.indexOf('id="release-1.0.0"')
      expect(newer).toBeGreaterThan(0)
      expect(older).toBeGreaterThan(newer)
      expect(out).toContain(`>${t.notInStore}<`)
      // Gather is not in the App Store yet: its store build is TestFlight.
      expect(out).toContain(
        `>${t.stages.testflight.replace('{date}', formatDate('2026-11-25', locale))}<`,
      )
      expect(out).not.toContain(t.stages.store.replace(' {date}', ''))
      expect(out).toContain(
        `<time datetime="2026-12-11">${formatDate('2026-12-11', locale)}</time>`,
      )
      expect(out).not.toMatch(/W\d\d|[Ww]eek/)
      expect(out).toContain(
        locale === 'en'
          ? 'Energy &lt;prices&gt;'
          : 'Energy &lt;prices&gt; (nl)',
      )
      expect(out).toContain(
        'src="/assets/energy.abc.webp" width="600" height="1300"',
      )
      expect(out).toContain('href="https://gather.appelent.nl"')
    },
  )

  it('says so when an app has no releases yet', () => {
    const out = whatsNewPage(context('nl', assets), 'helm', [], {
      icon: null,
      shots: {},
    })
    expect(out).toContain('Nog niets te melden over Helm.')
  })

  it('formats dates in the page language', () => {
    expect(formatDate('2026-12-11', 'nl')).toBe('11 december 2026')
    expect(formatDate('2026-12-11', 'en')).toBe('11 December 2026')
  })
})

describe('the feed', () => {
  it('carries the releases with absolute links and screenshot URLs', () => {
    const out = feed('gather', releasesOf(releaseWeeks), (f) => `/assets/${f}`)
    expect(out.schemaVersion).toBe(1)
    expect(out.page.en).toBe('https://appelent.nl/en/apps/gather/whats-new')
    expect(out.releases.map((r) => r.version)).toEqual(['1.1.0', '1.0.0'])
    const [next] = out.releases
    expect(next?.page.nl).toBe(
      'https://appelent.nl/apps/gather/whats-new#release-1.1.0',
    )
    expect(next?.updates[0]?.new[0]?.screenshots[0]?.url).toBe(
      'https://appelent.nl/assets/2026-w50-energy.webp',
    )
    expect(next?.updates[0]?.fixed).toEqual([text('Links are easier to read')])
    expect(out.releases.map((r) => r.stage)).toEqual(['web', 'testflight'])
  })

  it('carries each change’s id, and leaves it out when there is none', () => {
    const withIds: WeekDigest = {
      ...week('2026-W50', ['Energy']),
      new: [
        {
          id: '2026-W50#1',
          title: text('Energy'),
          body: text('b'),
          screenshots: [],
        },
      ],
      fixed: [{ id: '2026-W50#2', ...text('Faster') }, text('Plain')],
    }
    const [release] = feed('gather', releasesOf([withIds]), (f) => f).releases
    expect(release?.updates[0]?.new[0]?.id).toBe('2026-W50#1')
    expect(release?.updates[0]?.fixed).toEqual([
      { id: '2026-W50#2', ...text('Faster') },
      text('Plain'),
    ])
  })

  it('has a release for every committed app with digests, Helm included', () => {
    const all = loadReleases(whatsNewDir)
    expect(Object.keys(all).sort()).toEqual([...newsAppIds].sort())
    for (const app of appIds) expect(all[app].length).toBeGreaterThan(0)
  })
})
