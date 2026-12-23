import { C, W } from '../screen.js'
import { drawTinyNumber } from '../font.js'
import { beep } from '../audio.js'
import { bestTyre, TYRES, TYRE_ORDER } from '../weather.js'

const CX = 160
const CY = 128

// Where each job is: wheel boxes, the rear wing, and where the gun sits
const JOBS = {
  fl: { box: [CX - 38, CY - 21, 12, 9], gun: [CX - 36, CY - 34], grid: [0, 0] },
  rl: {
    box: [CX + 18, CY - 23, 14, 11],
    gun: [CX + 21, CY - 36],
    grid: [1, 0],
  },
  fr: { box: [CX - 38, CY + 12, 12, 9], gun: [CX - 36, CY + 24], grid: [0, 1] },
  rr: {
    box: [CX + 18, CY + 12, 14, 11],
    gun: [CX + 21, CY + 26],
    grid: [1, 1],
  },
  wing: {
    box: [CX + 38, CY - 16, 8, 32],
    gun: [CX + 52, CY - 4],
    grid: [2, 0],
  },
}
const WHEELS = ['fl', 'rl', 'fr', 'rr']
const REPAIR_WORK = 2.5

const FAULT_TEXT = {
  engine: 'engine',
  gearbox: 'gearbox',
  chassis: 'chassis',
  brakes: 'brake',
}

function stickMan(s, x, y, colour) {
  s.rect(x + 2, y, 4, 4, colour) // head
  s.rect(x + 3, y + 4, 2, 5, colour) // body
  s.rect(x, y + 2, 1, 4, colour) // arms up
  s.rect(x + 7, y + 2, 1, 4, colour)
  s.rect(x + 1, y + 5, 2, 1, colour)
  s.rect(x + 5, y + 5, 2, 1, colour)
  s.rect(x + 2, y + 9, 1, 4, colour) // legs
  s.rect(x + 5, y + 9, 1, 4, colour)
}

function tyre(s, x, y) {
  s.rect(x + 2, y, 6, 10, C.BLACK)
  s.rect(x, y + 2, 10, 6, C.BLACK)
  s.rect(x + 1, y + 1, 8, 8, C.BLACK)
  s.rect(x + 4, y + 4, 2, 2, C.WHITE)
}

function gun(s, x, y) {
  s.rect(x, y, 8, 3, C.BLUE)
  s.rect(x, y, 3, 9, C.BLUE)
  s.rect(x + 5, y, 3, 6, C.BLUE)
  s.rect(x, y + 5, 8, 1, C.BLUE)
}

export function pitstop(game, { queue, back }) {
  let current = 0
  let entry
  let progress
  let needsRepair
  let pos
  let t
  let done
  let doneTime
  let fitTyre

  function begin() {
    entry = queue[current]
    progress = { fl: 0, rl: 0, fr: 0, rr: 0, wing: 0 }
    needsRepair = Boolean(entry.problem) && entry.problem !== 'puncture'
    pos = [0, 0]
    t = 0
    done = false
    doneTime = 0
    const race = game.race
    fitTyre = bestTyre(race.weather, race.laps - race.lap)
  }
  begin()

  const job = () =>
    pos[0] === 2
      ? 'wing'
      : Object.keys(JOBS).find(
          (k) => JOBS[k].grid[0] === pos[0] && JOBS[k].grid[1] === pos[1],
        )

  const wheelsDone = () => WHEELS.every((w) => progress[w] >= 1)
  const repairDone = () => !needsRepair || progress.wing >= REPAIR_WORK
  const sponsorName = () => {
    const p = game.players[entry.owner]
    const id = p?.sponsors[0]
    return game.data.sponsors.find((s) => s.id === id)?.name ?? ''
  }

  function drawCarTop(s) {
    const body = C[entry.team.colour]
    const trim = C[entry.team.trim]
    s.rect(CX - 56, CY - 16, 6, 32, trim) // front wing
    s.rect(CX - 52, CY - 3, 14, 6, body) // nose
    s.rect(CX - 40, CY - 5, 78, 10, body) // tub
    s.rect(CX - 14, CY - 10, 36, 20, body) // sidepods
    s.rect(CX + 38, CY - 16, 8, 32, trim) // rear wing
    s.rect(CX - 8, CY - 3, 10, 6, C.BLACK) // cockpit
    s.rect(CX - 6, CY - 2, 4, 4, C.BRIGHT_WHITE) // helmet
    s.rect(CX + 6, CY - 4, 13, 8, C.BRIGHT_WHITE)
    drawTinyNumber(s.ctx, entry.number, CX + 7, CY - 2, C.BLACK)
    if (entry.team.colour === 'BLACK' || entry.team.colour === 'BLUE') {
      // keep dark cars visible against the dark crew
      s.rect(CX - 40, CY - 6, 78, 1, C.BRIGHT_WHITE)
      s.rect(CX - 40, CY + 5, 78, 1, C.BRIGHT_WHITE)
    }
    for (const w of WHEELS) {
      const [x, y, bw, bh] = JOBS[w].box
      // Worn tyres are bald grey in the middle; new ones carry a yellow band
      s.rect(x, y, bw, bh, C.BLACK)
      if (progress[w] >= 1)
        s.rect(x + 2, y + Math.floor(bh / 2) - 1, bw - 4, 2, C.BRIGHT_YELLOW)
      else s.rect(x + 2, y + 2, bw - 4, bh - 4, C.WHITE)
      // progress bar beside the wheel
      const top = JOBS[w].grid[1] === 0
      const by = top ? y - 3 : y + bh + 2
      s.rect(x, by, bw, 2, C.RED)
      s.rect(
        x,
        by,
        Math.round(bw * Math.min(1, progress[w])),
        2,
        C.BRIGHT_GREEN,
      )
    }
    if (needsRepair) {
      const [x, y, , bh] = JOBS.wing.box
      const f = Math.min(1, progress.wing / REPAIR_WORK)
      s.rect(x + 10, y, 2, bh, C.RED)
      s.rect(
        x + 10,
        y + bh - Math.round(bh * f),
        2,
        Math.round(bh * f),
        C.BRIGHT_GREEN,
      )
    }
  }

  function drawGarage(s) {
    s.rect(0, 16, W, 56, C.CYAN)
    s.rect(0, 64, W, 8, C.WHITE)
    s.rect(32, 16, 10, 56, C.BRIGHT_RED)
    s.rect(W - 42, 16, 10, 56, C.BRIGHT_RED)
    s.rect(60, 28, 40, 36, C.BLUE)
    s.rect(126, 24, 28, 40, C.BRIGHT_GREEN)
    s.rect(196, 30, 36, 34, C.BLUE)
    s.rect(244, 36, 24, 20, C.BRIGHT_RED)
    s.textPx('FUEL', 240, 42, C.BRIGHT_WHITE)
    tyre(s, 108, 52)
    tyre(s, 108, 42)
    tyre(s, 168, 52)
    tyre(s, 280, 52)
    tyre(s, 280, 42)
    for (let x = 0; x < W; x += 8) {
      const odd = (x / 8) % 2
      s.rect(x, 72, 4, 4, odd ? C.BLACK : C.BRIGHT_WHITE)
      s.rect(x + 4, 72, 4, 4, odd ? C.BRIGHT_WHITE : C.BLACK)
      s.rect(x, 76, 4, 4, odd ? C.BRIGHT_WHITE : C.BLACK)
      s.rect(x + 4, 76, 4, 4, odd ? C.BLACK : C.BRIGHT_WHITE)
    }
  }

  return {
    update(dt) {
      if (!done) {
        t += dt
        if (wheelsDone() && repairDone()) {
          done = true
          beep(990, 0.25)
        }
        return
      }
      doneTime += dt
      if (doneTime < 1.2) return
      game.race.completePit(entry, t, fitTyre)
      current++
      if (current < queue.length) begin()
      else back()
    },

    draw(s) {
      s.setBorder(C.BLUE)
      s.cls(C.WHITE)
      // Header: sponsor, stationary time, tyre supplier
      s.bar(0, 1, C.BLUE)
      const sp = sponsorName()
      if (sp) s.text(sp.slice(0, 12), 0, 0, C.BRIGHT_RED, C.BRIGHT_WHITE)
      const secs = t.toFixed(1)
      s.text(`Time 0m ${secs.padStart(4)}s`, 14, 0, C.BRIGHT_WHITE)
      s.text('PIRELLI', 33, 0, C.BLACK, C.BRIGHT_YELLOW)
      s.bar(1, 1, C.BRIGHT_RED)
      s.center(
        `${entry.number} ${entry.name} ${entry.team.name}`,
        1,
        C.BRIGHT_WHITE,
      )

      drawGarage(s)

      // Crew at each wheel, spare tyres alongside
      stickMan(s, CX - 36, CY - 52, C.BLUE)
      stickMan(s, CX + 22, CY - 52, C.BLUE)
      stickMan(s, CX - 36, CY + 38, C.BLUE)
      stickMan(s, CX + 22, CY + 38, C.BLUE)
      tyre(s, CX - 64, CY - 44)
      tyre(s, CX + 48, CY - 44)
      tyre(s, CX - 64, CY + 36)
      tyre(s, CX + 48, CY + 36)

      drawCarTop(s)

      if (needsRepair) {
        const label = FAULT_TEXT[entry.problem].toUpperCase()
        const ok = repairDone()
        s.textPx(
          ok ? 'FIXED' : label,
          CX - 136,
          CY - 4,
          ok ? C.BRIGHT_WHITE : C.BLACK,
          ok ? C.GREEN : C.BRIGHT_WHITE,
        )
      }

      if (!done) {
        const [gx, gy] = JOBS[job()].gun
        gun(s, gx, gy)
      }

      s.bar(22, 2, C.BLUE)
      if (done) s.center('Go! Go! Go!', 22, C.BRIGHT_YELLOW)
      else s.text('Arrows+SPACE gun  Tyres: S M H I W', 1, 22, C.BRIGHT_WHITE)
      const tyreName = TYRES[fitTyre].name
      s.text(`Fitting ${tyreName}`, 1, 23, C.BRIGHT_YELLOW)
      if (needsRepair)
        s.text(
          `+ ${FAULT_TEXT[entry.problem]} repairs`,
          10 + tyreName.length,
          23,
          C.BRIGHT_WHITE,
        )
    },

    key(e) {
      if (done) return
      const pickTyre = TYRE_ORDER.find(
        (k) => TYRES[k].key === e.key.toLowerCase(),
      )
      if (pickTyre) {
        fitTyre = pickTyre
        return beep(500, 0.04)
      }
      if (e.key === 'ArrowLeft') pos[0] = Math.max(0, pos[0] - 1)
      else if (e.key === 'ArrowRight') pos[0] = Math.min(2, pos[0] + 1)
      else if (e.key === 'ArrowUp') pos[1] = 0
      else if (e.key === 'ArrowDown') pos[1] = 1
      else if (e.key === ' ') {
        if (e.repeat) return
        const j = job()
        const limit = j === 'wing' ? (needsRepair ? REPAIR_WORK : 0) : 1
        if (progress[j] >= limit) return
        progress[j] += 0.15 + (entry.car.crew / 100) * 0.2
        beep(j === 'wing' ? 180 : 120 + progress[j] * 200, 0.03)
      }
    },
  }
}
