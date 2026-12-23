import { C } from '../screen.js'
import { lapsFor } from '../rules.js'
import { teamById } from '../season.js'
import {
  createForecast,
  bestTyre,
  TYRES,
  TYRE_ORDER,
  WEATHER,
} from '../weather.js'

const INFO = {
  soft: 'Fast but wears quickly',
  medium: 'Best dry compromise',
  hard: 'Slow but lasts longer',
  inter: 'For light rain',
  wet: 'For heavy rain',
}

function blob(s, cx, cy, rx, ry, colour) {
  for (let y = -ry; y <= ry; y++)
    for (let x = -rx; x <= rx; x++)
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1)
        s.rect(cx + x, cy + y, 1, 1, colour)
}

function drawIcon(s, weather, x, y, t) {
  if (weather === 'dry') {
    blob(s, x + 40, y + 28, 16, 16, C.BRIGHT_YELLOW)
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + t * 0.5
      for (let r = 20; r < 28; r++)
        s.rect(
          Math.round(x + 40 + Math.cos(a) * r),
          Math.round(y + 28 + Math.sin(a) * r),
          2,
          2,
          C.BRIGHT_YELLOW,
        )
    }
    return
  }
  const cloud = weather === 'heavy' ? C.BLACK : C.WHITE
  blob(s, x + 26, y + 26, 16, 11, cloud)
  blob(s, x + 46, y + 20, 18, 14, cloud)
  blob(s, x + 62, y + 28, 13, 9, cloud)
  const drops = weather === 'heavy' ? 14 : 7
  for (let i = 0; i < drops; i++) {
    const dx = x + 14 + ((i * 37) % 56)
    const dy = y + 40 + ((i * 11 + Math.floor(t * 40)) % 24)
    s.rect(dx, dy, 2, 5, C.BRIGHT_BLUE)
  }
}

// The weather report, then each manager picks a set of tyres
export function weatherReport(game) {
  const event = game.data.calendar[game.round]
  if (game.forecast?.round !== game.round)
    game.forecast = {
      ...createForecast(event, lapsFor(event)),
      round: game.round,
    }
  const fc = game.forecast
  let player = 0
  let cursor = TYRE_ORDER.indexOf(bestTyre(fc.start))
  let t = 0

  function choose(tyre) {
    game.players[player].tyre = tyre
    player++
    if (player >= game.players.length) game.go('briefing')
    else cursor = TYRE_ORDER.indexOf(bestTyre(fc.start))
  }

  return {
    update(dt) {
      t += dt
    },

    draw(s) {
      s.setBorder(C.CYAN)
      s.cls(C.BRIGHT_CYAN)
      s.bar(0, 1, C.BLUE)
      s.center('WEATHER REPORT', 0, C.BRIGHT_WHITE)
      s.center(event.title, 2, C.BLACK)

      drawIcon(s, fc.start, 16, 32, t)
      s.text('Forecast for the start:', 14, 5, C.BLUE)
      s.text(WEATHER[fc.start].sky, 14, 7, C.BLACK)
      s.text('Chance of the weather', 14, 9, C.BLUE)
      s.text('changing in the race:', 14, 10, C.BLUE)
      s.text(`${fc.chance}%`, 14, 12, C.BLACK)

      s.text('Tyres', 2, 14, C.RED)
      TYRE_ORDER.forEach((key, i) => {
        const row = 15 + i
        const sel = i === cursor
        if (sel) s.rect(8, row * 8, 304, 8, C.BLACK)
        const ink = sel ? C.BRIGHT_WHITE : C.BLACK
        s.text(
          `${TYRES[key].key.toUpperCase()} ${TYRES[key].name}`,
          2,
          row,
          ink,
        )
        s.text(INFO[key], 17, row, sel ? C.BRIGHT_YELLOW : C.BLUE)
      })

      const p = game.players[player]
      const team = teamById(game, p.teamId)
      s.bar(22, 2, C.BLUE)
      s.text(`${p.name} - ${team.name}: choose tyres`, 1, 22, C.BRIGHT_WHITE)
      s.text('Up/Down then ENTER, or S M H I W', 1, 23, C.BRIGHT_YELLOW)
    },

    key(e) {
      const n = TYRE_ORDER.length
      const k = e.key.toLowerCase()
      const direct = TYRE_ORDER.find((key) => TYRES[key].key === k)
      if (direct) return choose(direct)
      if (e.key === 'ArrowUp') cursor = (cursor - 1 + n) % n
      else if (e.key === 'ArrowDown') cursor = (cursor + 1) % n
      else if (e.key === 'Enter') choose(TYRE_ORDER[cursor])
    },
  }
}
