import { C, W, H } from './screen.js'
import { glyph, clean } from './font.js'

// Race screen layout, in pixels
export const PANEL = { x: 88, y: 0, w: 144, h: 72 }
export const LANES = [123, 144]
export const TRACK_TOP = 120
export const GRASS_TOP = 168

// Crowd faces looking left, straight ahead and right: eyes and mouth move
const face = (eyes, cheeks, mouth) => [
  '..XXXX..',
  '.X....X.',
  eyes,
  'X......X',
  cheeks,
  mouth,
  '.X....X.',
  '..XXXX..',
]
const FACES = {
  left: face('XX.X...X', 'XX..X..X', 'X.XX...X'),
  centre: face('X.X..X.X', 'X.X..X.X', 'X..XX..X'),
  right: face('X...X.XX', 'X..X..XX', 'X...XX.X'),
}
const CROWD_TOP = 88
const CROWD_ROWS = 3

// Tiny 3x5 capitals for the blimp
const TINY = {
  P: ['111', '101', '111', '100', '100'],
  I: ['111', '010', '010', '010', '111'],
  R: ['110', '101', '110', '101', '101'],
  E: ['111', '100', '110', '100', '111'],
  L: ['100', '100', '100', '100', '111'],
}

function text(ctx, str, x, y, ink, paper = null) {
  const t = clean(str)
  for (let i = 0; i < t.length; i++) {
    if (paper) {
      ctx.fillStyle = paper
      ctx.fillRect(x + i * 8, y, 8, 8)
    }
    ctx.drawImage(glyph(t[i], ink), x + i * 8, y)
  }
}

function disc(ctx, cx, cy, r, fill, edge = null) {
  for (let y = -r; y <= r; y++) {
    for (let x = -r; x <= r; x++) {
      const d = x * x + y * y
      if (d > r * r + r) continue
      const rim = edge && d > (r - 1) * (r - 1) + (r - 1)
      ctx.fillStyle = rim ? edge : fill
      ctx.fillRect(cx + x, cy + y, 1, 1)
    }
  }
}

function crowd(ctx, x0, x1, y0, rows, paper, look = 'centre') {
  const FACE = FACES[look]
  ctx.fillStyle = paper
  ctx.fillRect(x0, y0, x1 - x0, rows * 8)
  ctx.fillStyle = C.BLACK
  for (let r = 0; r < rows; r++) {
    const shift = r % 2 ? 4 : 0
    for (let x = x0 - 8 + shift; x < x1; x += 8) {
      FACE.forEach((line, dy) => {
        for (let dx = 0; dx < 8; dx++) {
          const px = x + dx
          if (line[dx] === 'X' && px >= x0 && px < x1)
            ctx.fillRect(px, y0 + r * 8 + dy, 1, 1)
        }
      })
    }
  }
}

function drawStands(ctx, look) {
  crowd(ctx, 0, 168, CROWD_TOP, CROWD_ROWS, C.WHITE, look)
  crowd(ctx, 172, W, CROWD_TOP, CROWD_ROWS, C.BRIGHT_WHITE, look)
  ctx.fillStyle = C.BLACK
  ctx.fillRect(168, CROWD_TOP, 4, CROWD_ROWS * 8)
}

// The grandstands drawn three ways, so the crowd can turn their heads
export function buildCrowds() {
  const out = {}
  for (const look of Object.keys(FACES)) {
    const canvas = document.createElement('canvas')
    canvas.width = W
    canvas.height = CROWD_ROWS * 8
    const ctx = canvas.getContext('2d')
    ctx.translate(0, -CROWD_TOP)
    drawStands(ctx, look)
    out[look] = canvas
  }
  return out
}
export const CROWD_Y = CROWD_TOP

// Everything that doesn't move, drawn once per race
export function buildBackdrop(event, sponsorNames) {
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Sky
  ctx.fillStyle = C.BRIGHT_CYAN
  ctx.fillRect(0, 0, W, 72)

  // Left banner: the race name, yellow on blue with a cyan corner
  ctx.fillStyle = C.BLUE
  ctx.fillRect(0, 72, 168, 16)
  ctx.fillStyle = C.BRIGHT_BLUE
  ctx.fillRect(24, 72, 120, 16)
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = C.BRIGHT_CYAN
    ctx.fillRect(160 + i / 2, 72, 1, Math.max(0, 8 - i))
    ctx.fillStyle = C.BLUE
    ctx.fillRect(168 + i / 2, 72 + i, 8 - i / 2, 1)
  }
  text(ctx, event.banner, 40, 72, C.BRIGHT_YELLOW)
  text(ctx, 'Grand Prix', 40, 80, C.BRIGHT_YELLOW)

  // Right banner: a sponsor on a white arch over red
  ctx.fillStyle = C.BRIGHT_RED
  ctx.fillRect(168, 72, W - 168, 16)
  ctx.fillStyle = C.BRIGHT_WHITE
  ctx.fillRect(184, 74, W - 192, 14)
  ctx.fillRect(180, 78, 4, 10)
  ctx.fillRect(W - 8, 78, 4, 10)
  const name = sponsorNames[0] ?? 'Pirelli'
  text(
    ctx,
    name,
    184 + Math.floor((W - 192 - name.length * 8) / 2),
    76,
    C.BRIGHT_RED,
  )
  ctx.fillStyle = C.BRIGHT_RED
  ctx.fillRect(196, 85, W - 216, 1)

  // Grandstands full of faces
  drawStands(ctx, 'centre')

  // Trackside hoardings
  const styles = [
    [C.BRIGHT_YELLOW, C.BLACK],
    [C.BLUE, C.BRIGHT_WHITE],
    [C.BLACK, C.BRIGHT_YELLOW],
    [C.BRIGHT_WHITE, C.BLACK],
    [C.BRIGHT_RED, C.BRIGHT_WHITE],
  ]
  let x = -12
  let i = 0
  const boards = ['Pirelli', ...sponsorNames]
  while (x < W) {
    const board = boards[i % boards.length]
    const [paper, ink] = styles[i % styles.length]
    const w = (board.length + 2) * 8
    ctx.fillStyle = paper
    ctx.fillRect(x, 112, w, 8)
    text(ctx, board, x + 8, 112, ink)
    x += w
    i++
  }

  // Pit wall and track
  ctx.fillStyle = C.BLACK
  ctx.fillRect(0, TRACK_TOP, W, 2)
  ctx.fillStyle = C.BRIGHT_GREEN
  ctx.fillRect(0, TRACK_TOP + 2, W, 1)
  ctx.fillStyle = C.GREY
  ctx.fillRect(0, TRACK_TOP + 3, W, GRASS_TOP - TRACK_TOP - 3)

  // Grass along the bottom
  ctx.fillStyle = C.BRIGHT_GREEN
  ctx.fillRect(0, GRASS_TOP, W, H - GRASS_TOP)

  return canvas
}

export function drawBlimp(ctx, x, y) {
  const a = 22
  const b = 8
  for (let dy = -b; dy <= b; dy++) {
    for (let dx = -a; dx <= a; dx++) {
      const d = (dx * dx) / (a * a) + (dy * dy) / (b * b)
      if (d > 1) continue
      ctx.fillStyle = d > 0.78 ? C.BLACK : C.BRIGHT_WHITE
      ctx.fillRect(x + a + dx, y + b + dy, 1, 1)
    }
  }
  // Tail fins
  ctx.fillStyle = C.BLACK
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(x + 2 * a - 2 + i, y + b - 2 - i, 1, 2)
    ctx.fillRect(x + 2 * a - 2 + i, y + b + 1 + i, 1, 2)
  }
  ctx.fillRect(x + 2 * a + 3, y + b - 7, 1, 15)
  // Gondola
  ctx.fillRect(x + a - 6, y + 2 * b + 1, 12, 3)
  // PIRELLI
  ctx.fillStyle = C.BRIGHT_RED
  'PIRELLI'.split('').forEach((ch, i) => {
    TINY[ch].forEach((row, ry) => {
      for (let rx = 0; rx < 3; rx++)
        if (row[rx] === '1') ctx.fillRect(x + 9 + i * 4 + rx, y + 6 + ry, 1, 1)
    })
  })
}

// Start lights, 2x2: the top pair glows red, then the bottom pair green
export function drawLights(ctx, cx, cy, state) {
  disc(ctx, cx - 9, cy - 8, 6, state === 'red' ? C.BRIGHT_RED : C.WHITE)
  disc(ctx, cx + 9, cy - 8, 6, state === 'red' ? C.BRIGHT_RED : C.WHITE)
  disc(ctx, cx - 9, cy + 8, 6, state === 'green' ? C.BRIGHT_GREEN : C.WHITE)
  disc(ctx, cx + 9, cy + 8, 6, state === 'green' ? C.BRIGHT_GREEN : C.WHITE)
}

// The marshal with the chequered flag, waving it as the cars finish
export function drawFlagman(ctx, x, y, wave) {
  const r = (px, py, w, h, c) => {
    ctx.fillStyle = c
    ctx.fillRect(x + px, y + py, w, h)
  }
  r(2, 0, 5, 5, C.BLACK) // head
  r(1, 5, 7, 9, C.BRIGHT_RED) // shirt
  r(8, 6, 3, 2, C.BRIGHT_RED) // arm up to the flag
  r(2, 14, 2, 10, C.BLACK) // legs
  r(5, 14, 2, 10, C.BLACK)
  r(1, 23, 3, 1, C.BLACK)
  r(5, 23, 3, 1, C.BLACK)
  const fy = wave ? -2 : 1
  r(10, fy, 1, 14, C.BLACK) // pole
  for (let cy = 0; cy < 4; cy++)
    for (let cx = 0; cx < 4; cx++)
      r(
        11 + cx * 2,
        fy + cy * 2,
        2,
        2,
        (cx + cy) % 2 ? C.BLACK : C.BRIGHT_WHITE,
      )
}
