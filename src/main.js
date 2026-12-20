import './style.css'
import { createScreen } from './screen.js'
import { createGame } from './game.js'
import { bindInput } from './input.js'

const canvas = document.getElementById('screen')
const screen = createScreen(canvas)
const game = createGame(screen)
bindInput((e) => game.key(e))

// Scale to fill most of the window; pixelated rendering keeps the pixels crisp
function fit() {
  const scale =
    0.96 * Math.min(innerWidth / canvas.width, innerHeight / canvas.height)
  canvas.style.width = Math.floor(canvas.width * scale) + 'px'
  canvas.style.height = Math.floor(canvas.height * scale) + 'px'
}
addEventListener('resize', fit)
fit()

let last = performance.now()
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.1)
  last = now
  game.update(dt)
  game.draw()
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)

// Handy for poking at things from the console
window.game = game
