import { C } from '../screen.js'
import { clean } from '../font.js'
import { SEASON } from '../rules.js'
import { initSeason } from '../season.js'

export function lineup(game) {
  const { teams, drivers } = game.data
  const humanTeams = new Set(game.players.map((p) => p.teamId))
  const surname = (id) =>
    clean(drivers.find((d) => d.id === id).name).slice(0, 10)

  return {
    draw(s) {
      s.setBorder(C.BLUE)
      s.cls(C.CYAN)
      s.bar(0, 1, C.BLUE)
      s.center(`${SEASON} LINE-UP`, 0, C.BRIGHT_WHITE)

      teams.forEach((team, i) => {
        const row = 2 + i * 2
        const ink = humanTeams.has(team.id) ? C.RED : C.BLACK
        const [a, b] = game.seats[team.id]
        s.text(team.name.slice(0, 12), 2, row, ink)
        s.text(surname(a), 17, row, ink)
        s.text(surname(b), 28, row, ink)
      })

      s.bar(23, 1, C.BLUE)
      s.center('Press any key to continue', 23, C.BRIGHT_WHITE)
    },

    key() {
      initSeason(game)
      game.go('management')
    },
  }
}
