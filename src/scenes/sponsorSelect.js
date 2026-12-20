import { C, W } from '../screen.js'
import { money } from '../rules.js'

const LIST_ROW = 6
const PICKS = 2

export function sponsorSelect(game) {
  const { sponsors, teams } = game.data
  let player = 0
  let cursor = 0
  let pause = 0

  const takenBy = (id) => game.players.find((p) => p.sponsors.includes(id))

  return {
    update(dt) {
      if (pause <= 0) return
      pause -= dt
      if (pause > 0) return
      player++
      cursor = 0
      if (player >= game.players.length) game.go('driverDraft')
    },

    draw(s) {
      const p = game.players[Math.min(player, game.players.length - 1)]
      const team = teams.find((tm) => tm.id === p.teamId)
      s.setBorder(C.BLUE)
      s.cls(C.BRIGHT_WHITE)
      s.bar(0, 1, C.BLUE)
      s.center('SPONSORSHIP', 0, C.BRIGHT_WHITE)
      s.text(`${p.name} - ${team.name}`, 2, 2, C.BLACK)
      s.text('Choose two sponsors', 2, 3, C.BLUE)

      s.text('Sponsor', 2, 5, C.RED)
      s.text('Per race', 21, 5, C.RED)
      s.text('Per pt', 32, 5, C.RED)

      sponsors.forEach((sp, i) => {
        const row = LIST_ROW + i
        const owner = takenBy(sp.id)
        const mine = owner === p
        const selected = i === cursor && pause <= 0
        const ink = selected
          ? C.BRIGHT_WHITE
          : owner && !mine
            ? C.CYAN
            : C.BLACK
        const paper = selected ? C.BLACK : null
        if (selected) s.rect(16, row * 8, W - 32, 8, C.BLACK)
        if (mine) s.text('*', 1, row, C.RED)
        s.text(sp.name.padEnd(16).slice(0, 16), 2, row, ink, paper)
        s.text(money(sp.perRace).padStart(8), 21, row, ink, paper)
        s.text(money(sp.perPoint).padStart(7), 31, row, ink, paper)
      })

      s.bar(20, 4, C.BLUE)
      const signed = p.sponsors
        .map((id) => sponsors.find((sp) => sp.id === id).name)
        .join(' & ')
      s.text(`Signed: ${signed || '-'}`, 2, 21, C.BRIGHT_WHITE)
      s.text(
        pause > 0 ? 'Deals done!' : 'ENTER sign  DELETE undo',
        2,
        22,
        C.BRIGHT_YELLOW,
      )
    },

    key(e) {
      if (pause > 0) return
      const p = game.players[player]
      if (e.key === 'ArrowUp')
        cursor = (cursor - 1 + sponsors.length) % sponsors.length
      else if (e.key === 'ArrowDown') cursor = (cursor + 1) % sponsors.length
      else if (e.key === 'Backspace' || e.key === 'Delete') p.sponsors.pop()
      else if (e.key === 'Enter') {
        const id = sponsors[cursor].id
        if (takenBy(id)) return
        p.sponsors.push(id)
        if (p.sponsors.length === PICKS) pause = 1
      }
    },
  }
}
