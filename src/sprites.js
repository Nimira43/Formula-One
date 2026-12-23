import { C } from './screen.js'
import { drawTinyNumber } from './font.js'

const row = (...parts) => parts.map(([c, n]) => c.repeat(n)).join('')

// Side-on car, nose to the left. B body, T trim, K tyres/helmet, W number panel
const CAR = [
  row(['.', 30], ['T', 10]),
  row(['.', 30], ['T', 10]),
  row(['.', 19], ['K', 3], ['.', 10], ['B', 3], ['.', 5]),
  row(['.', 17], ['B', 6], ['.', 9], ['B', 3], ['.', 5]),
  row(['.', 12], ['B', 2], ['W', 9], ['B', 12], ['.', 5]),
  row(['.', 8], ['B', 6], ['W', 9], ['B', 13], ['.', 4]),
  row(['T', 5], ['B', 9], ['W', 9], ['B', 14], ['.', 3]),
  row(
    ['.', 1],
    ['K', 5],
    ['.', 2],
    ['B', 6],
    ['W', 9],
    ['B', 9],
    ['K', 7],
    ['.', 1],
  ),
  row(['K', 7], ['.', 1], ['B', 6], ['W', 9], ['B', 8], ['K', 9]),
  row(['K', 7], ['.', 1], ['B', 23], ['K', 9]),
  row(['K', 7], ['.', 24], ['K', 9]),
  row(['.', 1], ['K', 5], ['.', 26], ['K', 7], ['.', 1]),
]

export const CAR_W = 40
export const CAR_H = CAR.length

const PANEL_X = 14
const PANEL_W = 9
const PANEL_Y = 4

export function drawCar(ctx, x, y, team, number, outline = false, scale = 1) {
  const colours = {
    B: C[team.colour],
    T: C[team.trim],
    K: C.BLACK,
    W: C.BRIGHT_WHITE,
  }
  if (outline) {
    ctx.fillStyle = C.BLACK
    CAR.forEach((line, dy) => {
      for (let dx = 0; dx < CAR_W; dx++) {
        if (line[dx] !== '.')
          ctx.fillRect(
            x + (dx - 1) * scale,
            y + (dy - 1) * scale,
            3 * scale,
            3 * scale,
          )
      }
    })
  }
  CAR.forEach((line, dy) => {
    for (let dx = 0; dx < CAR_W; dx++) {
      const ch = line[dx]
      if (ch === '.') continue
      ctx.fillStyle = colours[ch]
      ctx.fillRect(x + dx * scale, y + dy * scale, scale, scale)
    }
  })
  if (number != null) {
    const digits = String(number).length
    const nx = PANEL_X + Math.floor((PANEL_W - (digits * 4 - 1)) / 2)
    drawTinyNumber(
      ctx,
      number,
      x + nx * scale,
      y + PANEL_Y * scale,
      C.BLACK,
      scale,
    )
  }
}
