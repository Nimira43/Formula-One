import { C } from '../screen.js'
import { clean } from '../font.js'
import { lapsFor } from '../rules.js'
import { qualify, driverById, teamById } from '../season.js'

// Race details and the computer-worked-out starting grid
export function briefing(game) {
  const race = game.data.calendar[game.round]
  const { grid, dns } = qualify(game)
  game.grid = grid
  game.dns = dns
  const humanTeams = new Set(game.players.map((p) => p.teamId))
  const name = (entry) =>
    clean(driverById(game, entry.car.driverId)?.name ?? 'No Driver')

  return {
    draw(s) {
      s.setBorder(C.BLUE)
      s.cls(C.BRIGHT_CYAN)
      s.bar(0, 1, C.BLUE)
      s.center(
        `Round ${game.round + 1} of ${game.data.calendar.length}`,
        0,
        C.BRIGHT_WHITE,
      )
      s.center(race.title, 2, C.BLACK)
      s.center(`${race.circuit} - ${race.date}`, 3, C.BLUE)
      s.center(`${lapsFor(race)} Laps`, 4, C.BLACK)
      s.center('STARTING GRID', 6, C.RED)

      grid.forEach((entry, i) => {
        const left = i % 2 === 0
        const x = left ? 8 : 168
        const y = (8 + Math.floor(i / 2)) * 8 + (left ? 0 : 4)
        const team = teamById(game, entry.teamId)
        const ink = humanTeams.has(entry.teamId) ? C.RED : C.BLACK
        s.textPx(String(i + 1).padStart(2), x, y, ink)
        s.rect(x + 20, y + 1, 8, 6, C.BLACK)
        s.rect(x + 21, y + 2, 6, 4, C[team.colour])
        s.textPx(name(entry).slice(0, 14), x + 32, y, ink)
      })

      if (dns.length) {
        const list = dns.map(name).join(', ')
        s.text(`DNS: ${list}`.slice(0, 38), 1, 20, C.RED)
      }

      s.bar(22, 2, C.BLUE)
      s.center('Press any key to start the race', 22, C.BRIGHT_WHITE)
    },

    key() {
      game.go('race')
    },
  }
}
