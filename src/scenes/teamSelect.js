import { C, W } from '../screen.js'
import { drawCar } from '../sprites.js'
import { editText } from '../input.js'

const TOP = 14
const SPACING = 14
const NAME_MAX = 10

export function teamSelect(game) {
  const { teams, drivers } = game.data
  let player = 0
  let mode = 'name' // 'name' then 'team'
  let cursor = 0
  let t = 0

  // Show each team with the number of a driver for colour, as the original did
  const showNumber = (i) => drivers[i % drivers.length].number

  const ownerOf = (teamId) => game.players.find((p) => p.teamId === teamId)

  function nextFree(from, step) {
    for (let n = 1; n <= teams.length; n++) {
      const i = (from + step * n + teams.length * n) % teams.length
      if (!ownerOf(teams[i].id)) return i
    }
    return from
  }

  return {
    update(dt) {
      t += dt
    },

    draw(s) {
      s.setBorder(C.BRIGHT_WHITE)
      s.cls(C.BRIGHT_WHITE)
      s.centerPx('TEAM SELECTION', 2, C.BLACK)

      teams.forEach((team, i) => {
        const y = TOP + i * SPACING
        const owner = ownerOf(team.id)
        const selected = mode === 'team' && i === cursor
        const label = owner ? `${team.name} - ${owner.name}` : team.name
        s.textPx(
          label,
          8,
          y + 2,
          selected ? C.BRIGHT_WHITE : owner ? C.RED : C.BLACK,
          selected ? C.BLACK : null,
        )
        s.rect(8, y + 12, W - 16, 1, C.BLACK)
        const pale = team.colour === 'BRIGHT_WHITE' || team.colour === 'WHITE'
        drawCar(s.ctx, W - 56, y, team, showNumber(i), pale)
      })

      const p = game.players[player]
      if (mode === 'name') {
        s.textPx(`Player ${player + 1} enter name, please`, 8, 172, C.BLACK)
        const cursorOn = Math.floor(t / 0.32) % 2 === 0
        s.textPx(p.name, 8, 182, C.BLACK)
        if (cursorOn) s.rect(8 + p.name.length * 8, 182, 8, 8, C.BLACK)
      } else {
        s.textPx(`${p.name}, choose your team`, 8, 172, C.BLACK)
        s.textPx('Up/Down then ENTER', 8, 182, C.BLUE)
      }
    },

    key(e) {
      const p = game.players[player]
      if (mode === 'name') {
        if (e.key === 'Enter' && p.name.trim()) {
          p.name = p.name.trim()
          mode = 'team'
          if (ownerOf(teams[cursor].id)) cursor = nextFree(cursor, 1)
          return
        }
        p.name = editText(p.name, e, NAME_MAX)
        return
      }
      if (e.key === 'ArrowUp') cursor = nextFree(cursor, -1)
      else if (e.key === 'ArrowDown') cursor = nextFree(cursor, 1)
      else if (e.key === 'Escape') mode = 'name'
      else if (e.key === 'Enter') {
        p.teamId = teams[cursor].id
        player++
        if (player >= game.players.length) game.go('sponsorSelect')
        else {
          mode = 'name'
          cursor = nextFree(cursor, 1)
        }
      }
    },
  }
}
