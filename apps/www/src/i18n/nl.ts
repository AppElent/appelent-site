import type { Messages } from './en.ts'

// De Nederlandse catalogus. Zelfde sleutels als en.ts (de parity-test bewaakt
// dat).

export const nl = {
  meta: {
    siteName: 'AppElent',
    homeTitle: 'AppElent · Apps voor thuis, sport en spel',
    homeDescription:
      'AppElent maakt apps voor thuis, sport en spel: Gather, Foundry, Fairway en Arcade Club.',
    privacyTitle: 'Privacybeleid · AppElent',
    privacyDescription:
      'Eén privacybeleid voor Gather, Foundry, Fairway, Arcade Club en appelent.nl.',
    supportTitle: 'Support · AppElent',
    supportDescription:
      'Hulp bij Gather, Foundry, Fairway en Arcade Club: mail ons of lees de antwoorden op veelgestelde vragen.',
    notFoundTitle: 'Pagina niet gevonden · AppElent',
    ogLocale: 'nl_NL',
  },
  shell: {
    skip: 'Naar de inhoud',
    homeLabel: 'AppElent, homepage',
    navLabel: 'Hoofdmenu',
    navApps: 'Apps',
    navPrivacy: 'Privacy',
    navSupport: 'Support',
    langLabel: 'Taal',
    languages: { nl: 'NL', en: 'EN' },
    languageNames: { nl: 'Nederlands', en: 'English' },
    footTag: 'Apps voor thuis, sport en spel.',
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
      title: 'Apps voor thuis, sport en spel.',
      body: 'Vier apps voor het huishouden, de sportschool, de golfbaan en spelavonden. Op het web en op de iPhone, met één account.',
      cta: 'Bekijk de apps',
      contact: 'Neem contact op',
    },
    apps: {
      title: 'De apps',
      body: 'Vier apps, elk voor één deel van het leven. Je logt overal in met hetzelfde account.',
      storeAlt: 'Download {app} in de App Store',
      soonSmall: 'App Store',
      soon: 'Binnenkort',
      openWeb: 'Open web-app',
      shotsLabel: 'Screenshots van {app}',
      shotClose: 'Sluiten',
      stages: {
        'in-development': 'In ontwikkeling',
        testflight: 'TestFlight-beta',
        'app-store': 'App Store',
      },
      version: 'Versie {version}',
      lastUpdated: 'Laatst bijgewerkt',
      newsTitle: 'Wat is er nieuw',
      newsAll: 'Alles wat nieuw is',
    },
    account: {
      title: 'Eén account voor alle apps',
      body: 'Bekijk welke apps je gebruikt, download je gegevens of verwijder je account, op één plek.',
      cta: 'Naar je account',
    },
    stack: {
      title: 'Waarmee we bouwen',
      body: 'Web en iPhone uit één codebase per app, gebouwd met AI-agents.',
    },
    contact: {
      title: 'Contact',
      body: 'Een vraag of een idee? Mail ons of kijk op GitHub.',
      mail: 'Mail ons',
      github: 'GitHub',
    },
  },
  apps: {
    gather: {
      kind: 'Huishouden',
      body: 'Het huishouden samen: recepten, weekmenu, boodschappen en taken, gedeeld met je huisgenoten.',
      features: {
        recipes: 'Recepten bewaren of importeren via een webadres',
        meals:
          'Een weekmenu plannen en de ingrediënten in één keer op de boodschappenlijst zetten',
        groceries: 'Boodschappenlijsten per winkel, die je samen afvinkt',
        home: 'Taken, notities en een gedeelde agenda voor het hele huis',
      },
      shots: {
        meals: {
          caption: 'Weekmenu',
          alt: 'Het weekmenu in Gather voor 23 tot en met 29 november, met shakshuka op maandag, penne carbonara op dinsdag en een knop om de rest van de week te plannen.',
        },
        recipes: {
          caption: 'Recepten',
          alt: 'De receptenlijst van een voorbeeldhuishouden in Gather, met sterren en labels zoals vegetarisch, snel en doordeweeks.',
        },
        recipe: {
          caption: 'Recept met voedingswaarde',
          alt: 'Een recept voor shakshuka in Gather met beoordeling, labels, voedingswaarde per portie en het begin van de ingrediëntenlijst.',
        },
        groceries: {
          caption: 'Gedeelde boodschappenlijst',
          alt: 'De gedeelde boodschappenlijst in Gather met vier open items, olijfolie, feta, havermout en luiers, en twee afgevinkt.',
        },
        tasks: {
          caption: 'Taken in huis',
          alt: 'Een takenlijst in Gather met de naam House en drie open taken: radiatoren ontluchten, onderhoud van de ketel inplannen en de batterij van de rookmelder vervangen.',
        },
      },
      stores:
        'Groepen en hun leden, recepten (ook die je via een webadres importeert), weekmenu’s, boodschappen- en voorraadlijsten, taken, notities, agenda’s en afspraken, een babylogboek, huishoudfinanciën, proefnotities en foto’s.',
      notes: {
        group:
          'Wat je aan een groep toevoegt, is zichtbaar voor alle leden van die groep. Een recept dat je met een tweede groep deelt, is ook zichtbaar voor de leden van die groep. Leden zien elkaars naam, niet elkaars e-mailadres. Foto’s openen via een lange, onraadbare link waarvoor je niet hoeft in te loggen en die niet verloopt, dus iedereen aan wie je de link doorgeeft, kan de foto openen.',
        members:
          'Elke groep heeft een uitnodigingscode die elk lid kan zien; wie de code heeft, kan lid worden, dus deel hem alleen met mensen die je erbij wilt. Wie een groep aanmaakt, is er beheerder van. Beheerders kunnen de groep hernoemen en aanpassen, de rol van leden wijzigen en de groep verwijderen.',
        health:
          'Het babylogboek bevat gezondheidsgegevens over een kind. We verwerken die op basis van uitdrukkelijke toestemming, die je geeft door ze in te voeren; alleen een ouder of voogd hoort ze in te voeren. Verwijder ze om je toestemming in te trekken.',
        finances:
          'Elk bedrag in de huishoudfinanciën heeft een lid zelf ingevuld. Gather koppelt nooit met een bank, broker of andere financiële rekening.',
        integrations:
          'Koppelt een lid Notion of Todoist, dan bewaren we een toegangstoken voor die dienst, zodat Gather de gekoppelde lijst kan lezen en bijwerken. Is een gekoppeld Todoist-project gedeeld, dan leest Gather ook de namen en e-mailadressen van de mensen erin, om te herkennen wie van hen lid is; die e-mailadressen worden niet bewaard of getoond. Importeer je een recept, dan haalt onze server de pagina op; de website ziet onze server, niet jou.',
        devices:
          'Log je op een Apple TV in bij Gather, dan bewaren we de naam van de tv, wanneer hij inlogde en wanneer hij voor het laatst werd gebruikt, zodat je hem vanaf je telefoon kunt uitloggen. Een gekoppelde Apple Watch toont één groep; daarvoor bewaren we welke groep en boodschappenlijst hij toont en wanneer hij voor het laatst werd gebruikt. Elke tv en watch krijgt een eigen sleutel, waarvan we alleen een vingerafdruk bewaren. Een tv of watch uitloggen, of je account verwijderen, beëindigt die sleutel; de sleutel van een watch eindigt ook als je op de telefoon uitlogt of de groep verlaat.',
      },
    },
    foundry: {
      kind: 'Training',
      body: 'Krachttraining en voeding bijhouden: sessies, schema’s, 1RM, hardlopen en fietsen.',
      features: {
        strength: 'Krachttraining per set loggen, met schema’s en je 1RM',
        endurance: 'WOD’s, hardloop- en fietsritten in hetzelfde overzicht',
        nutrition:
          'Een voedingsdagboek met doelen en je eigen producten en recepten',
        progress: 'Je voortgang per oefening en een overzicht van je week',
      },
      shots: {
        home: {
          caption: 'Je week in één blik',
          alt: 'Het startscherm van Foundry met de activiteiten en tijd van deze week, een knop om een activiteit te starten en recente fietsritten, hardloopsessies en krachttrainingen.',
        },
        session: {
          caption: 'Samenvatting van een training',
          alt: 'De samenvatting van een krachttraining in Foundry: duur, sets en volume, en per oefening de sets en de beste set.',
        },
        progress: {
          caption: 'Voortgang per oefening',
          alt: 'Het voortgangsscherm in Foundry voor de barbell bench press, met een grafiek van je 1RM en het volume per week.',
        },
        nutrition: {
          caption: 'Eetdagboek',
          alt: 'Het eetdagboek van vandaag in Foundry, met de calorieën die nog over zijn, eiwit, koolhydraten en vet, en het ontbijt per item.',
        },
        week: {
          caption: 'Voeding per week',
          alt: 'Het weekoverzicht van voeding in Foundry, met energie per dag, gemiddelde macro’s en een regel per dag.',
        },
      },
      stores:
        'Trainingen en sets, schema’s, WOD’s, 1RM en persoonlijke records, hardloop- en fietsritten, voedingsdagboek, voedingsdoelen, lichaamsmetingen en foto’s.',
      notes: {
        health:
          'Voedings- en lichaamsgegevens kunnen gezondheidsgegevens zijn. We verwerken ze op basis van uitdrukkelijke toestemming, die je geeft door ze vast te leggen; verwijder ze om je toestemming in te trekken.',
        appleHealth:
          'Op de iPhone kun je hardloop- en fietsritten en je gewicht importeren uit Apple Gezondheid. Foundry vraagt leestoegang tot trainingen, hartslag en lichaamsgewicht, laat zien wat het vond en bewaart alleen wat jij bevestigt: elke run of rit met tijd, duur, afstand, hoogtemeters en hartslag, en één gewicht per dag. Geïmporteerde items horen bij je account, net als wat je zelf vastlegt. Foundry schrijft nooit naar Apple Gezondheid en gebruikt gezondheidsgegevens niet voor advertenties en deelt ze met niemand. Je wijzigt de toegang in de app Instellingen, onder Gezondheid.',
        shared:
          'Bij een gedeelde training zijn je weergavenaam en resultaten zichtbaar voor de organisator en de andere deelnemers. Gasten geven een naam op bij hun resultaat.',
      },
    },
    fairway: {
      kind: 'Golf',
      body: 'Je golfronde op de baan: scores per hole, statistieken en je eigen banen.',
      features: {
        score: 'Per hole je score, putts, fairways en greens bijhouden',
        distances: 'Afstanden tot de green via de gps van je telefoon',
        stats: 'Statistieken en clubafstanden over al je rondes',
        courses: 'Banen opzoeken en correcties insturen',
      },
      shots: {
        stats: {
          caption: 'Statistieken',
          alt: 'De statistieken in Fairway: een indicatieve handicap van 1,7 en gemiddelden over recente rondes voor score, putts, fairways en greens.',
        },
        scorecard: {
          caption: 'Scorekaart tijdens de ronde',
          alt: 'De scorekaart in Fairway tijdens een ronde, met par en score van de gespeelde holes.',
        },
        round: {
          caption: 'Samenvatting van een ronde',
          alt: 'De samenvatting van een gespeelde ronde in Fairway: score 76, punten, putts, fairways en greens, en hoe elke hole ging.',
        },
      },
      stores:
        'Rondes met scores per hole, putts, fairways en greens, je handicap, thuisbaan en clubs, banen die je bewerkt, gastspelers die je toevoegt, correcties op banen die je instuurt en banen die je voorstelt.',
      notes: {
        guests:
          'Voor een gastspeler die je aan een ronde toevoegt, bewaren we de naam en handicap die je invult. Deel je een ronde, dan maakt je telefoon een afbeelding; die gaat alleen naar wie jij hem stuurt.',
        location:
          'Markeer je een slag, dan bewaren we de gps-positie bij die ronde om je clubafstanden te berekenen. Andere afstanden berekent je telefoon zelf; je locatie wordt niet bewaard of naar ons gestuurd. Met gps op het vergrendelscherm ontvangt Fairway je locatie op de achtergrond alleen zolang er een ronde open staat op het Speel-scherm.',
        suggestions:
          'Stel je een baan voor die ontbreekt, dan bewaren we de naam, de plek die je op de kaart aanwijst en, als je die toevoegt, een foto van de scorekaart. De foto is privé: alleen jij en wij zien hem, en hij zit in je download van je gegevens.',
      },
    },
    arcade: {
      kind: 'Spellen',
      body: 'Spellen met vrienden, aan tafel of op afstand: quiz, kaart- en dobbelspellen en schaak.',
      features: {
        quiz: 'Quiz- en woordspellen voor de hele groep',
        cards: 'Kaartspellen zoals toepen en pesten',
        dice: 'Dobbelspellen zoals mexen en blufpoker',
        join: 'Meedoen met een QR-code; gasten hebben geen account nodig',
      },
      shots: {
        play: {
          caption: 'Kies een spel',
          alt: 'De spellenlijst van Arcade Club: Sudoku, Backgammon, Muziektijdlijn, Tegen de Klok, Kaartclub en Dobbelclub.',
        },
        cards: {
          caption: 'Kaartclub',
          alt: 'De Kaartclub in Arcade Club met de kaartspellen Pesten, Mau-Mau, Jokeren en Eenentwintigen.',
        },
        pesten: {
          caption: 'Pesten tegen de computer',
          alt: 'Een potje Pesten in Arcade Club tegen drie computerspelers, met de trekstapel, de aflegstapel en je eigen kaarten.',
        },
        sudoku: {
          caption: 'Sudoku',
          alt: 'Een Killer Sudoku in Arcade Club met het cijferpaneel, notities en een hintknop.',
        },
        backgammon: {
          caption: 'Backgammon',
          alt: 'Een backgammonbord in Arcade Club, met wit aan zet en de spelopties eronder.',
        },
      },
      stores:
        'Je spelersnaam, de kamers en spellen die je host of waar je aan meedoet, en je zetten en scores.',
      notes: {
        guests:
          'Gasten spelen zonder account, met een willekeurige code die op hun apparaat wordt gemaakt en de naam die ze invullen. Solospellen, opgeslagen puzzels en instellingen blijven op je apparaat.',
        history:
          'Afgelopen spellen blijven bestaan, zodat andere spelers hun geschiedenis houden; verwijder je je account, dan halen we je naam uit die spellen.',
        camera:
          'De iOS-app gebruikt de camera alleen om de QR-code van een uitnodiging te scannen. Beelden worden op je apparaat verwerkt en nooit opgeslagen of verstuurd.',
      },
    },
  },
  privacy: {
    title: 'Privacybeleid',
    lead: 'Eén privacybeleid voor alle apps: welke gegevens we bewaren, waarom, en hoe je ze inziet of verwijdert.',
    scope: 'Gather · Foundry · Fairway · Arcade Club · appelent.nl',
    updated: 'Bijgewerkt op 29 november 2026',
    tocLabel: 'Inhoud',
    sections: {
      who: {
        anchor: 'wie',
        title: 'Wie we zijn',
        body: {
          who: 'AppElent is de naam waaronder Eric Jansen apps maakt. AppElent is verantwoordelijk voor de persoonsgegevens die hier staan beschreven. Dit beleid geldt voor Gather, Foundry, Fairway, Arcade Club en deze website, appelent.nl.',
          contact: 'Vragen over dit beleid of je gegevens: mail {email}.',
        },
      },
      account: {
        anchor: 'account',
        title: 'Je account',
        body: {
          shared:
            'Alle apps delen één inlog. Daarvoor bewaren we je naam, je e-mailadres, een profielfoto als je die toevoegt, en de manier waarop je inlogt: een wachtwoord (versleuteld opgeslagen door onze inlogdienst) of Apple, Google of Microsoft, die dan je naam en e-mailadres met ons delen.',
          purpose:
            'We gebruiken je account om je in te loggen en te bewaren wat je in elke app opslaat. Dat is nodig om je de apps te kunnen leveren.',
        },
      },
      perApp: {
        anchor: 'per-app',
        title: 'Wat elke app bewaart',
        body: {
          intro:
            'Elke app bewaart alleen wat je er zelf in zet, om het je te tonen en tussen je apparaten gelijk te houden. Per app:',
        },
        outro: {
          site: 'Deze website bewaart geen accountgegevens. Hij zet één cookie, lang, die je taal een jaar onthoudt. Cloudflare, dat de site host, verwerkt je IP-adres om de site te leveren en te beschermen.',
          device:
            'Voorkeuren zoals taal en weergave, en caches, blijven op je apparaat.',
        },
      },
      services: {
        anchor: 'diensten',
        title: 'Diensten die we gebruiken',
        body: {
          intro:
            'Deze dienstverleners verwerken gegevens namens ons, alleen om de apps te laten werken:',
        },
        items: {
          clerk: 'Clerk: inloggen en accountbeheer (VS).',
          convex:
            'Convex: database en bestandsopslag, gehost in de EU (Ierland).',
          cloudflare: 'Cloudflare: hosting van de websites en web-apps.',
          sentry:
            'Sentry: crash- en foutrapporten (VS). Een rapport bevat technische gegevens zoals de fout, de pagina, het apparaat en de appversie, nooit je e-mailadres, je naam of wat je invoert. Een rapport van een telefoon-app bevat ook apparaatgegevens, zoals het model, de systeemversie en de taal, en een ID die Sentry voor die installatie van de app aanmaakt. Rapporten van een website, en van de telefoon-app van Foundry, kunnen de interne ID van je account bevatten, en Foundry en Fairway meten ook de laadtijd van een steekproef van pagina’s (Foundry ook in de telefoon-app). De telefoon-app van Foundry neemt een kleine steekproef van sessies op, met alle tekst en afbeeldingen afgeschermd.',
          expo: 'Expo: het bouwen van de telefoon-apps, het leveren van hun updates en, voor Gather, het doorgeven van pushmeldingen aan Apple. Een melding van Gather bevat de titel van de taak of afspraak, de naam van de Groep, het soort melding en, bij een taak die iemand je gaf, de naam van die persoon en de deadline. Hij staat op je vergrendelscherm, tenzij je dat in de instellingen van je telefoon uitzet.',
          apple:
            'Apple: de Apple Push Notification service bezorgt de pushmeldingen van Gather op je iPhone. Gather bewaart een pushtoken voor elke telefoon waarop je meldingen toestaat, met de taal van die telefoon, en verwijdert het als je uitlogt of je account verwijdert.',
          anthropic:
            'Anthropic: hulp met AI, alleen als je erom vraagt. Gather stuurt de tekst van een receptpagina die het niet kan lezen, of de ingrediënten van een recept om de voedingswaarde te schatten; Foundry stuurt je maaltijdtekst of foto’s om voedingsmiddelen te herkennen en bewaart die niet in je account. Er gaat nooit je naam of e-mailadres mee, en Anthropic gebruikt het niet om modellen te trainen. Om een daglimiet op deze verzoeken te bewaken, houdt Gather een telling per dag bij, die met je account verdwijnt.',
          reports:
            'Probleemmeldingen: meld je vanuit een app een probleem, dan ontvangen we je bericht en, als je die toevoegt, een schermafbeelding. Fairway ontvangt ook een naam en e-mailadres als je die invult, zodat we kunnen antwoorden. Meldingen komen bij ons binnen via Sentry, behalve die uit de web-app van Gather, die naar GitHub gaan.',
          github:
            'GitHub: probleemmeldingen uit de web-app van Gather worden issues in de openbare coderepository, dus het bericht en het paginaadres zijn daar openbaar te zien. Zet geen persoonlijke gegevens in een melding.',
          googleFonts:
            'Google Fonts: de web-app van Gather laadt zijn lettertypen bij Google, dat je IP-adres ontvangt als een pagina laadt.',
        },
        outro: {
          others:
            'Sommige functies benaderen een andere dienst, met een eigen privacybeleid: Apple Maps voor de holekaarten in Fairway, Open Food Facts als je in Foundry een voedingsmiddel scant of zoekt, Spotify als Muziektijdlijn in Arcade Club een nummer opzoekt, en Notion of Todoist als een lid in Gather die koppelt. De barcode of zoektekst die Foundry naar Open Food Facts stuurt, is niet aan je account gekoppeld. Baangegevens komen van OpenStreetMap; daar gaat niets over jou heen.',
          transfers:
            'Doorgifte buiten de Europese Economische Ruimte gebeurt met passende waarborgen, zoals het EU-VS-gegevensprivacykader of de standaardcontractbepalingen van de Europese Commissie.',
          noAds:
            'We verkopen je gegevens niet, tonen geen advertenties, gebruiken je gegevens niet voor marketing of profilering en volgen je niet in andere apps en websites.',
        },
      },
      rights: {
        anchor: 'rechten',
        title: 'Inzien en verwijderen',
        body: {
          delete:
            'In elke app kies je onder Account of je alleen de gegevens van die app verwijdert of je hele AppElent-account, waarmee je inlog en je gegevens in alle apps verdwijnen. Straks kan dat ook op account.appelent.nl. Verwijderen in een app gebeurt direct. Zonder de app mail je {email} vanaf het adres van je account, met als onderwerp ‘Verwijder mijn account’ en de naam van de app, of ‘alle apps’; we bevestigen het en handelen het binnen 30 dagen af.',
          groups:
            'In Gather verdwijnen groepen waarvan jij het enige lid bent, met alles erin. Wat je aan een gedeelde groep toevoegde, blijft bij die groep, omdat het van het huishouden is.',
          retention:
            'We bewaren je gegevens zolang je een account hebt. Fout- en probleemmeldingen worden binnen 90 dagen verwijderd; een melding op GitHub blijft staan tot hij wordt verwijderd, en op verzoek verwijderen we de jouwe.',
          rights:
            'Je hebt het recht je gegevens in te zien, te corrigeren, te verwijderen of te exporteren, de verwerking te beperken of er bezwaar tegen te maken, en je toestemming in te trekken. Je downloadt je gegevens zelf op account.appelent.nl, en ook in elke app, als JSON-bestand. In het bestand van Gather staan andere leden alleen met hun naam en zijn foto’s opgenomen als links. Voor elk ander verzoek mail je {email}; we reageren binnen een maand.',
          complaint:
            'Je kunt ook een klacht indienen bij de Autoriteit Persoonsgegevens of bij de toezichthouder in je eigen land.',
          security:
            'Gegevens gaan via versleutelde verbindingen, en alleen jij, of de leden van je groep, kunnen erbij nadat je bent ingelogd.',
          children:
            'De apps zijn niet bedoeld voor kinderen jonger dan 16 jaar.',
        },
      },
      contact: {
        anchor: 'contact',
        title: 'Contact',
        body: {
          email:
            'Vragen over je gegevens? Mail {email}. Als we dit beleid wijzigen, passen we de datum bovenaan aan.',
        },
      },
    },
  },
  support: {
    title: 'Support',
    lead: 'Loop je ergens tegenaan of heb je een idee? Laat het weten.',
    mailTitle: 'Mail ons',
    mailBody: 'Noem de app, je toestel en wat je deed. Een screenshot helpt.',
    statusBody: 'Werkt een app niet? Kijk of er een storing is op de',
    statusLink: 'statuspagina',
    faqTitle: 'Veelgestelde vragen',
    faq: {
      delete: {
        q: 'Hoe verwijder ik mijn account?',
        a: 'In elke app onder Account, Account verwijderen. Je kiest daar of je alleen de gegevens van die app wist of je hele AppElent-account.',
      },
      account: {
        q: 'Werkt één account in alle apps?',
        a: 'Ja. Je logt in met hetzelfde account in Gather, Foundry, Fairway en Arcade Club.',
      },
      android: {
        q: 'Zijn de apps er ook voor Android?',
        a: 'Nog niet. De apps zijn er voor iPhone en in de browser.',
      },
    },
    appFaqTitle: 'Vragen over {app}',
    appFaq: {
      foundry: {
        oneRm: {
          q: 'Hoe schat Foundry mijn 1RM?',
          a: 'Uit je gelogde sets, met de formule van Epley: gewicht × (1 + herhalingen ÷ 30). Een single telt zoals hij is, en opwarmsets tellen niet mee.',
        },
        oneRmPlanning: {
          q: 'Welke 1RM gebruikt Foundry om sets als percentage te plannen?',
          a: 'Een gelogde single of een geteste 1RM die je zelf invult, de nieuwste van de twee. De schatting uit je andere sets wordt niet gebruikt om te plannen.',
        },
        food: {
          q: 'Waar komt de voedingsdata vandaan?',
          a: 'Uit de NEVO-tabel, Open Food Facts en producten die je zelf toevoegt. AI-hulp stelt invoer voor die je controleert voordat je opslaat.',
        },
      },
    },
  },
  whatsNew: {
    title: 'Wat is er nieuw in {app}',
    metaTitle: 'Wat is er nieuw in {app} · AppElent',
    description:
      'Elke versie van {app}, de nieuwste eerst: wat er nieuw is en wat er is opgelost.',
    lead: 'Elke versie, de nieuwste eerst. Alleen wat je als gebruiker merkt.',
    openWeb: 'Open {app}',
    version: 'Versie {version}',
    webRelease: 'Webupdate van {date}',
    stages: {
      web: 'Op het web sinds {date}',
      app: 'In de app sinds {date}',
      testflight: 'In de TestFlight-beta sinds {date}',
      store: 'In de App Store sinds {date}',
      coming: 'Komt binnenkort',
    },
    notInStore: 'Nog niet in de App Store',
    newLabel: 'Nieuw',
    fixedLabel: 'Opgelost en verbeterd',
    empty: 'Nog niets te melden over {app}.',
  },
  notFound: {
    eyebrow: '404',
    title: 'Deze pagina bestaat niet.',
    body: 'De link is oud of er zit een typfout in. Op de homepage vind je alle apps.',
    cta: 'Naar de homepage',
  },
} satisfies Messages
