import { C } from '../screen.js'
import { money } from '../rules.js'

// Placeholder until the car set-up screen is built next session
export function management(game) {
  const { teams, sponsors } = game.data

  return {
    draw(s) {
      s.setBorder(C.YELLOW)
      s.cls(C.BRIGHT_YELLOW)
      s.center('CAR SET-UP', 1, C.BLACK)
      game.players.forEach((p, i) => {
        const team = teams.find((t) => t.id === p.teamId)
        const row = 4 + i * 7
        s.text(`${p.name} - ${team.name}`, 2, row, C.BLUE)
        s.text(`Balance  ${money(p.balance)}`, 2, row + 2, C.BLACK)
        const names = p.sponsors.map(
          (id) => sponsors.find((sp) => sp.id === id).name,
        )
        s.text(`Sponsors ${names.join(', ')}`, 2, row + 3, C.BLACK)
      })
      s.center('Coming next session', 20, C.RED)
      s.center('Press any key for title', 22, C.BLACK)
    },

    key() {
      game.go('title')
    },
  }
}
