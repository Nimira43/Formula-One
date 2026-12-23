import { loadData } from './store.js'
import { title } from './scenes/title.js'
import { teamSelect } from './scenes/teamSelect.js'
import { sponsorSelect } from './scenes/sponsorSelect.js'
import { driverDraft } from './scenes/driverDraft.js'
import { lineup } from './scenes/lineup.js'
import { management } from './scenes/management.js'
import { briefing } from './scenes/briefing.js'
import { race } from './scenes/race.js'
import { weatherReport } from './scenes/weatherReport.js'
import { editor } from './scenes/editor.js'
import { pitstop } from './scenes/pitstop.js'
import { results } from './scenes/results.js'
import { standings } from './scenes/standings.js'
import { finance } from './scenes/finance.js'
import { seasonEnd } from './scenes/seasonEnd.js'
import { SEASON } from './rules.js'

const SCENES = {
  title,
  teamSelect,
  sponsorSelect,
  driverDraft,
  lineup,
  management,
  weatherReport,
  editor,
  briefing,
  race,
  pitstop,
  results,
  standings,
  finance,
  seasonEnd,
}

export function createGame(screen) {
  const game = {
    screen,
    data: loadData(),
    numPlayers: 1,
    players: [],
    seats: {}, // teamId -> [driverId, driverId]
    cars: {}, // teamId -> [{ driverId, power, car, crew }, ...]
    round: 0,
    season: SEASON,
    standings: { drivers: {}, teams: {} },
    scene: null,

    go(name, params = {}) {
      this.scene = SCENES[name](this, params)
    },

    key(e) {
      this.scene?.key?.(e)
    },

    update(dt) {
      this.scene?.update?.(dt)
    },

    draw() {
      this.scene.draw(screen)
      screen.present()
    },
  }
  game.go('title')
  return game
}
