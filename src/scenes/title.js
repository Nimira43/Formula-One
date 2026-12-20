import { C, W } from '../screen.js'
import { drawCar } from '../sprites.js'
import { SEASON, START_BALANCE } from '../rules.js'

export function title(game) {
  let t = 0
  const { teams, drivers } = game.data
  // Three random cars parading across the title screen
  const parade = [0, 1, 2].map((i) => ({
    team: teams[(i * 4) % teams.length],
    number: drivers[(i * 7) % drivers.length].number,
  }))

  return {
    update(dt) {
      t += dt
    },

    draw(s) {
      s.setBorder(C.BLUE)
      s.cls(C.BLACK)
      s.centerPx('FORMULA ONE', 20, C.BRIGHT_YELLOW, null, 2)
      s.center(`${SEASON} WORLD CHAMPIONSHIP`, 6, C.BRIGHT_WHITE)

      s.rect(0, 84, W, 1, C.WHITE)
      parade.forEach((car, i) => {
        const lap = W + 40
        const x = (((((i * lap) / 3 - t * 60) % lap) + lap) % lap) - 40
        drawCar(s.ctx, x, 70, car.team, car.number)
      })

      s.center('How many players?', 14, C.BRIGHT_WHITE)
      const flash = Math.floor(t / 0.32) % 2 === 0
      s.center(
        'Press 1 or 2',
        16,
        flash ? C.BLACK : C.BRIGHT_YELLOW,
        flash ? C.BRIGHT_YELLOW : C.BLACK,
      )

      s.center("After CRL's Formula One (1985)", 21, C.CYAN)
      s.center('G.B. Munday & B.P. Wheelhouse', 22, C.CYAN)
    },

    key(e) {
      if (e.key !== '1' && e.key !== '2') return
      game.numPlayers = Number(e.key)
      game.players = Array.from({ length: game.numPlayers }, () => ({
        name: '',
        teamId: null,
        sponsors: [],
        balance: START_BALANCE,
      }))
      game.go('teamSelect')
    },
  }
}
