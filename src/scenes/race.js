import { C } from '../screen.js'

// Placeholder until the race screen is built
export function race(game) {
  return {
    draw(s) {
      s.setBorder(C.BLACK)
      s.cls(C.BLACK)
      s.center('LIGHTS OUT!', 10, C.BRIGHT_RED)
      s.center('Race screen coming next session', 12, C.BRIGHT_WHITE)
      s.center('Press any key for the set-up screen', 14, C.CYAN)
    },

    key() {
      game.go('management')
    },
  }
}
