import { emptyStandings } from './championship.js'
import {
  MIN_RACEWORTHY,
  NEW_COMPONENT_COST,
  IMPROVE_FAIL_CHANCE,
} from './rules.js'

// Each car carries its own Power (engine), Car (chassis) and Crew,
// just like the original's per-car set-up screen
export function initSeason(game) {
  const { teams } = game.data
  const humanTeams = new Set(game.players.map((p) => p.teamId))
  game.round = 0
  game.standings = emptyStandings()
  game.cars = Object.fromEntries(
    teams.map((t) => {
      // Managers start with barely race-worthy cars: just the red line filled.
      // The computer teams keep their default values.
      const human = humanTeams.has(t.id)
      return [
        t.id,
        game.seats[t.id].map((driverId) => ({
          driverId,
          power: human ? MIN_RACEWORTHY : t.power,
          car: human ? MIN_RACEWORTHY : t.car,
          crew: human ? MIN_RACEWORTHY : t.crew,
        })),
      ]
    }),
  )
}

export function driverById(game, id) {
  return game.data.drivers.find((d) => d.id === id)
}

export function teamById(game, id) {
  return game.data.teams.find((t) => t.id === id)
}

export function driverRating(game, car) {
  return car.driverId ? driverById(game, car.driverId).rating : 0
}

export function efficiency(game, car) {
  return Math.round(
    (driverRating(game, car) + car.power + car.car + car.crew) / 4,
  )
}

export function raceWorthy(car) {
  return (
    Boolean(car.driverId) &&
    car.power >= MIN_RACEWORTHY &&
    car.car >= MIN_RACEWORTHY
  )
}

// B - buy a brand new component. £200,000 buys a 100% one; less buys a
// proportionally worse one (which can be worse than what you've got!).
// Anything over £200,000 is wasted, just as in the original.
export function buyNew(car, stat, spend) {
  car[stat] = Math.min(100, Math.floor((spend / NEW_COMPONENT_COST) * 100))
  return car[stat]
}

// I - try to improve the current component. Money closes part of the gap
// to 100%, with some luck involved, and sometimes it simply doesn't work.
export function improve(car, stat, spend) {
  if (Math.random() < IMPROVE_FAIL_CHANCE) return 0
  const share = Math.min(1, spend / NEW_COMPONENT_COST)
  const luck = 0.5 + Math.random() * 0.6
  const gain = Math.round((100 - car[stat]) * share * luck)
  car[stat] = Math.min(100, car[stat] + gain)
  return gain
}

export function freeDrivers(game) {
  const used = new Set(
    Object.values(game.cars)
      .flat()
      .map((c) => c.driverId)
      .filter(Boolean),
  )
  return game.data.drivers.filter((d) => !used.has(d.id) && !(d.injured > 0))
}

// Pace comes mostly from what's been spent on the engine and chassis;
// the driver rating is his form, which counts for less
export function pace(game, car) {
  return driverRating(game, car) * 0.2 + car.power * 0.4 + car.car * 0.4
}

// The computer works out the grid, as in the original. Cars that
// aren't race-worthy don't start.
export function qualify(game) {
  const entries = []
  const dns = []
  for (const [teamId, cars] of Object.entries(game.cars)) {
    cars.forEach((car, index) => {
      const entry = { teamId, index, car }
      if (!raceWorthy(car)) dns.push(entry)
      else entries.push({ ...entry, time: pace(game, car) + Math.random() * 6 })
    })
  }
  entries.sort((a, b) => b.time - a.time)
  return { grid: entries, dns }
}
