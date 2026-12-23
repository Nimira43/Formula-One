import { C } from '../screen.js'
import { clean } from '../font.js'
import { sortedDrivers, sortedTeams, teamOf } from '../championship.js'

// Drivers' and Constructors' Championship tables
export function standings(game) {
  const humanTeams = new Set(game.players.map((p) => p.teamId))
  const humanDrivers = new Set(
    game.players.flatMap((p) => game.cars[p.teamId].map((c) => c.driverId)),
  )
  const drivers = sortedDrivers(game)
  const teams = sortedTeams(game)
  const total = game.data.calendar.length
  let page = 0

  return {
    draw(s) {
      s.setBorder(C.BLUE)
      s.cls(C.BRIGHT_WHITE)
      s.bar(0, 1, C.BLUE)
      s.center(`After round ${game.round + 1} of ${total}`, 0, C.BRIGHT_WHITE)

      if (page === 0) {
        s.center("DRIVERS' CHAMPIONSHIP", 2, C.RED)
        drivers.slice(0, 30).forEach((d, i) => {
          const col = i < 15 ? 1 : 21
          const row = 4 + (i % 15)
          const ink = humanDrivers.has(d.id) ? C.RED : C.BLACK
          const line =
            String(i + 1).padStart(2) +
            ' ' +
            clean(d.name).slice(0, 10).padEnd(10) +
            String(game.standings.drivers[d.id]).padStart(4)
          s.text(line, col, row, ink)
        })
      } else {
        s.center("CONSTRUCTORS' CHAMPIONSHIP", 2, C.RED)
        teams.forEach((t, i) => {
          const ink = humanTeams.has(t.id) ? C.RED : C.BLACK
          const pts = game.standings.teams[t.id] ?? 0
          s.text(String(i + 1).padStart(2), 6, 4 + i * 1.5, ink)
          s.text(t.name, 10, 4 + i * 1.5, ink)
          s.text(String(pts).padStart(4), 28, 4 + i * 1.5, ink)
        })
      }

      s.bar(23, 1, C.BLUE)
      s.center('Press any key to continue', 23, C.BRIGHT_WHITE)
    },

    key() {
      if (page === 0) page = 1
      else game.go('finance')
    },
  }
}

export { teamOf }
