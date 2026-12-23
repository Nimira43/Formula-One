import { C, W } from '../screen.js'
import { drawCar } from '../sprites.js'
import { SEASON, START_BALANCE } from '../rules.js'
import { loadData, loadGame, saveSummary } from '../store.js'

export function title(game) {
  let t = 0
  const { teams, drivers } = game.data
  const saved = saveSummary()
  // Three random cars parading across the title screen
  const parade = [0, 1, 2].map((i) => ({
    team: teams[(i * 4) % teams.length],
    number: drivers[(i * 7) % drivers.length].number,
  }))

  function newGame(players) {
    game.data = loadData() // fresh 2027 data, including any editor changes
    game.season = SEASON
    game.forecast = null
    game.numPlayers = players
    game.players = Array.from({ length: players }, () => ({
      name: '',
      teamId: null,
      sponsors: [],
      balance: START_BALANCE,
    }))
    game.go('teamSelect')
  }

  function continueGame() {
    const save = loadGame()
    if (!save) return
    Object.assign(game, save)
    game.forecast = null
    game.go('management')
  }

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

      const flash = Math.floor(t / 0.32) % 2 === 0
      s.text('New game: how many players?', 2, 12, C.BRIGHT_WHITE)
      s.text(
        'Press 1 or 2',
        2,
        13,
        flash ? C.BLACK : C.BRIGHT_YELLOW,
        flash ? C.BRIGHT_YELLOW : C.BLACK,
      )
      if (saved) {
        s.text(
          `C - Continue: ${saved.season}, Round ${saved.round}`,
          2,
          15,
          C.BRIGHT_GREEN,
        )
        s.text(saved.title, 6, 16, C.GREEN)
        s.text('(a new game replaces your saved season)', 0, 17, C.RED)
      }
      s.text('E - Editor: teams and drivers', 2, 19, C.BRIGHT_CYAN)

      s.center("After CRL's Formula One (1985)", 21, C.CYAN)
      s.center('G.B. Munday & B.P. Wheelhouse', 22, C.CYAN)
    },

    key(e) {
      const k = e.key.toLowerCase()
      if (k === '1' || k === '2') newGame(Number(k))
      else if (k === 'c' && saved) continueGame()
      else if (k === 'e') game.go('editor')
    },
  }
}
