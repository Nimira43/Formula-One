import { TEAMS } from './data/teams.js'
import { DRIVERS } from './data/drivers.js'
import { SPONSORS } from './data/sponsors.js'
import { CALENDAR } from './data/calendar.js'

// Edited teams/drivers/sponsors live here; the editor will write to it
const DATA_KEY = 'formula-one:data'

export function defaultData() {
  return structuredClone({
    teams: TEAMS,
    drivers: DRIVERS,
    sponsors: SPONSORS,
    calendar: CALENDAR,
  })
}

export function loadData() {
  try {
    const raw = localStorage.getItem(DATA_KEY)
    if (raw) return { ...defaultData(), ...JSON.parse(raw) }
  } catch {
    // storage unavailable or corrupt - fall back to defaults
  }
  return defaultData()
}

export function saveData(data) {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data))
  } catch {
    // ignore - the game still works, edits just won't persist
  }
}

export function resetData() {
  try {
    localStorage.removeItem(DATA_KEY)
  } catch {
    // ignore
  }
  return defaultData()
}

// The season in progress: one save slot, written automatically
const SAVE_KEY = 'formula-one:save'
const SAVE_FIELDS = [
  'numPlayers',
  'players',
  'seats',
  'cars',
  'standings',
  'round',
  'season',
  'data',
]

export function saveGame(game) {
  try {
    const save = { version: 1 }
    for (const f of SAVE_FIELDS) save[f] = game[f]
    localStorage.setItem(SAVE_KEY, JSON.stringify(save))
  } catch {
    // ignore - the season just won't survive a refresh
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY)
    if (!raw) return null
    const save = JSON.parse(raw)
    return save.version === 1 ? save : null
  } catch {
    return null
  }
}

// Season, round and race name for the title screen
export function saveSummary() {
  const save = loadGame()
  if (!save) return null
  const race = save.data.calendar[save.round]
  return {
    season: save.season,
    round: save.round + 1,
    title: race?.title ?? '',
  }
}
