import { FONT_BASE } from './font-data.js'

// The Spectrum put its pound sign where ASCII has the backtick
const POUND = [0, 56, 68, 30, 4, 4, 126, 0]

const cache = new Map()

// Strip accents so names like Câmara and Hülkenberg render in plain ASCII,
// exactly as a Spectrum would have shown them
export function clean(str) {
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function rowsFor(ch) {
  if (ch === '£') return POUND
  const code = ch.charCodeAt(0)
  if (code < 32 || code > 126) return FONT_BASE['?'.charCodeAt(0) - 32]
  return FONT_BASE[code - 32]
}

export function glyph(ch, ink) {
  const key = ch + '|' + ink
  let canvas = cache.get(key)
  if (canvas) return canvas
  canvas = document.createElement('canvas')
  canvas.width = 8
  canvas.height = 8
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = ink
  rowsFor(ch).forEach((row, y) => {
    for (let x = 0; x < 8; x++) {
      if (row & (1 << x)) ctx.fillRect(x, y, 1, 1)
    }
  })
  cache.set(key, canvas)
  return canvas
}

// Tiny 3x5 digits for car numbers
const DIGITS = [
  ['111', '101', '101', '101', '111'],
  ['010', '110', '010', '010', '111'],
  ['111', '001', '111', '100', '111'],
  ['111', '001', '111', '001', '111'],
  ['101', '101', '111', '001', '001'],
  ['111', '100', '111', '001', '111'],
  ['111', '100', '111', '101', '111'],
  ['111', '001', '001', '001', '001'],
  ['111', '101', '111', '101', '111'],
  ['111', '101', '111', '001', '111'],
]

export function drawTinyNumber(ctx, n, x, y, ink, scale = 1) {
  ctx.fillStyle = ink
  String(n)
    .split('')
    .forEach((d, i) => {
      DIGITS[Number(d)].forEach((row, dy) => {
        for (let dx = 0; dx < 3; dx++) {
          if (row[dx] === '1')
            ctx.fillRect(x + (i * 4 + dx) * scale, y + dy * scale, scale, scale)
        }
      })
    })
}
