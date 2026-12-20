const REPEATABLE = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Backspace',
])
const NO_SCROLL = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  ' ',
])

export function bindInput(onKey) {
  window.addEventListener('keydown', (e) => {
    if (NO_SCROLL.has(e.key)) e.preventDefault()
    if (e.repeat && !REPEATABLE.has(e.key)) return
    onKey(e)
  })
}

// Typing a name, Spectrum style: letters, digits and a few symbols
export function editText(value, e, max) {
  if (e.key === 'Backspace') return value.slice(0, -1)
  if (e.key.length === 1 && value.length < max && /[A-Za-z0-9 .'-]/.test(e.key))
    return value + e.key
  return value
}
