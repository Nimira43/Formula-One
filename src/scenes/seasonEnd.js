import { C } from '../screen.js'
import { clean } from '../font.js'
import {
  sortedDrivers,
  sortedTeams,
  teamOf,
  emptyStandings,
} from '../championship.js'
import { teamById } from '../season.js'

export function seasonEnd(game) {
  const champ = sortedDrivers(game)[0]
  const champTeam = teamById(
    game,
    teamOf(game, champ.id) ?? game.data.teams[0].id,
  )
  const constructor = sortedTeams(game)[0]
  const humanDrivers = new Set(
    game.players.flatMap((p) => game.cars[p.teamId].map((c) => c.driverId)),
  )
  const winners = game.players.filter(
    (p) =>
      p.teamId === constructor.id ||
      (humanDrivers.has(champ.id) && p.teamId === champTeam.id),
  )
  let t = 0

  return {
    update(dt) {
      t += dt
    },

    draw(s) {
      s.setBorder(C.BLACK)
      s.cls(C.BLACK)
      s.centerPx(`${game.season} SEASON OVER`, 12, C.BRIGHT_YELLOW, null, 2)
      s.center("Drivers' World Champion", 6, C.BRIGHT_WHITE)
      s.center(
        `${clean(champ.first)} ${clean(champ.name)} - ${champTeam.name}`,
        8,
        C.BRIGHT_CYAN,
      )
      s.center("Constructors' Champion", 11, C.BRIGHT_WHITE)
      s.center(constructor.name, 13, C.BRIGHT_CYAN)

      winners.forEach((p, i) => {
        const flash = Math.floor(t / 0.32) % 2 === 0
        s.center(
          `Congratulations ${p.name}!`,
          16 + i * 2,
          flash ? C.BRIGHT_YELLOW : C.BRIGHT_RED,
        )
      })

      s.center(
        `Press any key for the ${game.season + 1} season`,
        22,
        C.BRIGHT_WHITE,
      )
    },

    key() {
      game.season++
      game.round = 0
      game.standings = emptyStandings()
      game.go('management')
    },
  }
}
