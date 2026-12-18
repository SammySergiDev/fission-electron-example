export const palettes = [
  { name: 'Citrus coast', colors: ['#F6CF7A', '#FF632F', '#B73B33', '#522D40', '#255D54'] },
  { name: 'Blue hour', colors: ['#D6E6EE', '#8AA7E9', '#415BDF', '#282F71', '#201C3E'] },
  { name: 'Moss & stone', colors: ['#253834', '#557B5C', '#ACBE71', '#EFE5C1', '#CE7246'] },
  { name: 'Wild hibiscus', colors: ['#612F62', '#B64E89', '#F28F9B', '#FFBD85', '#FFE2BE'] },
  { name: 'Tidal pool', colors: ['#112B44', '#185F79', '#17A3A2', '#83DCC1', '#D6F0B4'] },
  { name: 'Ink & linen', colors: ['#252729', '#575651', '#938C7F', '#D4C6B5', '#F2EDE5'] },
  { name: 'Orchard', colors: ['#F2E6A7', '#BABF57', '#696A32', '#403729', '#92312E'] },
  { name: 'Apricot moon', colors: ['#FEDDBB', '#E38668', '#CBA1D8', '#75509E', '#4A395C'] },
] as const

// Pick the higher-contrast text color for each swatch.
export const ink = (hex: string) => {
  const channel = (index: number) => {
    const value = parseInt(hex.slice(index, index + 2), 16) / 255
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  }
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
  return luminance > 0.179 ? 'black' : 'white'
}

const key = 'chroma.palettes.v1'

export const read_saved = () => {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(ids)) {
      return new Set<number>(ids.filter(id => Number.isInteger(id) && palettes[id]))
    }
  } catch {
    // Keep browsing available even when local storage is blocked.
  }
  return new Set<number>()
}

export const toggle_saved = (saved: Set<number>, id: number) => {
  const next = new Set(saved)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  localStorage.setItem(key, JSON.stringify([...next]))
  return next
}
