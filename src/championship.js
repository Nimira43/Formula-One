import { POINTS, PRIZE_MONEY, PRIZE_FINISHER } from './rules.js'
import { freeDrivers } from './season.js'

const rand = (a, b) => a + Math.random() * (b - a)
const clamp = (v, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, Math.round(v)))

export function emptyStandings() {
  return { drivers: {}, teams: {} }
}

// Everything that happens between the chequered flag and the next set-up:
// points, money, driver form, injuries, and wear and tear
export function finishRace(game, race) {
  const result = race.classification()
  const st = game.standings
  const teamPoints = {}
  const teamPrize = {}

  // Everyone who took part appears in the tables, even on 0 points
  for (const e of race.entries) {
    st.drivers[e.driver.id] ??= 0
    st.teams[e.teamId] ??= 0
  }

  result.finishers.forEach((e, i) => {
    const pts = POINTS[i] ?? 0
    st.drivers[e.driver.id] = (st.drivers[e.driver.id] ?? 0) + pts
    st.teams[e.teamId] = (st.teams[e.teamId] ?? 0) + pts
    teamPoints[e.teamId] = (teamPoints[e.teamId] ?? 0) + pts
    teamPrize[e.teamId] =
      (teamPrize[e.teamId] ?? 0) + (PRIZE_MONEY[i] ?? PRIZE_FINISHER)

    // Good results build a driver's rating
    let gain = 0
    if (i === 0) gain = 2
    else if (i < 3) gain = 1
    else if (pts && Math.random() < 0.5) gain = 1
    e.driver.rating = clamp(e.driver.rating + gain, 30, 99)
  })
  for (const e of result.retired) {
    if (e.outReason === 'spun off' || e.outReason === 'crashed')
      e.driver.rating = clamp(e.driver.rating - 1, 30, 99)
  }

  // Money for the managers
  game.income = game.players.map((p) => {
    const pts = teamPoints[p.teamId] ?? 0
    const prize = teamPrize[p.teamId] ?? 0
    let retainers = 0
    let bonuses = 0
    for (const id of p.sponsors) {
      const sp = game.data.sponsors.find((s) => s.id === id)
      retainers += sp.perRace
      bonuses += sp.perPoint * pts
    }
    const total = prize + retainers + bonuses
    p.balance += total
    return { points: pts, prize, retainers, bonuses, total }
  })

  // Injuries: drivers already out recover a race; new ones leave their seat
  const humanTeams = new Set(game.players.map((p) => p.teamId))
  const injuredNow = new Set(
    result.retired.filter((e) => e.driver.injured > 0).map((e) => e.driver.id),
  )
  for (const d of game.data.drivers) {
    if (d.injured > 0 && !injuredNow.has(d.id)) d.injured--
  }
  for (const cars of Object.values(game.cars)) {
    for (const car of cars)
      if (injuredNow.has(car.driverId)) car.driverId = null
  }

  // Wear and tear
  for (const [teamId, cars] of Object.entries(game.cars)) {
    const team = game.data.teams.find((t) => t.id === teamId)
    cars.forEach((car, index) => {
      if (humanTeams.has(teamId)) {
        const entry = race.entries.find(
          (e) => e.teamId === teamId && e.index === index,
        )
        const raced = Boolean(entry)
        const crashed =
          entry?.status === 'out' &&
          ['spun off', 'crashed', 'chassis'].includes(entry.outReason)
        if (raced) {
          car.power = clamp(car.power - rand(3, 7))
          car.car = clamp(car.car - rand(3, 7) - (crashed ? rand(5, 12) : 0))
          car.crew = clamp(car.crew - rand(1, 3))
        }
      } else {
        // The computer teams keep their cars around their usual level
        car.power = clamp(team.power + rand(-4, 4))
        car.car = clamp(team.car + rand(-4, 4))
        car.crew = clamp(team.crew + rand(-4, 4))
      }
    })
  }

  // Computer teams fill any empty seat with the best free driver
  for (const [teamId, cars] of Object.entries(game.cars)) {
    if (humanTeams.has(teamId)) continue
    for (const car of cars) {
      if (car.driverId) continue
      const best = freeDrivers(game).sort((a, b) => b.rating - a.rating)[0]
      if (best) car.driverId = best.id
    }
  }

  game.result = result
}

export function sortedDrivers(game) {
  const st = game.standings
  return game.data.drivers
    .filter((d) => st.drivers[d.id] != null)
    .sort((a, b) => st.drivers[b.id] - st.drivers[a.id])
}

export function sortedTeams(game) {
  const st = game.standings
  return [...game.data.teams].sort(
    (a, b) => (st.teams[b.id] ?? 0) - (st.teams[a.id] ?? 0),
  )
}

// Which team a driver is currently with, if any
export function teamOf(game, driverId) {
  for (const [teamId, cars] of Object.entries(game.cars))
    if (cars.some((c) => c.driverId === driverId)) return teamId
  return null
}
