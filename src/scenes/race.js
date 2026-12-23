import { C, W } from '../screen.js'
import { drawCar, CAR_W } from '../sprites.js'
import { createRace, formatTime } from '../sim.js'
import {
  buildBackdrop,
  buildCrowds,
  CROWD_Y,
  drawBlimp,
  drawLights,
  drawFlagman,
  PANEL,
  LANES,
} from '../scenery.js'
import { beep, whoosh, toggleSound } from '../audio.js'
import { WEATHER, TYRES } from '../weather.js'

const SCALE = 2
const CAR_PX = CAR_W * SCALE
const SPEED = 440 // pixels per second as cars stream past
const QUIET_LAP = 0.35 // a lap where nothing happens just ticks over
const MESSAGE_TIME = 3 // seconds each ticker message stays up
const SCROLL_SPEED = 200 // pixels per second as a message slides in
const RED_AT = 0.6
const GREEN_AT = 2.8
const DEPART_GAP = 0.22 // seconds between grid cars pulling away
const GRID_SHOWN = 6

// Keys to call each player's cars into the pits
const PIT_KEYS = [
  ['1', '2'],
  ['9', '0'],
]

// Front of the grid, staggered across the two lanes: [x, lane]
const GRID_SPOTS = [
  [24, 0],
  [60, 1],
  [128, 0],
  [164, 1],
  [232, 0],
  [268, 1],
]

export function race(game) {
  const r = createRace(game)
  game.race = r
  const sponsors = game.players.flatMap((p) =>
    p.sponsors.map((id) => game.data.sponsors.find((s) => s.id === id).name),
  )
  const backdrop = buildBackdrop(r.event, sponsors)

  let phase = 'grid' // grid -> start -> racing -> done
  let t = 0
  let phaseTime = 0
  let lights = 'off'
  let fast = false
  let beats = []
  let beat = null
  let beatTime = 0
  let chart = gridChart()
  let note = ''
  let noteTime = 0
  let whooshed = new Set()
  const crowds = buildCrowds()
  let look = 'centre' // where the crowd are looking
  const BLIMP_RIGHT = 262
  const BLIMP_LEFT = 4
  let blimpX = BLIMP_RIGHT

  // Lap 0: everyone on the grid, no gaps yet
  function gridChart() {
    return {
      lap: 0,
      rows: r.entries.slice(0, 6).map((e, i) => ({
        pos: i + 1,
        number: e.number,
        diff: i ? formatTime(0) : '',
      })),
    }
  }

  function snapshotChart() {
    chart = {
      lap: r.lap,
      rows: r
        .order()
        .slice(0, 6)
        .map((e, i) => {
          const g = r.gap(e)
          let diff = ''
          if (i > 0)
            diff = g.laps
              ? `${g.laps} Lap${g.laps > 1 ? 's' : ''}`
              : formatTime(g.secs)
          return { pos: i + 1, number: e.number, diff }
        }),
    }
  }

  function say(text) {
    note = text
    noteTime = 2
  }

  // The field streams past in race order, spaced by the gaps between them
  function stream() {
    const cars = []
    let delay = 0.1
    let prev = null
    for (const e of r.order()) {
      if (prev)
        delay += Math.min(0.9, Math.max(0.16, (e.total - prev.total) * 0.06))
      cars.push({ entry: e, delay, lane: Math.random() < 0.5 ? 0 : 1 })
      prev = e
    }
    return { cars, length: delay + (W + CAR_PX) / SPEED }
  }

  // Run the next lap and queue up what to show
  function nextLap() {
    const { events, humanPits } = r.stepLap()
    const show =
      events.length > 0 || r.lap <= 2 || r.finished || Math.random() < 0.2
    if (show) {
      const s = stream()
      const dur = Math.max(s.length, events.length * MESSAGE_TIME, 1.5)
      beats.push({ dur, cars: s.cars, events, flag: r.finished })
    } else {
      beats.push({ dur: QUIET_LAP, cars: [], events: [] })
    }
    if (humanPits.length) beats.push({ dur: 0, pits: humanPits, events: [] })
    if (r.finished) beats.push({ dur: 0, end: true, events: [] })
  }

  function startBeat(b) {
    beat = b
    beatTime = 0
    whooshed = new Set()
    snapshotChart()
    if (b.events.length) beep(660, 0.05)
    if (b.pits) {
      const self = scene
      game.go('pitstop', {
        queue: b.pits,
        back: () => {
          game.scene = self
          snapshotChart()
        },
      })
    }
  }

  function drawPanel(s) {
    s.rect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, C.BLACK)
    if (phase === 'grid' || phase === 'start') {
      s.textPx(r.event.banner, PANEL.x + 8, 4, C.BRIGHT_WHITE)
      s.textPx('Grand Prix', PANEL.x + 8, 12, C.BRIGHT_WHITE)
      s.textPx(`${r.laps} Laps`, PANEL.x + 32, 26, C.BRIGHT_WHITE)
      drawLights(s.ctx, PANEL.x + PANEL.w / 2, 52, lights)
      return
    }
    const col = PANEL.x / 8
    s.text(
      `LAP No ${String(chart.lap).padStart(3)}`,
      col + 2,
      0,
      C.BRIGHT_WHITE,
    )
    s.text('Pos Car    Diff', col + 1, 1, C.BRIGHT_WHITE)
    chart.rows.forEach((row, i) => {
      const line =
        String(row.pos).padStart(2) +
        String(row.number).padStart(4) +
        row.diff.padStart(10)
      s.text(line, col + 1, 2 + i, C.BRIGHT_WHITE)
    })
  }

  function drawGrid(s) {
    r.entries.slice(0, GRID_SHOWN).forEach((e, i) => {
      const [x0, lane] = GRID_SPOTS[i]
      const go = phase === 'start' ? Math.max(0, phaseTime - i * DEPART_GAP) : 0
      const x = x0 - go * go * 420
      if (x < -CAR_PX) return
      drawCar(s.ctx, x, LANES[lane], e.team, e.number, false, SCALE)
    })
  }

  function drawStream(s) {
    if (!beat?.cars) return
    // Lower lane drawn last so it sits in front
    const visible = beat.cars
      .map((c, i) => ({ ...c, i, x: W - (beatTime - c.delay) * SPEED }))
      .filter((c) => beatTime >= c.delay && c.x > -CAR_PX)
      .sort((a, b) => a.lane - b.lane)
    // The crowd turn to follow the cars, and keep looking that way after
    if (visible.length) {
      const mid =
        visible.reduce((sum, c) => sum + c.x + CAR_PX / 2, 0) / visible.length
      look = mid > W / 2 ? 'right' : 'left'
    }
    for (const c of visible) {
      if (!whooshed.has(c.i)) {
        whooshed.add(c.i)
        whoosh(0.35, 0.03)
      }
      drawCar(
        s.ctx,
        c.x,
        LANES[c.lane],
        c.entry.team,
        c.entry.number,
        false,
        SCALE,
      )
    }
  }

  // Rain: a greyer sky and streaks falling across the scene
  function drawRain(s) {
    if (r.weather === 'dry') return
    const n = r.weather === 'heavy' ? 120 : 45
    for (let i = 0; i < n; i++) {
      const x = Math.floor((i * 73 + t * 40) % W)
      const y = Math.floor(
        (i * 41 + t * (r.weather === 'heavy' ? 320 : 220)) % 168,
      )
      s.rect(x, y, 1, 4, i % 3 ? C.BRIGHT_BLUE : C.BRIGHT_WHITE)
    }
  }

  function drawTicker(s) {
    const leader = r.order()[0]
    if (phase === 'grid' || phase === 'start') {
      s.text(
        `Round ${game.round + 1}: ${r.event.title}`.slice(0, 40),
        0,
        21,
        C.BLACK,
      )
      s.text(`Pole: ${r.entries[0]?.name ?? '-'}`, 0, 22, C.BLACK)
      s.text(`Weather: ${WEATHER[r.weather].sky}`, 0, 23, C.BLUE)
      return
    }
    if (!beat?.flag && leader)
      s.text(
        `LEADER  ${leader.name.padEnd(12)}${leader.team.name}`.slice(0, 40),
        0,
        21,
        C.BLACK,
      )

    const events = beat?.events ?? []
    const idx = Math.floor(beatTime / MESSAGE_TIME)
    const ev = events[idx]
    if (ev) {
      const who = ev.entry
        ? `${ev.entry.name.padEnd(12)}${ev.entry.team.name}`
        : 'WEATHER REPORT'
      s.text(who, 0, 22, ev.entry ? C.BLACK : C.BLUE)
      const since = beatTime - idx * MESSAGE_TIME
      const x = Math.max(0, Math.round(W - since * SCROLL_SPEED))
      s.textPx(ev.text, x, 23 * 8, C.BLACK)
    } else if (noteTime > 0) {
      s.text(note, 0, 23, C.BLUE)
    } else if (r.lap <= 1) {
      const keys = game.players.map((_, i) => PIT_KEYS[i].join('/')).join(' & ')
      s.text(`${keys} pit  F fast  S sound`, 0, 23, C.BLUE)
    }
    if (noteTime > 0 && ev) s.text(note, 0, 21, C.BLUE, C.BRIGHT_GREEN)
  }

  const scene = {
    update(dt) {
      t += dt
      phaseTime += dt
      const target =
        BLIMP_RIGHT - (BLIMP_RIGHT - BLIMP_LEFT) * (chart.lap / r.laps)
      blimpX += (target - blimpX) * Math.min(1, dt * 1.5)
      if (noteTime > 0) noteTime -= dt

      if (phase === 'grid') {
        if (lights === 'off' && phaseTime > RED_AT) {
          lights = 'red'
          beep(440, 0.25)
        }
        if (lights === 'red' && phaseTime > GREEN_AT) {
          lights = 'green'
          beep(880, 0.35)
          phase = 'start'
          phaseTime = 0
        }
        return
      }
      if (phase === 'start') {
        if (phaseTime > GRID_SHOWN * DEPART_GAP + 1.2) phase = 'racing'
        return
      }
      if (phase !== 'racing') return

      beatTime += dt * (fast ? 4 : 1)
      if (beat && beatTime < beat.dur) return
      if (beat?.end) {
        phase = 'done'
        game.go('results')
        return
      }
      if (!beats.length && !r.finished) nextLap()
      if (beats.length) startBeat(beats.shift())
    },

    draw(s) {
      // The border takes the leader's colours, as in the original
      const leader =
        phase === 'grid' || phase === 'start' ? r.entries[0] : r.order()[0]
      s.setBorder(leader ? C[leader.team.colour] : C.BLUE)
      s.ctx.drawImage(backdrop, 0, 0)
      if (r.weather !== 'dry')
        s.rect(0, 0, W, 72, r.weather === 'heavy' ? C.WHITE : C.CYAN)
      // The blimp crosses the sky as the laps go by: top right on the grid,
      // top left by the last lap, passing behind the lap chart on the way
      drawBlimp(s.ctx, Math.round(blimpX), 22 + Math.round(Math.sin(t * 0.8)))
      drawPanel(s)

      if (phase === 'start' && phaseTime > 0.3) look = 'left'
      if (phase === 'grid' || phase === 'start') drawGrid(s)
      else {
        drawStream(s)
        if (beat?.flag)
          drawFlagman(
            s.ctx,
            Math.round(240 - beatTime * 12),
            143,
            Math.floor(t / 0.15) % 2 === 0,
          )
      }
      s.ctx.drawImage(crowds[look], 0, CROWD_Y)
      drawRain(s)
      drawTicker(s)
    },

    key(e) {
      const k = e.key.toLowerCase()
      if (k === 'f') {
        fast = !fast
        return say(fast ? 'Fast forward' : 'Normal speed')
      }
      if (k === 's') return say(toggleSound() ? 'Sound on' : 'Sound off')
      if (phase !== 'racing') return
      game.players.forEach((p, pi) => {
        const idx = PIT_KEYS[pi].indexOf(e.key)
        if (idx < 0) return
        const entry = r.entries.find(
          (en) => en.teamId === p.teamId && en.index === idx,
        )
        if (!entry || entry.status !== 'running')
          return say('That car is not running')
        entry.pitRequest = !entry.pitRequest
        say(
          entry.pitRequest
            ? `Pit call: ${entry.name} in next lap`
            : `Pit call cancelled: ${entry.name}`,
        )
      })
    },
  }
  return scene
}
