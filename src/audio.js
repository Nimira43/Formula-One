// A little 1-bit beeper, in the spirit of the Spectrum's speaker
let ac = null
let enabled = true

function context() {
  if (!ac) {
    try {
      ac = new AudioContext()
    } catch {
      return null
    }
  }
  if (ac.state === 'suspended') ac.resume()
  return ac
}

export function soundOn() {
  return enabled
}

export function toggleSound() {
  enabled = !enabled
  return enabled
}

export function beep(freq, dur, vol = 0.06) {
  if (!enabled) return
  const a = context()
  if (!a) return
  const o = a.createOscillator()
  const g = a.createGain()
  o.type = 'square'
  o.frequency.value = freq
  g.gain.value = vol
  o.connect(g).connect(a.destination)
  o.start()
  o.stop(a.currentTime + dur)
}

// A car screaming past: falling pitch, fading out
export function whoosh(dur = 0.7, vol = 0.05) {
  if (!enabled) return
  const a = context()
  if (!a) return
  const o = a.createOscillator()
  const g = a.createGain()
  const now = a.currentTime
  o.type = 'square'
  o.frequency.setValueAtTime(190 + Math.random() * 30, now)
  o.frequency.exponentialRampToValueAtTime(70, now + dur)
  g.gain.setValueAtTime(vol, now)
  g.gain.exponentialRampToValueAtTime(0.001, now + dur)
  o.connect(g).connect(a.destination)
  o.start()
  o.stop(now + dur)
}
