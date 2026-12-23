import { lapsFor } from './rules.js'
import { pace, driverById, teamById } from './season.js'
import { clean } from './font.js'
import {
  createForecast,
  weatherAt,
  bestTyre,
  tyreDelta,
  tyreWear,
  TYRES,
} from './weather.js'

const WEATHER_WARNING = {
  light: 'Rain expected - light showers',
  heavy: 'Rain expected - heavy storm',
  dry: 'Rain easing - track drying',
}
const WEATHER_NOW = {
  light: 'Light rain now falling',
  heavy: 'Heavy rain - treacherous',
  dry: 'The track is now dry',
}

// Seconds lost driving through the pit lane, on top of the stationary time
export const PIT_LANE = 18

// Mechanical trouble, with the original game's ticker wording.
// Every car carries a fair share of risk; worn parts add a little more.
const PROBLEMS = {
  engine: {
    stat: 'power',
    base: 0.003,
    per: 0.00003,
    fatal: 0.5,
    out: 'Retired - turbo failure',
    pit: 'Engine sick - Coming into pits',
  },
  gearbox: {
    stat: 'power',
    base: 0.0022,
    per: 0.00002,
    fatal: 0.5,
    out: 'Retired - gearbox failure',
    pit: 'Gearbox problems - Pit stop due',
  },
  chassis: {
    stat: 'car',
    base: 0.0025,
    per: 0.00003,
    fatal: 0.45,
    out: 'Retired - suspension failure',
    pit: 'Suspension damage - Pit stop due',
  },
  brakes: {
    stat: 'car',
    base: 0.0019,
    per: 0.00002,
    fatal: 0.45,
    out: 'Retired - brake failure',
    pit: 'Brake problems - Pit stop due',
  },
}

const rand = (a, b) => a + Math.random() * (b - a)

export function cpuStationary(crew, repair) {
  return 2.5 + (100 - crew) * 0.12 + rand(0, 2) + (repair ? rand(8, 20) : 0)
}

export function createRace(game) {
  const event = game.data.calendar[game.round]
  const laps = lapsFor(event)
  const base = event.km / 0.064 // seconds per lap for a perfect car
  const owners = new Map(game.players.map((p, i) => [p.teamId, i]))
  const forecast =
    game.forecast?.round === game.round
      ? game.forecast
      : createForecast(event, laps)
  const cpuDryTyre = () => {
    const r = Math.random()
    return r < 0.6 ? 'medium' : r < 0.85 ? 'hard' : 'soft'
  }
  const startTyre = (owner) => {
    if (owner != null)
      return game.players[owner].tyre ?? bestTyre(forecast.start)
    return forecast.start === 'dry' ? cpuDryTyre() : bestTyre(forecast.start)
  }

  const entries = game.grid.map((g, i) => {
    const driver = driverById(game, g.car.driverId)
    return {
      teamId: g.teamId,
      index: g.index,
      car: g.car,
      driver,
      team: teamById(game, g.teamId),
      name: clean(driver.name),
      number: driver.number,
      gridPos: i + 1,
      owner: owners.has(g.teamId) ? owners.get(g.teamId) : null,
      tyre: startTyre(owners.has(g.teamId) ? owners.get(g.teamId) : null),
      wrongLaps: 0,
      react: 1 + Math.floor(Math.random() * 2),
      total: 0,
      lapsDone: 0,
      status: 'running',
      outLap: 0,
      outReason: '',
      wear: 0,
      tyreLife: laps * rand(0.5, 0.65),
      pitAt: rand(0.85, 1.1),
      form: rand(-0.7, 0.7), // a good or bad day, in seconds per lap
      problem: null,
      pitRequest: false,
      pits: 0,
      bestLap: Infinity,
    }
  })

  const dns = game.dns.map((g) => ({
    teamId: g.teamId,
    index: g.index,
    driver: g.car.driverId ? driverById(game, g.car.driverId) : null,
    team: teamById(game, g.teamId),
  }))

  const race = {
    event,
    laps,
    lap: 0,
    entries,
    dns,
    finished: false,
    forecast,
    weather: forecast.start,
    leaderId: entries[0]?.driver.id,

    running() {
      return entries.filter((e) => e.status === 'running')
    },

    // Running cars in race order
    order() {
      return entries
        .filter((e) => e.status !== 'out')
        .sort((a, b) => a.total - b.total)
    },

    // Called by the pit stop screen when the player's stop is done
    completePit(entry, stationary, tyre) {
      entry.total += PIT_LANE + stationary
      if (tyre) entry.tyre = tyre
      entry.wrongLaps = 0
      entry.wear = 0
      entry.problem = null
      entry.pitRequest = false
      entry.pits++
    },

    // Simulate one lap for every running car. Returns what happened
    // (for the ticker) and which player cars are coming into the pits.
    stepLap() {
      const events = []
      const humanPits = []
      const say = (text, entry, kind) => events.push({ text, entry, kind })
      const lapNo = this.lap + 1
      const weather = weatherAt(forecast, lapNo)
      this.weather = weather
      for (const c of forecast.changes) {
        if (lapNo === c.lap - 2) say(WEATHER_WARNING[c.to], null, 'weather')
        if (lapNo === c.lap) say(WEATHER_NOW[c.to], null, 'weather')
      }

      for (const e of this.running()) {
        const delta = tyreDelta(weather, e.tyre)
        e.wrongLaps = delta >= 2 ? e.wrongLaps + 1 : 0
        let t =
          base * (1 + (100 - pace(game, e.car)) / 500) +
          e.form +
          rand(0, 0.8) +
          (e.wear < 1 ? e.wear * 0.8 : 0.8 + (e.wear - 1) * 10) +
          (e.problem ? 2.5 : 0) +
          delta
        if (lapNo === 1) t += e.gridPos * 0.35

        // Driver error: a spin, sometimes worse
        const spinChance =
          0.002 *
          (1 + (100 - e.driver.rating) / 40) *
          (weather === 'dry' ? 1 : 2) *
          (delta > 3 ? 2.5 : 1)
        if (Math.random() < spinChance) {
          const r = Math.random()
          if (r < 0.12) {
            if (Math.random() < 0.25) {
              e.driver.injured = 1 + Math.floor(Math.random() * 3)
              retire(e, 'crashed')
              say('Crashed out - driver injured', e, 'out')
            } else {
              retire(e, 'spun off')
              say('Retired - stalled after spin', e, 'out')
            }
            continue
          }
          t += rand(6, 14)
          if (r < 0.3 && !e.problem) {
            e.problem = 'chassis'
            say('Spun after shunt - Pit stop due', e, 'pit')
          } else say('Spun and lost time - no damage', e, 'spin')
        }

        // Mechanical trouble, more likely the more worn the part
        if (!e.problem) {
          for (const [key, p] of Object.entries(PROBLEMS)) {
            const chance = p.base + (100 - e.car[p.stat]) * p.per
            if (Math.random() >= chance) continue
            if (Math.random() < p.fatal) {
              retire(e, key)
              say(p.out, e, 'out')
            } else {
              e.problem = key
              say(p.pit, e, 'pit')
            }
            break
          }
          if (e.status === 'out') continue
        }

        // Punctures, likelier on worn tyres
        if (!e.problem) {
          const chance = 0.0006 + Math.max(0, e.wear - 0.8) * 0.004
          if (Math.random() < chance) {
            e.problem = 'puncture'
            t += rand(5, 10)
            say('Puncture - Pit stop required', e, 'pit')
          }
        }

        e.wear += tyreWear(weather, e.tyre) / e.tyreLife
        e.total += t
        e.lapsDone = lapNo
        e.bestLap = Math.min(e.bestLap, t)
        const lapsLeft = laps - lapNo
        if (lapsLeft <= 0) continue

        if (e.owner != null) {
          // Players' drivers come in themselves when they must
          if (e.problem) humanPits.push(e)
          else if (e.wrongLaps >= 2) {
            say('Wrong tyres - Coming into pits', e, 'pit')
            humanPits.push(e)
          } else if (e.pitRequest) {
            say('Called in - Coming into pits', e, 'pit')
            humanPits.push(e)
          } else if (e.wear > 1.25 && lapsLeft > 2) {
            say('Tyres worn - Coming into pits', e, 'pit')
            humanPits.push(e)
          }
        } else if (e.problem) {
          const repair = e.problem !== 'puncture'
          e.total += PIT_LANE + cpuStationary(e.car.crew, repair)
          e.problem = null
          e.tyre = bestTyre(weather, lapsLeft)
          e.wrongLaps = 0
          e.wear = 0
          e.pits++
        } else if (e.wrongLaps >= e.react) {
          const tyre = bestTyre(weather, lapsLeft)
          say(`Pitting for ${TYRES[tyre].name.toLowerCase()} tyres`, e, 'pit')
          e.total += PIT_LANE + cpuStationary(e.car.crew, false)
          e.tyre = tyre
          e.wrongLaps = 0
          e.wear = 0
          e.pits++
        } else if (e.wear > e.pitAt && lapsLeft > 3) {
          say('Tyres worn - Coming into pits', e, 'pit')
          e.total += PIT_LANE + cpuStationary(e.car.crew, false)
          e.tyre =
            weather === 'dry' && lapsLeft > 12
              ? cpuDryTyre()
              : bestTyre(weather, lapsLeft)
          e.wear = 0
          e.pits++
        }
      }

      // A rush of computer cars changing tyres becomes one ticker message
      const rush = events.filter(
        (ev) => ev.text.startsWith('Pitting for') && ev.entry?.owner == null,
      )
      if (rush.length > 3) {
        const kinds = [...new Set(rush.map((ev) => ev.text.slice(12)))]
        const first = events.indexOf(rush[0])
        const rest = events.filter((ev) => !rush.includes(ev))
        rest.splice(first, 0, {
          text: `${rush.length} cars pitting for ${kinds.join('/')}`,
          entry: null,
          kind: 'weather',
        })
        events.length = 0
        events.push(...rest)
      }

      this.lap = lapNo
      const leader = this.order()[0]
      if (leader && leader.driver.id !== this.leaderId) {
        this.leaderId = leader.driver.id
        if (lapNo > 1) say('Takes the lead', leader, 'lead')
      }
      if (lapNo >= laps) {
        this.finished = true
        for (const e of this.running()) e.status = 'finished'
      }
      return { events, humanPits }
    },

    // Gap behind the leader as laps or seconds
    gap(entry) {
      const order = this.order()
      const leader = order[0]
      if (!leader || entry === leader) return { laps: 0, secs: 0 }
      const avg = leader.total / Math.max(1, leader.lapsDone)
      const secs = entry.total - leader.total
      return { laps: Math.floor(secs / avg), secs }
    },

    // Final classification: finishers by time, then retirements, then DNS
    classification() {
      const finishers = this.order()
      const retired = entries
        .filter((e) => e.status === 'out')
        .sort((a, b) => b.outLap - a.outLap)
      let fastest = null
      for (const e of entries)
        if (!fastest || e.bestLap < fastest.bestLap) fastest = e
      return { finishers, retired, dns, fastest }
    },
  }

  function retire(e, reason) {
    e.status = 'out'
    e.outLap = race.lap + 1
    e.outReason = reason
  }

  return race
}

export function formatTime(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = (secs % 60).toFixed(1)
  return h ? `${h}h ${m}m ${s}s` : `${m}m${s.padStart(4)}s`
}
