import { loadData } from './store.js'
import { title } from './scenes/title.js'
import { teamSelect } from './scenes/teamSelect.js'
import { sponsorSelect } from './scenes/sponsorSelect.js'
import { driverDraft } from './scenes/driverDraft.js'
import { lineup } from './scenes/lineup.js'
import { management } from './scenes/management.js'

const SCENES = {
  title,
  teamSelect,
  sponsorSelect,
  driverDraft,
  lineup,
  management,
}

export function createGame(screen) {
  const game = {
    screen,
    data: loadData(),
    numPlayers: 1,
    players: [],
    seats: {}, // teamId -> [driverId, driverId]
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
