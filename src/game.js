import { loadData } from './store.js'
import { title } from './scenes/title.js'
import { teamSelect } from './scenes/teamSelect.js'
import { sponsorSelect } from './scenes/sponsorSelect.js'
import { driverDraft } from './scenes/driverDraft.js'
import { lineup } from './scenes/lineup.js'
import { management } from './scenes/management.js'
import { briefing } from './scenes/briefing.js'
import { race } from './scenes/race.js'

const SCENES = {
  title,
  teamSelect,
  sponsorSelect,
  driverDraft,
  lineup,
  management,
  briefing,
  race,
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
