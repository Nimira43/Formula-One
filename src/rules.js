export const SEASON = 2027
export const START_BALANCE = 400000
export const MIN_RACEWORTHY = 20 // Power and Car must each be at least this
export const RACE_DISTANCE_KM = 290
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]

export function lapsFor(race) {
  return race.laps ?? Math.ceil(RACE_DISTANCE_KM / race.km)
}

export function money(n) {
  return '£' + Math.round(n).toLocaleString('en-GB')
}
