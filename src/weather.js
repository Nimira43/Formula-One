// Weather and tyres

export const TYRES = {
  soft: { key: 's', name: 'Soft', info: 'Fast, but wears out quickly' },
  medium: { key: 'm', name: 'Medium', info: 'The best compromise in the dry' },
  hard: { key: 'h', name: 'Hard', info: 'Slow, but lasts a long time' },
  inter: { key: 'i', name: 'Intermediate', info: 'For light rain' },
  wet: { key: 'w', name: 'Wet', info: 'For heavy rain' },
}
export const TYRE_ORDER = ['soft', 'medium', 'hard', 'inter', 'wet']

export const WEATHER = {
  dry: { name: 'Dry', sky: 'Sunny and dry' },
  light: { name: 'Light rain', sky: 'Light rain' },
  heavy: { name: 'Heavy rain', sky: 'Heavy rain' },
}

// Seconds per lap gained or lost on each tyre in each condition
const DELTA = {
  dry: { soft: -0.6, medium: 0, hard: 0.5, inter: 4, wet: 7 },
  light: { soft: 5, medium: 5.5, hard: 6, inter: 0, wet: 2 },
  heavy: { soft: 12, medium: 12.5, hard: 13, inter: 5, wet: 0 },
}

// How fast each tyre wears; rain tyres overheat on a dry track
const WEAR = {
  dry: { soft: 1.6, medium: 1, hard: 0.65, inter: 2.2, wet: 3 },
  light: { soft: 1, medium: 0.8, hard: 0.6, inter: 1, wet: 1.4 },
  heavy: { soft: 1, medium: 0.8, hard: 0.6, inter: 0.9, wet: 1 },
}

export function tyreDelta(weather, tyre) {
  return DELTA[weather][tyre]
}

export function tyreWear(weather, tyre) {
  return WEAR[weather][tyre]
}

// The right tyre for the conditions
export function bestTyre(weather, lapsLeft = 99) {
  if (weather === 'heavy') return 'wet'
  if (weather === 'light') return 'inter'
  return lapsLeft < 12 ? 'soft' : 'medium'
}

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (list) => list[Math.floor(Math.random() * list.length)]

// Decide the race's weather in advance, so the forecast is honest
export function createForecast(event, laps) {
  const rain = event.rain ?? 0.15
  const r = Math.random()
  let start = 'dry'
  if (r < rain * 0.35) start = 'heavy'
  else if (r < rain * 0.8) start = 'light'

  const changes = []
  let now = start
  let lap = Math.floor(laps * rand(0.15, 0.4))
  const changeChance = start === 'dry' ? rain * 1.2 : 0.6
  for (let i = 0; i < 2 && Math.random() < changeChance / (i + 1); i++) {
    const options =
      now === 'dry'
        ? ['light', 'light', 'heavy']
        : now === 'light'
          ? ['dry', 'heavy']
          : ['light']
    const to = pick(options)
    changes.push({ lap, to })
    now = to
    lap += Math.floor(laps * rand(0.15, 0.35))
    if (lap >= laps - 3) break
  }
  // The forecast gives the odds, not the answer
  const chance = Math.round(Math.min(0.9, changeChance) * 100)
  return { start, changes, rain, chance }
}

export function weatherAt(forecast, lap) {
  let w = forecast.start
  for (const c of forecast.changes) if (lap >= c.lap) w = c.to
  return w
}
