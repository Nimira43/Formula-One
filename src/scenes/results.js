import { C } from '../screen.js'
import { clean } from '../font.js'
import { formatTime } from '../sim.js'
import { finishRace } from '../championship.js'

const PAGE_ROWS = 16

function savePng(canvas, name) {
  canvas.toBlob((blob) => {
    if (!blob) return
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  })
}

// Race result, laid out like the original's cyan results screen
export function results(game) {
  const race = game.race
  finishRace(game, race)
  const { finishers, retired, dns, fastest } = game.result
  const humanTeams = new Set(game.players.map((p) => p.teamId))

  const rows = []
  finishers.forEach((e, i) => {
    const g = race.gap(e)
    let time
    if (i === 0) time = formatTime(e.total)
    else if (g.laps) time = `${g.laps} Lap${g.laps > 1 ? 's' : ''}`
    else time = formatTime(g.secs)
    rows.push({
      name: e.name,
      team: e.team.name,
      time,
      human: humanTeams.has(e.teamId),
      gapAfter: i === 0,
    })
  })
  for (const e of retired)
    rows.push({
      name: e.name,
      team: e.team.name,
      time: `RET.${e.outLap}`,
      human: humanTeams.has(e.teamId),
    })
  for (const d of dns)
    rows.push({
      name: d.driver ? clean(d.driver.name) : 'No Driver',
      team: d.team.name,
      time: 'DNS',
      human: humanTeams.has(d.teamId),
    })

  const pages = []
  for (let i = 0; i < rows.length; i += PAGE_ROWS)
    pages.push(rows.slice(i, i + PAGE_ROWS))
  let page = 0

  return {
    draw(s) {
      s.setBorder(C.BLUE)
      s.cls(C.BRIGHT_CYAN)
      s.center(`${game.season} ${race.event.title}`, 0, C.BLACK)
      s.text('Driver', 1, 2, C.BLACK)
      s.text('Team', 15, 2, C.BLACK)
      s.text('Time', 30, 2, C.BLACK)

      let row = 4
      pages[page].forEach((r) => {
        const ink = r.human ? C.RED : C.BLACK
        s.text(r.name.slice(0, 13), 1, row, ink)
        s.text(r.team.slice(0, 13), 15, row, ink)
        s.text(r.time.padStart(12), 27, row, ink)
        row += r.gapAfter ? 2 : 1
      })

      if (page === pages.length - 1 && fastest) {
        s.text('Fastest Lap', 1, 20, C.BLACK)
        s.text(fastest.name, 13, 20, C.BLACK)
        s.text(formatTime(fastest.bestLap).padStart(12), 27, 20, C.BLACK)
      }
      if (pages.length > 1)
        s.text(`Page ${page + 1}/${pages.length}`, 31, 1, C.BLUE)

      s.bar(22, 2, C.BLUE)
      s.text("Press 'T' to print out screen", 1, 22, C.BRIGHT_WHITE)
      s.text('Press any other key to continue', 1, 23, C.BRIGHT_WHITE)
    },

    key(e) {
      if (e.key === 't' || e.key === 'T') {
        savePng(game.screen.canvas, `${race.event.id}-results-${page + 1}.png`)
        return
      }
      if (page < pages.length - 1) page++
      else game.go('standings')
    },
  }
}
