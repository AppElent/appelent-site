import type { AppId } from '../content/apps.ts'
import type { Locale } from './core.ts'

// The English catalog. Every user-visible string on the site lives here or in
// nl.ts (i18n standard): no copy in templates, no locale ternaries. Section
// bodies are keyed records so the parity test compares every paragraph.

/** One block of the privacy policy, rendered as paragraphs, then a list, then paragraphs. */
export interface PolicySection {
  anchor: string
  title: string
  body: Record<string, string>
  items?: Record<string, string>
  outro?: Record<string, string>
}

export interface FaqItem {
  q: string
  a: string
}

export interface ShotCopy {
  /** Shown under the enlarged screenshot. */
  caption: string
  /** What the screenshot shows, for screen readers. */
  alt: string
}

export interface AppCopy {
  kind: string
  body: string
  /** Home page: what you can do with the app, one short line each. */
  features: Record<string, string>
  /** Home page: the screenshots in content/shots.ts, keyed by shot id. */
  shots: Record<string, ShotCopy>
  /** Privacy section 3: what the app keeps. */
  stores: string
  /** Privacy section 3: what is specific to this app. */
  notes: Record<string, string>
}

export const en = {
  meta: {
    siteName: 'AppElent',
    homeTitle: 'AppElent · Apps for home, sport and play',
    homeDescription:
      'AppElent makes apps for home, sport and play: Gather, Foundry, Fairway and Arcade Club.',
    privacyTitle: 'Privacy policy · AppElent',
    privacyDescription:
      'One privacy policy for Gather, Foundry, Fairway, Arcade Club and appelent.nl.',
    supportTitle: 'Support · AppElent',
    supportDescription:
      'Help with Gather, Foundry, Fairway and Arcade Club: email us or read the answers to common questions.',
    notFoundTitle: 'Page not found · AppElent',
    ogLocale: 'en_US',
  },
  shell: {
    skip: 'Skip to content',
    homeLabel: 'AppElent, home page',
    navLabel: 'Main menu',
    navApps: 'Apps',
    navPrivacy: 'Privacy',
    navSupport: 'Support',
    langLabel: 'Language',
    languages: { nl: 'NL', en: 'EN' } satisfies Record<Locale, string>,
    languageNames: {
      nl: 'Nederlands',
      en: 'English',
    } satisfies Record<Locale, string>,
    footTag: 'Apps for home, sport and play.',
    footApps: 'Apps',
    footAppElent: 'AppElent',
    footContact: 'Contact',
    footAccount: 'Account',
    footStatus: 'Status',
    copyright: '© 2026 AppElent',
  },
  home: {
    hero: {
      eyebrow: 'AppElent',
      title: 'Apps for home, sport and play.',
      body: 'Four apps for the household, the gym, the golf course and game nights. On the web and on iPhone, with one account.',
      cta: 'See the apps',
      contact: 'Get in touch',
    },
    apps: {
      title: 'The apps',
      body: 'Four apps, each for one part of life. You sign in to all of them with the same account.',
      storeAlt: 'Download {app} on the App Store',
      soonSmall: 'App Store',
      soon: 'Coming soon',
      openWeb: 'Open web app',
      shotsLabel: 'Screenshots of {app}',
      shotClose: 'Close',
      stages: {
        'in-development': 'In development',
        testflight: 'TestFlight beta',
        'app-store': 'App Store',
      },
      version: 'Version {version}',
      lastUpdated: 'Last updated',
      newsTitle: 'What’s new',
      newsAll: 'All that’s new',
    },
    account: {
      title: 'One account for every app',
      body: 'See which apps you use, download your data or delete your account, all in one place.',
      cta: 'Go to your account',
    },
    stack: {
      title: 'What we build with',
      body: 'Web and iPhone from one codebase per app, built with AI agents.',
    },
    contact: {
      title: 'Contact',
      body: 'A question or an idea? Email us or find us on GitHub.',
      mail: 'Email us',
      github: 'GitHub',
    },
  },
  apps: {
    gather: {
      kind: 'Household',
      body: 'Run the household together: recipes, meal plan, groceries and tasks, shared with the people you live with.',
      features: {
        recipes: 'Save recipes or import them from a web address',
        meals:
          'Plan the week’s meals and put every ingredient on the grocery list at once',
        groceries: 'Grocery lists per store that you check off together',
        home: 'Tasks, notes and a shared calendar for the whole household',
      },
      shots: {
        meals: {
          caption: 'Meal planner',
          alt: 'Gather’s meal planner for the week of 23 to 29 November, with shakshuka on Monday, penne carbonara on Tuesday and a button to plan the rest of the week.',
        },
        recipes: {
          caption: 'Recipes',
          alt: 'Gather’s recipe list for a sample household, with star ratings and tags such as vegetarian, quick and weeknight.',
        },
        recipe: {
          caption: 'Recipe with nutrition',
          alt: 'A shakshuka recipe in Gather with its rating, tags, nutrition per serving and the start of the ingredient list.',
        },
        groceries: {
          caption: 'Shared grocery list',
          alt: 'Gather’s shared grocery list with four open items, olive oil, feta, rolled oats and nappies, and two checked off.',
        },
        tasks: {
          caption: 'Household tasks',
          alt: 'A Gather task list called House with three open tasks: bleed the radiators, book the boiler service and replace the smoke alarm battery.',
        },
      },
      stores:
        'Groups and their Members, recipes (also ones you import from a web address), meal plans, grocery and pantry lists, tasks, notes, calendars and events, a baby log, household finances, tastings and photos.',
      notes: {
        group:
          'What you add to a Group is visible to every Member of that Group. A recipe you share into a second Group is visible to that Group’s Members too. Members see each other’s names, not email addresses. Photos open from a long, unguessable link that needs no sign-in and does not expire, so anyone you pass it on to can open the photo.',
        members:
          'Every Group has an invite code that any Member can see; anyone who has it can join, so share it only with people you want in. Whoever creates a Group is its admin. Admins can rename and edit the Group, change Members’ roles and delete the Group.',
        health:
          'The baby log holds health data about a child. We process it based on explicit consent, given by entering it; only a parent or guardian should enter it. Delete it to withdraw consent.',
        finances:
          'Every figure in the household finances is one a Member typed in. Gather never connects to a bank, broker or other financial account.',
        integrations:
          'If a Member connects Notion or Todoist, we store an access token for that service so Gather can read and update the connected list. If a connected Todoist project is shared, Gather also reads the names and email addresses of its people to recognise which of them are Members; those email addresses are not stored or shown. When you import a recipe, our server fetches the page; the website sees our server, not you.',
        devices:
          'When you sign in to Gather on an Apple TV, we keep the TV’s name, when it signed in and when it was last used, so you can sign it out from your phone. A paired Apple Watch shows one Group; for it we keep which Group and grocery list it shows and when it was last used. Each TV and watch gets its own key, of which we keep only a fingerprint. Signing a TV or watch out, or deleting your account, ends its key; a watch’s key also ends when you sign out on the phone or leave the Group.',
      },
    },
    foundry: {
      kind: 'Training',
      body: 'Track strength training and nutrition: sessions, routines, 1RM, runs and rides.',
      features: {
        strength:
          'Log strength training set by set, with routines and your 1RM',
        endurance: 'WODs, runs and rides in the same overview',
        nutrition: 'A food diary with goals and your own foods and recipes',
        progress: 'Your progress per exercise and an overview of your week',
      },
      shots: {
        home: {
          caption: 'Your week at a glance',
          alt: 'Foundry’s home screen with this week’s activities and time, a button to start an activity and recent rides, runs and strength sessions.',
        },
        session: {
          caption: 'Workout summary',
          alt: 'The summary of a Foundry strength session: duration, sets and volume, and each exercise with its sets and best set.',
        },
        progress: {
          caption: 'Progress per exercise',
          alt: 'Foundry’s progress screen for the barbell bench press, with a one-rep max chart and weekly volume bars.',
        },
        nutrition: {
          caption: 'Food diary',
          alt: 'Foundry’s food diary for today, with calories left, protein, carbs and fat, and breakfast logged item by item.',
        },
        week: {
          caption: 'Nutrition week',
          alt: 'Foundry’s week overview of nutrition, with energy per day, average macros and a row per day.',
        },
      },
      stores:
        'Workouts and sets, routines, WODs, 1RM and personal records, runs and rides, food diary, nutrition goals, body measurements and photos.',
      notes: {
        health:
          'Nutrition and body data can be health data. We process it based on explicit consent, given by logging it; delete it to withdraw consent.',
        appleHealth:
          'On iPhone you can import runs, rides and weight from Apple Health. Foundry asks for read access to workouts, heart rate and body weight, shows what it found, and saves only what you confirm: each run or ride with its time, duration, distance, climb and heart rate, and one weight per day. Imported items are part of your account like ones you log yourself. Foundry never writes to Apple Health and does not use Health data for advertising or share it with anyone. Change access in the Settings app, under Health.',
        shared:
          'In a shared workout, your display name and results are visible to the host and the other participants. Guests give a name with their result.',
      },
    },
    fairway: {
      kind: 'Golf',
      body: 'Your golf round on the course: scores per hole, statistics and your own courses.',
      features: {
        score: 'Track score, putts, fairways and greens on every hole',
        distances: 'Distances to the green from your phone’s GPS',
        stats: 'Statistics and club distances across all your rounds',
        courses: 'Look up courses and send in corrections',
      },
      shots: {
        stats: {
          caption: 'Statistics',
          alt: 'Fairway’s statistics: a would-be handicap of 1.7 and averages over recent rounds for score, putts, fairways and greens.',
        },
        scorecard: {
          caption: 'Live scorecard',
          alt: 'Fairway’s scorecard during a round, with par and score for the holes played so far.',
        },
        round: {
          caption: 'Round summary',
          alt: 'The summary of a finished Fairway round: score 76, points, putts, fairways and greens, and how each hole went.',
        },
      },
      stores:
        'Rounds with scores per hole, putts, fairways and greens, your handicap index, home course and clubs, courses you edit, guest players you add, course corrections you send and courses you suggest.',
      notes: {
        guests:
          'For a guest player you add to a round, we keep the name and handicap index you enter. Sharing a round makes an image on your phone; it goes only where you send it.',
        location:
          'When you mark a shot, its GPS position is saved with that round to work out your club distances. Other distances are calculated on your phone; your location is not stored or sent to us. With GPS while locked, Fairway receives your location in the background only while a round is open on the Play screen.',
        suggestions:
          'When you suggest a course that is missing, we keep its name, the spot you mark on the map and, if you add one, a photo of its scorecard. The photo is private: only you and we can see it, and it is in your data download.',
      },
    },
    arcade: {
      kind: 'Games',
      body: 'Games with friends, at the table or apart: quizzes, card and dice games, and chess.',
      features: {
        quiz: 'Quiz and word games for the whole group',
        cards: 'Card games such as Toepen and Pesten',
        dice: 'Dice games such as Mexen and Liar’s Dice',
        join: 'Join with a QR code; guests need no account',
      },
      shots: {
        play: {
          caption: 'Pick a game',
          alt: 'Arcade Club’s game list: Sudoku, Backgammon, Music Timeline, Beat the Clock, Card Club and Dice Club.',
        },
        cards: {
          caption: 'Card Club',
          alt: 'Arcade Club’s Card Club with the card games Pesten, Mau-Mau, Jokeren and Twenty-One.',
        },
        pesten: {
          caption: 'Pesten against the computer',
          alt: 'A game of Pesten in Arcade Club against three computer players, with the draw pile, the discard pile and your hand.',
        },
        sudoku: {
          caption: 'Sudoku',
          alt: 'A Killer Sudoku puzzle in Arcade Club with the number pad, notes and a hint button.',
        },
        backgammon: {
          caption: 'Backgammon',
          alt: 'A backgammon board in Arcade Club, with white to move and the game options below.',
        },
      },
      stores:
        'Your display name, the rooms and games you host or join, and your moves and scores.',
      notes: {
        guests:
          'Guests play without an account, with a random identifier created on their device and the name they enter. Solo games, saved puzzles and settings stay on your device.',
        history:
          'Finished games stay so other players keep their history; when you delete your account, your name is removed from them.',
        camera:
          'The iOS app uses the camera only to scan an invite QR code. Images are processed on your device and never stored or uploaded.',
      },
    },
  } satisfies Record<AppId, AppCopy>,
  privacy: {
    title: 'Privacy policy',
    lead: 'One privacy policy for every app: what data we keep, why, and how you view or delete it.',
    scope: 'Gather · Foundry · Fairway · Arcade Club · appelent.nl',
    updated: 'Updated 29 November 2026',
    tocLabel: 'Contents',
    sections: {
      who: {
        anchor: 'who',
        title: 'Who we are',
        body: {
          who: 'AppElent is the name under which Eric Jansen makes apps. AppElent is responsible for the personal data described here. This policy covers Gather, Foundry, Fairway, Arcade Club and this website, appelent.nl.',
          contact: 'Questions about this policy or your data: email {email}.',
        },
      },
      account: {
        anchor: 'account',
        title: 'Your account',
        body: {
          shared:
            'All apps share one sign-in. For that we keep your name, your email address, a profile photo if you add one, and how you sign in: a password (stored hashed by our sign-in provider) or Apple, Google or Microsoft, which then share your name and email address with us.',
          purpose:
            'We use your account to sign you in and to keep what you store in each app. That is necessary to provide the apps to you.',
        },
      },
      perApp: {
        anchor: 'per-app',
        title: 'What each app keeps',
        body: {
          intro:
            'Each app keeps only what you put in it, to show it to you and sync it across your devices. Per app:',
        },
        outro: {
          site: 'This website keeps no account data. It sets one cookie, lang, to remember your language for a year. Cloudflare, which hosts the site, processes your IP address to deliver and protect it.',
          device:
            'Preferences such as language and appearance, and caches, stay on your device.',
        },
      },
      services: {
        anchor: 'services',
        title: 'Services we use',
        body: {
          intro:
            'These providers process data on our behalf, only to run the apps:',
        },
        items: {
          clerk: 'Clerk: sign-in and account management (USA).',
          convex:
            'Convex: database and file storage, hosted in the EU (Ireland).',
          cloudflare: 'Cloudflare: hosting of the websites and web apps.',
          sentry:
            'Sentry: crash and error reports (USA). A report holds technical details such as the error, the page, the device and the app version, never your email address, your name or what you enter. A report from a phone app also holds device details, such as the model, system version and language, and an identifier Sentry creates for that installation of the app. Reports from a website, and from Foundry’s phone app, can carry your account’s internal ID, and Foundry and Fairway also measure the loading time of a sample of pages (Foundry also in its phone app). Foundry’s phone app records a small sample of sessions with all text and images masked.',
          expo: 'Expo: building the phone apps, delivering their updates, and, for Gather, passing push notifications on to Apple. A Gather notification contains the title of the task or event, the name of its Group, what kind of notification it is and, for a task someone gave you, that person’s name and the due date. It is shown on your lock screen unless you turn that off in your phone’s settings.',
          apple:
            'Apple: the Apple Push Notification service delivers Gather’s push notifications to your iPhone. Gather stores a push token for each phone where you allow notifications, with the phone’s language, and deletes it when you sign out or delete your account.',
          anthropic:
            'Anthropic: AI help, only when you ask for it. Gather sends the text of a recipe page it cannot read, or a recipe’s ingredients to estimate its nutrition; Foundry sends your meal text or photos to recognise foods, and keeps neither in your account. Nothing is sent with your name or email address, and Anthropic does not use it to train models. To enforce a daily limit on these requests, Gather keeps a count per day, which is deleted with your account.',
          reports:
            'Problem reports: when you report a problem from an app, we receive your message and, if you add one, a screenshot. Fairway also receives a name and email address if you fill them in so we can reply. Reports reach us through Sentry, except those from Gather’s web app, which go to GitHub.',
          github:
            'GitHub: problem reports from Gather’s web app become issues in its public code repository, so the message and the page address are publicly visible there. Do not put personal details in a report.',
          googleFonts:
            'Google Fonts: Gather’s web app loads its fonts from Google, which receives your IP address when a page loads.',
        },
        outro: {
          others:
            'Some features contact another service under its own privacy policy: Apple Maps for Fairway’s hole maps, Open Food Facts when you scan or search a food in Foundry, Spotify when Arcade Club’s Music Timeline opens a song search, and Notion or Todoist when a Gather Member connects them. The barcode or search text Foundry sends to Open Food Facts is not linked to your account. Course layouts come from OpenStreetMap; nothing about you is sent there.',
          transfers:
            'Transfers outside the European Economic Area rely on appropriate safeguards, such as the EU–US Data Privacy Framework or the European Commission’s Standard Contractual Clauses.',
          noAds:
            'We do not sell your data, show advertising, use your data for marketing or profiling, or track you across other apps and websites.',
        },
      },
      rights: {
        anchor: 'rights',
        title: 'View and delete',
        body: {
          delete:
            'In each app, under Account, you choose to delete only that app’s data or your whole AppElent account, which removes your sign-in and your data in every app. Soon you can also do this at account.appelent.nl. Deleting in an app takes effect right away. Without the app, email {email} from the address on your account, with the subject “Delete my account” and the app’s name, or “all apps”; we confirm and handle it within 30 days.',
          groups:
            'In Gather, Groups where you are the only Member are deleted with everything in them. What you added to a Group you share stays with that Group, because it belongs to the household.',
          retention:
            'We keep your data for as long as you have an account. Error and problem reports are deleted within 90 days; a report filed on GitHub stays until it is removed, and we remove yours on request.',
          rights:
            'You have the right to access, correct, delete or export your data, to restrict or object to its processing, and to withdraw consent. You can download your data yourself at account.appelent.nl, and also in each app, as a JSON file. In Gather’s file, other Members appear by name only and photos are included as links. For any other request, email {email}; we respond within one month.',
          complaint:
            'You can also complain to the Dutch Data Protection Authority (Autoriteit Persoonsgegevens) or the data protection authority in your country.',
          security:
            'Data travels over encrypted connections, and only you, or the Members of your Group, can reach it after signing in.',
          children: 'The apps are not intended for children under 16.',
        },
      },
      contact: {
        anchor: 'contact',
        title: 'Contact',
        body: {
          email:
            'Questions about your data? Email {email}. If we change this policy, we update the date at the top.',
        },
      },
    } satisfies Record<string, PolicySection>,
  },
  support: {
    title: 'Support',
    lead: 'Stuck on something, or have an idea? Let us know.',
    mailTitle: 'Email us',
    mailBody:
      'Mention the app, your device and what you did. A screenshot helps.',
    statusBody: 'Is an app not working? Check for an outage on the',
    statusLink: 'status page',
    faqTitle: 'Frequently asked questions',
    faq: {
      delete: {
        q: 'How do I delete my account?',
        a: 'In any app under Account, Delete account. There you choose to erase only that app’s data or your whole AppElent account.',
      },
      account: {
        q: 'Does one account work in every app?',
        a: 'Yes. You sign in with the same account in Gather, Foundry, Fairway and Arcade Club.',
      },
      android: {
        q: 'Are the apps on Android?',
        a: 'Not yet. The apps are on iPhone and in the browser.',
      },
    },
    appFaqTitle: 'Questions about {app}',
    appFaq: {
      foundry: {
        oneRm: {
          q: 'How does Foundry estimate my 1RM?',
          a: 'From your logged sets, with the Epley formula: weight × (1 + reps ÷ 30). A single counts as it is, and warm-up sets are left out.',
        },
        oneRmPlanning: {
          q: 'Which 1RM does Foundry use to plan sets as a percentage?',
          a: 'A logged single or a tested 1RM you enter, whichever is newer. The estimate from your other sets is not used for planning.',
        },
        food: {
          q: 'Where does the food data come from?',
          a: 'From the Dutch NEVO food table, Open Food Facts and foods you add yourself. AI help suggests entries you review before saving.',
        },
      },
    } satisfies Partial<Record<AppId, Record<string, FaqItem>>>,
  },
  whatsNew: {
    title: 'What’s new in {app}',
    metaTitle: 'What’s new in {app} · AppElent',
    description:
      'Every release of {app}, newest first: what is new and what was fixed.',
    lead: 'Every release, newest first. Only what you notice as a user.',
    openWeb: 'Open {app}',
    version: 'Version {version}',
    webRelease: 'Web update of {date}',
    stages: {
      web: 'On the web since {date}',
      app: 'In the app since {date}',
      testflight: 'In the TestFlight beta since {date}',
      store: 'In the App Store since {date}',
      coming: 'Coming soon',
    },
    notInStore: 'Not in the App Store yet',
    newLabel: 'New',
    fixedLabel: 'Fixed and improved',
    empty: 'Nothing to report about {app} yet.',
  },
  notFound: {
    eyebrow: '404',
    title: 'This page does not exist.',
    body: 'The link is old or has a typo. The home page lists every app.',
    cta: 'Go to the home page',
  },
}

export type Messages = typeof en
