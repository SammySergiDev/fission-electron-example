import { analytics } from './analytics.js'
import { ink, palettes, read_saved, toggle_saved } from './palettes.js'
import type { Mode, Receipt } from './types.js'

const element = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
const save = element<HTMLButtonElement>('save')
const collection = element<HTMLButtonElement>('collection')
const swatches = element('swatches')
const notice = element('notice')
const message = element('message')
const payload = element('payload')
const allow = element<HTMLInputElement>('allow')
const mode = element('mode')

const all = palettes.map((_, i) => i)
let saved = read_saved()
let filtered = false
let current = 0
let busy = false

const visible = () => filtered ? [...saved] : all
const render = () => {
  const palette = palettes[current]!
  const list = visible()
  const active = saved.has(current)
  collection.disabled = saved.size === 0
  collection.setAttribute('aria-pressed', String(filtered))
  element('count').textContent = String(saved.size)
  element('position').textContent = `${filtered ? 'SAVED' : 'PALETTE'}   ${String(list.indexOf(current) + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`
  element('palette').textContent = palette.name
  save.setAttribute('aria-pressed', String(active))
  element('save-label').textContent = active ? 'Remove' : 'Save palette'
  element<HTMLButtonElement>('previous').disabled = list.length < 2
  element<HTMLButtonElement>('next').disabled = list.length < 2
  notice.textContent = 'Select a color to copy its hex code.'

  swatches.replaceChildren(...palette.colors.map((color, index) => {
    const button = document.createElement('button')
    button.className = 'swatch'
    button.setAttribute('aria-label', `Copy ${color}`)
    button.style.backgroundColor = color
    button.style.color = ink(color)
    button.style.setProperty('--swatch', color)
    button.style.setProperty('--delay', `${index * 26}ms`)
    const label = document.createElement('span')
    label.textContent = color
    button.append(label)
    button.onclick = async () => {
      try {
        await navigator.clipboard.writeText(color)
        notice.textContent = `Copied ${color}`
      } catch {
        getSelection()?.selectAllChildren(label)
        notice.textContent = 'Use your system copy shortcut to copy the selected code.'
      }
    }
    return button
  }))
}

const move = (step: number) => {
  const list = visible()
  if (list.length < 2) return
  current = list[(list.indexOf(current) + step + list.length) % list.length]!
  render()
}

element('previous').onclick = () => move(-1)
element('next').onclick = () => move(1)
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
  if (event.key === 'ArrowLeft') move(-1)
  if (event.key === 'ArrowRight') move(1)
})

collection.onclick = () => {
  filtered = !filtered
  if (filtered && !saved.has(current)) current = [...saved][0]!
  render()
}

const update_mode = (value: Mode) => {
  mode.dataset.mode = value
  mode.textContent = { preview: 'Local preview', off: 'Analytics off', on: 'Analytics on' }[value]
  allow.checked = value === 'on'
  element('permission').hidden = value === 'preview'
}

const descriptions: Record<Receipt, string> = {
  preview: 'Preview only. No data sent.',
  recorded: 'Recorded locally. No data sent.',
  off: 'Analytics off. No event sent.',
  tracked: 'Passed to Fission. Check Events for delivery.',
}

save.onclick = async () => {
  if (busy) return
  const removing = saved.has(current)
  try {
    // Report a successful save, never a click or failed write.
    saved = toggle_saved(saved, current)
  } catch {
    notice.textContent = 'Could not save changes to this device.'
    payload.hidden = true
    message.textContent = 'Save failed. No event recorded.'
    return
  }
  if (filtered && removing) {
    if (saved.size) current = [...saved][0]!
    else filtered = false
  }
  render()
  notice.textContent = removing ? 'Removed from your collection.' : 'Saved to your collection.'
  if (removing) {
    payload.hidden = true
    message.textContent = 'Removing a palette records no event.'
    return
  }

  busy = true
  payload.hidden = false
  payload.textContent = 'palette.saved  { runtime: "electron", colors: 5 }'
  try {
    const result = await analytics.saved()
    message.textContent = descriptions[result]
  } catch {
    message.textContent = 'Palette saved. Analytics unavailable.'
  } finally {
    busy = false
  }
}

allow.onchange = async () => {
  allow.disabled = true
  payload.hidden = true
  try {
    const next = await analytics.allow(allow.checked)
    update_mode(next)
    message.textContent = next === 'on'
      ? 'Save a new palette to record your first event.'
      : 'Analytics off. New saves stay on this device.'
  } catch {
    // Put the box back so the person can make the same choice again.
    allow.checked = !allow.checked
    mode.dataset.mode = 'off'
    mode.textContent = 'Choice not saved'
    message.textContent = 'Your choice was not saved. Sharing is paused. Try again before you quit.'
  } finally {
    allow.disabled = false
  }
}

render()
analytics.mode().then(update_mode).catch(() => { mode.textContent = 'Unavailable' })
