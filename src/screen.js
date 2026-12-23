import { glyph, clean } from './font.js'

// ZX Spectrum palette: normal and BRIGHT
export const C = {
  BLACK: '#000000',
  BLUE: '#0000d7',
  RED: '#d70000',
  MAGENTA: '#d700d7',
  GREEN: '#00d700',
  CYAN: '#00d7d7',
  YELLOW: '#d7d700',
  WHITE: '#d7d7d7',
  BRIGHT_BLUE: '#0000ff',
  BRIGHT_RED: '#ff0000',
  BRIGHT_MAGENTA: '#ff00ff',
  BRIGHT_GREEN: '#00ff00',
  BRIGHT_CYAN: '#00ffff',
  BRIGHT_YELLOW: '#ffff00',
  BRIGHT_WHITE: '#ffffff',
  // Not a Spectrum colour - a modern touch so McLaren can be papaya
  ORANGE: '#ff8000',
  // Also not Spectrum: a mid grey track so white cars stand out
  GREY: '#a8a8a8',
}

export const W = 320 // 40 columns: a little wider than a real Spectrum
export const COLS = W / 8
export const H = 192
const BORDER_X = 16
const BORDER_Y = 16

export function createScreen(canvas) {
  canvas.width = W + BORDER_X * 2
  canvas.height = H + BORDER_Y * 2
  const out = canvas.getContext('2d')
  out.imageSmoothingEnabled = false

  const buffer = document.createElement('canvas')
  buffer.width = W
  buffer.height = H
  const ctx = buffer.getContext('2d')
  ctx.imageSmoothingEnabled = false

  let border = C.BLUE

  return {
    ctx,
    canvas,

    setBorder(colour) {
      border = colour
    },

    cls(paper) {
      ctx.fillStyle = paper
      ctx.fillRect(0, 0, W, H)
    },

    rect(x, y, w, h, colour) {
      ctx.fillStyle = colour
      ctx.fillRect(x, y, w, h)
    },

    // Fill whole character rows with a paper colour
    bar(row, rows, paper) {
      ctx.fillStyle = paper
      ctx.fillRect(0, row * 8, W, rows * 8)
    },

    textPx(str, x, y, ink, paper = null, scale = 1) {
      const t = clean(str)
      const size = 8 * scale
      for (let i = 0; i < t.length; i++) {
        const px = x + i * size
        if (paper) {
          ctx.fillStyle = paper
          ctx.fillRect(px, y, size, size)
        }
        ctx.drawImage(glyph(t[i], ink), px, y, size, size)
      }
    },

    text(str, col, row, ink, paper = null) {
      this.textPx(str, col * 8, row * 8, ink, paper)
    },

    centerPx(str, y, ink, paper = null, scale = 1) {
      const width = clean(str).length * 8 * scale
      this.textPx(str, Math.floor((W - width) / 2), y, ink, paper, scale)
    },

    center(str, row, ink, paper = null) {
      this.centerPx(str, row * 8, ink, paper)
    },

    present() {
      out.fillStyle = border
      out.fillRect(0, 0, canvas.width, canvas.height)
      out.drawImage(buffer, BORDER_X, BORDER_Y)
    },
  }
}
