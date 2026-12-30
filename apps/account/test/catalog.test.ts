// The count keys each app's `convex/accountPortal.ts` sends (APP-482:
// workouts#306, gather#446, golf-app#111, games#131), and how the portal
// reads them.
import { describe, expect, it } from 'vitest'
import {
  type AppId,
  apps,
  countKeyForTable,
  countLabel,
  shownCounts,
} from '../src/portal/apps.ts'
import { countsLine } from '../src/screens/Overview.tsx'

const shipped: Record<AppId, string[]> = {
  gather: [
    'groups',
    'recipes',
    'meals',
    'plannedMeals',
    'taskLists',
    'tasks',
    'notes',
    'calendarEvents',
    'babyEvents',
    'tastings',
    'loyaltyCards',
    'houseRecords',
    'financeRecords',
    'energyRecords',
  ],
  foundry: [
    'workoutSessions',
    'routines',
    'trainingRotations',
    'sets',
    'oneRepMaxes',
    'bodyMetrics',
    'wodResults',
    'wods',
    'exercises',
    'activities',
    'enduranceActivityDetails',
    'enduranceGoals',
    'nutritionDiaryEntries',
    'nutritionDayExclusions',
    'nutritionGoals',
    'nutritionGoalVersions',
    'nutritionGoalPreferences',
    'nutritionLibraryRecords',
    'nutritionCaptureDrafts',
    'personalMeasures',
    'supplementaryServings',
  ],
  fairway: [
    'rounds',
    'shots',
    'clubs',
    'courseCopies',
    'courseSuggestions',
    'settings',
    'holeNotes',
    'clubDistanceChanges',
    'suggestionPhotos',
    'competitions',
  ],
  arcade: [
    'gameSeats',
    'drafts',
    'quizSets',
    'dailySudokus',
    'sudokuInputSettings',
    'profile',
    'friends',
    'blocks',
    'invites',
    'friendCodeTries',
    'inviteSends',
    'pushDevices',
    'notificationSettings',
    'notificationSends',
  ],
  archstudio: [
    'dependencies',
    'items',
    'fields',
    'lanes',
    'milestones',
    'roadmapVersions',
    'diagramVersions',
    'diagrams',
    'roadmaps',
    'aiUsage',
  ],
  satisfactory: [
    'games',
    'gameMembers',
    'gameInvites',
    'factories',
    'transports',
  ],
}

describe('count-key catalog', () => {
  it.each(Object.entries(shipped))(
    'labels every key %s ships, in NL and EN',
    (app, keys) => {
      expect(Object.keys(apps[app as AppId].labels)).toEqual(keys)
      for (const key of keys) {
        const label = apps[app as AppId].labels[key]
        expect(label?.nl, key).toMatch(/\S/)
        expect(label?.en, key).toMatch(/\S/)
      }
    },
  )

  it('labels Arcade Club’s Daily Sudokus in Dutch and English', () => {
    expect(countLabel('arcade', 'dailySudokus', 'nl')).toBe(
      'Dagelijkse sudoku’s',
    )
    expect(countLabel('arcade', 'dailySudokus', 'en')).toBe('Daily Sudokus')
  })

  it('labels Arcade Club’s profile in Dutch and English', () => {
    expect(countLabel('arcade', 'profile', 'nl')).toBe('Profiel')
    expect(countLabel('arcade', 'profile', 'en')).toBe('Profile')
  })

  it('labels Arcade Club’s friends data in Dutch and English', () => {
    const labels = {
      friends: ['Vrienden', 'Friends'],
      blocks: ['Geblokkeerde spelers', 'Blocked players'],
      invites: ['Uitnodigingen voor kamers', 'Room invites'],
      friendCodeTries: ['Pogingen met vriendcodes', 'Friend code attempts'],
      inviteSends: ['Verstuurde uitnodigingen', 'Invites sent'],
    }
    for (const [key, [nl, en]] of Object.entries(labels)) {
      expect(countLabel('arcade', key, 'nl')).toBe(nl)
      expect(countLabel('arcade', key, 'en')).toBe(en)
    }
  })

  it('labels Arcade Club’s Sudoku input and push data in Dutch and English', () => {
    const labels = {
      sudokuInputSettings: [
        'Sudoku-invoerinstellingen',
        'Sudoku input settings',
      ],
      pushDevices: ['Apparaten voor meldingen', 'Push devices'],
      notificationSettings: ['Meldingsinstellingen', 'Notification settings'],
      notificationSends: ['Verstuurde meldingen', 'Notifications sent'],
    }
    for (const [key, [nl, en]] of Object.entries(labels)) {
      expect(countLabel('arcade', key, 'nl')).toBe(nl)
      expect(countLabel('arcade', key, 'en')).toBe(en)
    }
  })

  it('labels Fairway’s hole notes in Dutch and English', () => {
    expect(countLabel('fairway', 'holeNotes', 'nl')).toBe('Holenotities')
    expect(countLabel('fairway', 'holeNotes', 'en')).toBe('Hole notes')
  })

  it('reads an unknown key as words', () => {
    expect(countLabel('arcade', 'sessionAnswers', 'nl')).toBe('Session answers')
    expect(countLabel('foundry', 'x', 'en')).toBe('X')
  })

  it('maps export tables onto their count keys', () => {
    expect(countKeyForTable('gather', 'groups/thuis/mealEntries')).toBe('meals')
    expect(countKeyForTable('gather', 'groups/thuis/recipes')).toBe('recipes')
    expect(countKeyForTable('gather', 'groups/thuis/loanParts')).toBe(
      'houseRecords',
    )
    expect(countKeyForTable('gather', 'groups/thuis/holdings')).toBe(
      'financeRecords',
    )
    expect(countKeyForTable('gather', 'groups/thuis/energyReadings')).toBe(
      'energyRecords',
    )
    expect(countKeyForTable('fairway', 'courses')).toBe('courseCopies')
    expect(countKeyForTable('fairway', 'userSettings')).toBe('settings')
    expect(countKeyForTable('arcade', 'sessionParticipants')).toBe('gameSeats')
    expect(countKeyForTable('arcade', 'sudokuDailyResults')).toBe(
      'dailySudokus',
    )
    expect(countKeyForTable('arcade', 'playerProfiles')).toBe('profile')
    expect(countKeyForTable('arcade', 'friendLinks')).toBe('friends')
    expect(countKeyForTable('arcade', 'roomInvites')).toBe('invites')
    expect(countKeyForTable('arcade', 'pushTokens')).toBe('pushDevices')
    expect(countKeyForTable('arcade', 'pushSettings')).toBe(
      'notificationSettings',
    )
    expect(countKeyForTable('arcade', 'pushSends')).toBe('notificationSends')
    expect(countKeyForTable('arcade', 'sudokuInputSettings')).toBe(
      'sudokuInputSettings',
    )
    expect(countKeyForTable('fairway', 'holeNotes')).toBe('holeNotes')
    expect(countKeyForTable('foundry', 'workoutSessions')).toBe(
      'workoutSessions',
    )
  })

  it('leaves empty kinds out, but keeps a capped one', () => {
    expect(
      shownCounts([
        { key: 'a', count: 0, more: false },
        { key: 'b', count: 1000, more: true },
        { key: 'c', count: 2, more: false },
      ]).map((c) => c.key),
    ).toEqual(['b', 'c'])
    expect(
      countsLine(
        'foundry',
        [
          { key: 'workoutSessions', count: 0, more: false },
          { key: 'routines', count: 0, more: false },
          { key: 'nutritionDiaryEntries', count: 290, more: false },
          { key: 'bodyMetrics', count: 4, more: false },
        ],
        3,
        'nl',
      ),
    ).toBe('290 voedingsregels · 4 lichaamsmetingen')
  })

  it('leaves a kind the app did not count out of the line', () => {
    expect(
      countsLine(
        'foundry',
        [
          { key: 'routines', count: 0, more: true },
          { key: 'bodyMetrics', count: 4, more: false },
        ],
        3,
        'nl',
      ),
    ).toBe('4 lichaamsmetingen')
  })
})
