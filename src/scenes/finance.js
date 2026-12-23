import { C } from '../screen.js'
import { money } from '../rules.js'
import { teamById } from '../season.js'

// Prize and sponsor money after each race
export function finance(game) {
  return {
    draw(s) {
      s.setBorder(C.GREEN)
      s.cls(C.BRIGHT_GREEN)
      s.center('ACCOUNTS', 0, C.BLACK)

      game.players.forEach((p, i) => {
        const inc = game.income[i]
        const top = 2 + i * 10
        const team = teamById(game, p.teamId)
        s.text(`${p.name} - ${team.name}`, 2, top, C.BLUE)
        const line = (label, value, row, ink = C.BLACK) => {
          s.text(label, 3, top + row, ink)
          s.text(money(value).padStart(12), 24, top + row, ink)
        }
        line('Prize money', inc.prize, 2)
        line('Sponsor payments', inc.retainers, 3)
        line(`Points bonus (${inc.points} pts)`, inc.bonuses, 4)
        line('Total this race', inc.total, 5, C.RED)
        line('Current Balance', p.balance, 7, C.BLUE)
      })

      s.center('Your cars have worn - check them!', 21, C.RED)
      s.bar(23, 1, C.GREEN)
      s.center('Press any key to continue', 23, C.BRIGHT_WHITE)
    },

    key() {
      game.round++
      if (game.round >= game.data.calendar.length) game.go('seasonEnd')
      else game.go('management')
    },
  }
}
