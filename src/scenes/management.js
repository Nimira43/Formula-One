import { C, W } from '../screen.js'
import { clean } from '../font.js'
import { saveGame } from '../store.js'
import { money, lapsFor, MIN_RACEWORTHY, NEW_COMPONENT_COST } from '../rules.js'
import {
  driverById,
  teamById,
  driverRating,
  efficiency,
  raceWorthy,
  buyNew,
  improve,
  freeDrivers,
} from '../season.js'

const ROWS = ['driver', 'power', 'car', 'crew']
const LABELS = { driver: 'Driver', power: 'Power', car: 'Car', crew: 'Crew' }
const BAR_X = 72
const BAR_W = 34 * 8 - 6 - BAR_X
const AMOUNT_MAX = 5 // digits, in £'000

// The car set-up screen: four bars per car, spend money to raise them
export function management(game, { player = 0 } = {}) {
  // Autosave at the start of every set-up, so a refresh can't lose the season
  if (player === 0) saveGame(game)
  const p = game.players[player]
  const team = teamById(game, p.teamId)
  const cars = game.cars[p.teamId]
  const race = game.data.calendar[game.round]
  // What each car had on arrival, so this visit's spending shows in green
  const before = cars.map((c) => ({ ...c }))

  let cursor = 1
  let mode = 'select' // 'select' | 'choose' | 'amount' | 'hire'
  let action = 'new' // 'new' (B) or 'improve' (I)
  let amount = ''
  let hireCursor = 0
  let message = ''
  let messageTime = 0
  let t = 0

  const carIndex = () => Math.floor(cursor / ROWS.length)
  const stat = () => ROWS[cursor % ROWS.length]

  function say(text) {
    message = text
    messageTime = 2.5
  }

  function drawBar(s, row, value, baseline) {
    const y = row * 8 + 1
    const px = (v) => Math.round((v / 100) * BAR_W)
    const red = Math.min(value, MIN_RACEWORTHY)
    s.rect(BAR_X, y, px(Math.min(value, baseline)), 6, C.BLUE)
    if (value > baseline)
      s.rect(BAR_X + px(baseline), y, px(value) - px(baseline), 6, C.GREEN)
    s.rect(BAR_X, y, px(red), 6, C.RED)
    s.text(String(value).padStart(3) + '%', 34, row, C.BLACK)
  }

  function drawCarBlock(s, index, top) {
    const car = cars[index]
    const driver = car.driverId ? driverById(game, car.driverId) : null
    const number = driver ? String(driver.number) : '--'
    s.text(`Car No: ${number}`, 1, top, C.BRIGHT_WHITE, C.BLUE)
    s.text(driver ? clean(driver.name) : 'No Driver', 13, top, C.BLACK)

    ROWS.forEach((key, i) => {
      const row = top + 1 + i
      const here = cursor === index * ROWS.length + i && mode !== 'hire'
      if (here) s.text('>', 1, row, C.RED)
      s.text(LABELS[key], 2, row, here ? C.RED : C.BLACK)
      if (key === 'driver') drawBar(s, row, driverRating(game, car), 101)
      else drawBar(s, row, car[key], before[index][key])
    })

    s.text(`Overall Efficiency: ${efficiency(game, car)}%`, 2, top + 5, C.BLACK)
    if (!raceWorthy(car)) s.text('Car not race-worthy', 2, top + 6, C.RED)
  }

  function drawHire(s) {
    const list = freeDrivers(game)
    s.rect(8, 16, W - 16, 8 * (list.length + 4), C.BLACK)
    s.text('Free drivers  ENTER hire  ESC back', 2, 3, C.BRIGHT_YELLOW)
    list.forEach((d, i) => {
      const sel = i === hireCursor
      const label =
        clean(`${d.first} ${d.name}`).padEnd(24).slice(0, 24) +
        String(d.rating).padStart(3)
      s.text(
        label,
        4,
        5 + i,
        sel ? C.BLACK : C.BRIGHT_WHITE,
        sel ? C.BRIGHT_YELLOW : null,
      )
    })
  }

  function leave() {
    if (player + 1 < game.players.length)
      game.go('management', { player: player + 1 })
    else game.go('weatherReport')
  }

  return {
    update(dt) {
      t += dt
      if (messageTime > 0) messageTime -= dt
    },

    draw(s) {
      s.setBorder(C.YELLOW)
      s.cls(C.BRIGHT_YELLOW)
      const who = game.players.length > 1 ? ` (${p.name})` : ''
      s.center(team.name + who, 0, C.BLACK)

      drawCarBlock(s, 0, 2)
      drawCarBlock(s, 1, 10)

      s.text(`Current Balance - ${money(p.balance)}`, 1, 18, C.BLACK)
      s.text(
        `Next: ${race.title}, ${lapsFor(race)} laps`.slice(0, 39),
        1,
        19,
        C.BLUE,
      )

      if (mode === 'choose') {
        s.text('B - Buy new   I - Improve   ESC', 1, 21, C.BLACK)
      } else if (mode === 'amount') {
        const on = Math.floor(t / 0.32) % 2 === 0
        s.text(`ENTER Amount in £'000: ${amount}`, 1, 21, C.BLACK)
        if (on) s.rect((24 + amount.length) * 8, 21 * 8, 8, 8, C.BLACK)
      } else if (messageTime > 0) {
        s.text(message, 1, 21, C.RED)
      } else if (stat() !== 'driver') {
        s.text(
          `${money(NEW_COMPONENT_COST)} buys a new 100% ${LABELS[stat()]}`,
          1,
          21,
          C.BLACK,
        )
      }

      s.bar(22, 2, C.BLUE)
      s.text('Up/Down select   ENTER buy/hire', 1, 22, C.BRIGHT_WHITE)
      s.text('R - go to the race', 1, 23, C.BRIGHT_YELLOW)

      if (mode === 'hire') drawHire(s)
    },

    key(e) {
      if (mode === 'hire') {
        const list = freeDrivers(game)
        if (e.key === 'Escape') mode = 'select'
        else if (e.key === 'ArrowUp')
          hireCursor = (hireCursor - 1 + list.length) % list.length
        else if (e.key === 'ArrowDown')
          hireCursor = (hireCursor + 1) % list.length
        else if (e.key === 'Enter' && list.length) {
          cars[carIndex()].driverId = list[hireCursor].id
          saveGame(game)
          say(`${clean(list[hireCursor].name)} signed`)
          mode = 'select'
        }
        return
      }

      if (mode === 'amount') {
        if (e.key === 'Escape') mode = 'select'
        else if (e.key === 'Backspace') amount = amount.slice(0, -1)
        else if (/^[0-9]$/.test(e.key) && amount.length < AMOUNT_MAX)
          amount += e.key
        else if (e.key === 'Enter') {
          mode = 'select'
          const budget = Number(amount || 0) * 1000
          if (!budget) return
          if (budget > p.balance) return say('Not enough money')
          const car = cars[carIndex()]
          const label = LABELS[stat()]
          p.balance -= budget
          if (action === 'new') {
            const value = buyNew(car, stat(), budget)
            say(`New ${label} - ${value}%`)
          } else {
            const gain = improve(car, stat(), budget)
            say(gain ? `${label} improved +${gain}%` : 'Improvement failed!')
          }
          saveGame(game)
        }
        return
      }

      if (mode === 'choose') {
        const k = e.key.toLowerCase()
        if (e.key === 'Escape') mode = 'select'
        else if (k === 'b' || k === 'i') {
          action = k === 'b' ? 'new' : 'improve'
          amount = ''
          mode = 'amount'
        }
        return
      }

      const total = ROWS.length * cars.length
      if (e.key === 'ArrowUp') cursor = (cursor - 1 + total) % total
      else if (e.key === 'ArrowDown') cursor = (cursor + 1) % total
      else if (e.key === 'r' || e.key === 'R') leave()
      else if (e.key === 'Enter') {
        if (stat() !== 'driver') {
          mode = 'choose'
        } else if (!cars[carIndex()].driverId) {
          hireCursor = 0
          mode = freeDrivers(game).length ? 'hire' : 'select'
        } else say('Driver already signed')
      }
    },
  }
}
