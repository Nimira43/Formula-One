import { C } from '../screen.js'
import { clean } from '../font.js'

const LIST_ROW = 2
const PER_COLUMN = 15
const CPU_DELAY = 0.45

function shuffle(list) {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function driverDraft(game) {
  const { teams, drivers } = game.data
  const pool = [...drivers].sort((a, b) =>
    clean(a.name).localeCompare(clean(b.name)),
  )
  const seats = Object.fromEntries(teams.map((t) => [t.id, []]))
  const signedTo = new Map() // driverId -> teamId
  const humanTeams = new Set(game.players.map((p) => p.teamId))
  const cpuTeams = teams.filter((t) => !humanTeams.has(t.id))

  // Original order: you pick, the computer gives every other team one driver,
  // you pick again, the computer completes the grid
  const humans = game.players.map((_, i) => ({ type: 'human', player: i }))
  const steps = [
    ...humans,
    { type: 'cpu', seats: 1 },
    ...humans,
    { type: 'cpu', seats: 2 },
  ]

  let step = -1
  let cursor = 0
  let queue = []
  let timer = 0
  let done = 0
  const log = []

  const teamName = (id) => teams.find((t) => t.id === id).name

  function sign(driver, teamId) {
    signedTo.set(driver.id, teamId)
    seats[teamId].push(driver.id)
    log.push(`${teamName(teamId)} sign ${driver.name}`)
    if (log.length > 3) log.shift()
  }

  // Weighted towards the best available, but anything can happen:
  // Hamilton might end up at Cadillac, or not drive at all
  function cpuChoice() {
    const avail = pool
      .filter((d) => !signedTo.has(d.id))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 6)
    const weights = avail.map((_, i) => 6 - i)
    let r = Math.random() * weights.reduce((a, b) => a + b, 0)
    for (let i = 0; i < avail.length; i++) {
      r -= weights[i]
      if (r <= 0) return avail[i]
    }
    return avail[0]
  }

  function advance() {
    step++
    if (step >= steps.length) {
      game.seats = seats
      done = 1.2
      return
    }
    const s = steps[step]
    if (s.type === 'cpu') {
      queue = shuffle(cpuTeams.filter((t) => seats[t.id].length < s.seats))
      timer = CPU_DELAY
    } else {
      cursor = pool.findIndex((d) => !signedTo.has(d.id))
    }
  }

  advance()

  return {
    update(dt) {
      if (done > 0) {
        done -= dt
        if (done <= 0) game.go('lineup')
        return
      }
      const s = steps[step]
      if (s.type !== 'cpu') return
      timer -= dt
      if (timer > 0) return
      if (!queue.length) return advance()
      sign(cpuChoice(), queue.shift().id)
      timer = CPU_DELAY
    },

    draw(s) {
      s.setBorder(C.BLUE)
      s.cls(C.BRIGHT_WHITE)
      s.bar(0, 2, C.BLUE)
      s.center('DRIVER SELECTION', 0, C.BRIGHT_WHITE)

      pool.forEach((d, i) => {
        const col = i < PER_COLUMN ? 2 : 22
        const row = LIST_ROW + (i % PER_COLUMN)
        const team = signedTo.get(d.id)
        const current = steps[step]
        const selected = current?.type === 'human' && i === cursor && done <= 0
        const label =
          clean(d.name).slice(0, 10).padEnd(10) +
          ' ' +
          String(Math.min(d.rating, 99)).padStart(2)
        let ink = C.BLACK
        if (team) ink = humanTeams.has(team) ? C.RED : C.BLUE
        s.text(
          label,
          col + 1,
          row,
          selected ? C.BRIGHT_WHITE : ink,
          selected ? C.BLACK : null,
        )
      })

      s.text('Driver     Rtg', 3, 1, C.BRIGHT_YELLOW, C.BLUE)
      s.text('Driver     Rtg', 23, 1, C.BRIGHT_YELLOW, C.BLUE)
      log.forEach((line, i) => s.text(line, 2, 18 + i, C.BLACK))

      s.bar(22, 2, C.BLUE)
      const current = steps[step]
      if (done > 0) {
        s.text('The grid is complete', 1, 22, C.BRIGHT_YELLOW)
      } else if (current.type === 'human') {
        const p = game.players[current.player]
        const n = seats[p.teamId].length + 1
        const d = pool[cursor]
        const where = signedTo.has(d.id) ? teamName(signedTo.get(d.id)) : 'Free'
        s.text(`${p.name}: choose driver ${n}`, 1, 22, C.BRIGHT_YELLOW)
        s.text(
          `${d.number} ${d.first} ${d.name} ${d.nat} - ${where}`.slice(0, 38),
          1,
          23,
          C.BRIGHT_WHITE,
        )
      } else {
        s.text('The other teams are signing...', 1, 22, C.BRIGHT_WHITE)
      }
    },

    key(e) {
      const current = steps[step]
      if (done > 0 || current?.type !== 'human') return
      const n = pool.length
      if (e.key === 'ArrowUp') cursor = (cursor - 1 + n) % n
      else if (e.key === 'ArrowDown') cursor = (cursor + 1) % n
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const other =
          cursor < PER_COLUMN ? cursor + PER_COLUMN : cursor - PER_COLUMN
        if (other < n) cursor = other
      } else if (e.key === 'Enter') {
        const d = pool[cursor]
        if (signedTo.has(d.id)) return
        sign(d, game.players[current.player].teamId)
        advance()
      }
    },
  }
}
