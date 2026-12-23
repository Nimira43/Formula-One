import { C, W } from '../screen.js'
import { clean } from '../font.js'
import { drawCar } from '../sprites.js'
import { editText } from '../input.js'
import { loadData, saveData, resetData, loadGame } from '../store.js'

const COLOURS = Object.keys(C).filter((k) => k !== 'GREY')

const TEAM_FIELDS = [
  { key: 'name', label: 'Name', type: 'text', max: 12 },
  { key: 'engine', label: 'Engine', type: 'text', max: 13 },
  { key: 'colour', label: 'Colour', type: 'colour' },
  { key: 'trim', label: 'Trim', type: 'colour' },
  { key: 'power', label: 'Power %', type: 'number', min: 0, max: 100 },
  { key: 'car', label: 'Car %', type: 'number', min: 0, max: 100 },
  { key: 'crew', label: 'Crew %', type: 'number', min: 0, max: 100 },
]

const DRIVER_FIELDS = [
  { key: 'first', label: 'First name', type: 'text', max: 12 },
  { key: 'name', label: 'Surname', type: 'text', max: 12 },
  { key: 'number', label: 'Car number', type: 'number', min: 1, max: 99 },
  { key: 'nat', label: 'Nationality', type: 'text', max: 3, upper: true },
  { key: 'rating', label: 'Rating', type: 'number', min: 30, max: 99 },
]

const MENU = ['Teams', 'Drivers', 'Reset to 2027 defaults', 'Back to title']

// Edit the teams and drivers used for new games
export function editor(game) {
  let data = loadData()
  const hasSave = Boolean(loadGame())
  let view = 'menu' // menu | teams | team | drivers | driver | reset
  let menuCursor = 0
  let cursor = 0
  let listCursor = 0
  let item = null
  let typing = null // text being typed into the current field
  let message = ''
  let messageTime = 0
  let t = 0

  const fields = () => (view === 'team' ? TEAM_FIELDS : DRIVER_FIELDS)

  function say(text) {
    message = text
    messageTime = 2.5
  }

  function save() {
    saveData(data)
  }

  function setNumber(field, value) {
    const v = Math.max(field.min, Math.min(field.max, value))
    if (view === 'driver' && field.key === 'number') {
      const clash = data.drivers.find((d) => d !== item && d.number === v)
      if (clash) return say(`No. ${v} belongs to ${clean(clash.name)}`)
    }
    item[field.key] = v
    save()
  }

  function drawMenu(s) {
    s.center('EDITOR', 2, C.BRIGHT_YELLOW)
    MENU.forEach((label, i) => {
      const sel = i === menuCursor
      if (sel) s.rect(64, (6 + i * 2) * 8, W - 128, 8, C.BRIGHT_CYAN)
      s.center(label, 6 + i * 2, sel ? C.BLACK : C.BRIGHT_WHITE)
    })
    s.center('Changes apply to new games', 16, C.CYAN)
    if (hasSave) s.center('(your saved season keeps its own)', 17, C.CYAN)
  }

  function drawTeams(s) {
    s.center('TEAMS', 0, C.BRIGHT_YELLOW)
    data.teams.forEach((team, i) => {
      const row = 2 + i * 1.6
      const sel = i === listCursor
      if (sel) s.rect(8, row * 8 - 2, W - 16, 12, C.BLUE)
      s.textPx(team.name, 16, row * 8, C.BRIGHT_WHITE)
      s.textPx(team.engine, 136, row * 8, C.CYAN)
      s.rect(271, row * 8 - 1, 28, 10, C.WHITE)
      s.rect(272, row * 8, 12, 8, C[team.colour])
      s.rect(286, row * 8, 12, 8, C[team.trim])
    })
  }

  function drawDrivers(s) {
    s.center('DRIVERS', 0, C.BRIGHT_YELLOW)
    data.drivers.forEach((d, i) => {
      const col = i < 15 ? 1 : 21
      const row = 2 + (i % 15)
      const sel = i === listCursor
      const label =
        String(d.number).padStart(2) +
        ' ' +
        clean(d.name).slice(0, 12).padEnd(12) +
        String(d.rating).padStart(3)
      s.text(
        label,
        col,
        row,
        sel ? C.BLACK : C.BRIGHT_WHITE,
        sel ? C.BRIGHT_CYAN : null,
      )
    })
  }

  function drawFields(s) {
    const isTeam = view === 'team'
    const title = isTeam
      ? item.name
      : `${clean(item.first)} ${clean(item.name)}`
    s.center(title.toUpperCase(), 0, C.BRIGHT_YELLOW)
    fields().forEach((f, i) => {
      const row = 3 + i * 2
      const sel = i === cursor
      s.text(f.label, 2, row, sel ? C.BRIGHT_YELLOW : C.CYAN)
      let value = String(item[f.key])
      if (f.type === 'colour')
        value = item[f.key].replace('_', ' ').toLowerCase()
      if (sel && typing != null) {
        value = typing
        if (Math.floor(t / 0.32) % 2 === 0)
          s.rect((16 + value.length) * 8, row * 8, 8, 8, C.BRIGHT_WHITE)
      }
      s.text(value, 16, row, C.BRIGHT_WHITE, sel ? C.BLUE : null)
      if (f.type === 'colour') {
        s.rect(30 * 8 - 1, row * 8 - 1, 26, 10, C.WHITE)
        s.rect(30 * 8, row * 8, 24, 8, C[item[f.key]])
      }
    })
    if (isTeam) {
      const number = data.drivers[data.teams.indexOf(item) * 2]?.number ?? 1
      s.rect(0, 132, W, 40, C.GREY)
      drawCar(s.ctx, W / 2 - 40, 140, item, number, item.colour === 'BLACK', 2)
    }
  }

  function help() {
    if (view === 'menu') return 'Up/Down then ENTER'
    if (view === 'teams' || view === 'drivers')
      return 'Arrows then ENTER   ESC back'
    if (view === 'reset') return 'Y - reset everything   N - cancel'
    if (typing != null) return 'Type, ENTER to keep, ESC to cancel'
    const f = fields()[cursor]
    if (f.type === 'text') return 'ENTER to type   ESC back'
    if (f.type === 'colour') return 'Left/Right change colour   ESC back'
    return 'L/R +/-1  SHIFT +/-10  ENTER type'
  }

  return {
    update(dt) {
      t += dt
      if (messageTime > 0) messageTime -= dt
    },

    draw(s) {
      s.setBorder(C.MAGENTA)
      s.cls(C.BLACK)
      if (view === 'menu') drawMenu(s)
      else if (view === 'teams') drawTeams(s)
      else if (view === 'drivers') drawDrivers(s)
      else if (view === 'reset') {
        s.center('Reset all teams and drivers', 9, C.BRIGHT_WHITE)
        s.center('to the 2027 defaults?', 10, C.BRIGHT_WHITE)
      } else drawFields(s)

      s.bar(22, 2, C.MAGENTA)
      if (messageTime > 0) s.text(message, 1, 22, C.BRIGHT_YELLOW)
      s.text(help(), 1, 23, C.BRIGHT_WHITE)
    },

    key(e) {
      // Typing into a text or number field
      if (typing != null) {
        const f = fields()[cursor]
        if (e.key === 'Escape') typing = null
        else if (e.key === 'Enter') {
          if (f.type === 'number') {
            const n = parseInt(typing, 10)
            if (!Number.isNaN(n)) setNumber(f, n)
          } else if (typing.trim()) {
            item[f.key] = f.upper ? typing.trim().toUpperCase() : typing.trim()
            save()
          }
          typing = null
        } else if (f.type === 'number') {
          if (e.key === 'Backspace') typing = typing.slice(0, -1)
          else if (/^[0-9]$/.test(e.key) && typing.length < 3) typing += e.key
        } else {
          typing = editText(typing, e, f.max)
          if (f.upper) typing = typing.toUpperCase()
        }
        return
      }

      if (view === 'menu') {
        if (e.key === 'ArrowUp')
          menuCursor = (menuCursor - 1 + MENU.length) % MENU.length
        else if (e.key === 'ArrowDown')
          menuCursor = (menuCursor + 1) % MENU.length
        else if (e.key === 'Escape') game.go('title')
        else if (e.key === 'Enter') {
          listCursor = 0
          if (menuCursor === 0) view = 'teams'
          else if (menuCursor === 1) view = 'drivers'
          else if (menuCursor === 2) view = 'reset'
          else {
            game.data = loadData()
            game.go('title')
          }
        }
        return
      }

      if (view === 'reset') {
        const k = e.key.toLowerCase()
        if (k === 'y') {
          data = resetData()
          say('Back to the 2027 defaults')
          view = 'menu'
        } else if (k === 'n' || e.key === 'Escape') view = 'menu'
        return
      }

      if (view === 'teams' || view === 'drivers') {
        const list = view === 'teams' ? data.teams : data.drivers
        const n = list.length
        if (e.key === 'ArrowUp') listCursor = (listCursor - 1 + n) % n
        else if (e.key === 'ArrowDown') listCursor = (listCursor + 1) % n
        else if (
          view === 'drivers' &&
          (e.key === 'ArrowLeft' || e.key === 'ArrowRight')
        ) {
          const other = listCursor < 15 ? listCursor + 15 : listCursor - 15
          if (other < n) listCursor = other
        } else if (e.key === 'Escape') view = 'menu'
        else if (e.key === 'Enter') {
          item = list[listCursor]
          cursor = 0
          view = view === 'teams' ? 'team' : 'driver'
        }
        return
      }

      // Editing one team or driver
      const fs = fields()
      const f = fs[cursor]
      if (e.key === 'ArrowUp') cursor = (cursor - 1 + fs.length) % fs.length
      else if (e.key === 'ArrowDown') cursor = (cursor + 1) % fs.length
      else if (e.key === 'Escape') view = view === 'team' ? 'teams' : 'drivers'
      else if (e.key === 'Enter')
        typing =
          f.type === 'colour'
            ? null
            : String(f.type === 'number' ? '' : item[f.key])
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const dir = e.key === 'ArrowLeft' ? -1 : 1
        if (f.type === 'colour') {
          const i = COLOURS.indexOf(item[f.key])
          item[f.key] = COLOURS[(i + dir + COLOURS.length) % COLOURS.length]
          save()
        } else if (f.type === 'number') {
          setNumber(f, item[f.key] + dir * (e.shiftKey ? 10 : 1))
        }
      }
    },
  }
}
