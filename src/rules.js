export const SEASON = 2027
export const START_BALANCE = 400000
export const MIN_RACEWORTHY = 20 // Power and Car must each be at least this
export const NEW_COMPONENT_COST = 200000 // buys a 100% chassis, engine or crew
export const IMPROVE_FAIL_CHANCE = 0.15
export const RACE_DISTANCE_KM = 290
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]
export const PRIZE_MONEY = [
  150000, 110000, 90000, 75000, 60000, 50000, 40000, 30000, 20000, 15000,
]
export const PRIZE_FINISHER = 5000 // for finishing outside the top ten

export function lapsFor(race) {
  return race.laps ?? Math.ceil(RACE_DISTANCE_KM / race.km)
}

export function money(n) {
  return '£' + Math.round(n).toLocaleString('en-GB')
}
