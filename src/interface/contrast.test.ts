import { describe, expect, it } from 'vitest'
import palette from '../../tokens/primitives/color.json'
import { contrastRatio } from './presets.ts'

const AA = 4.5
const { light, contrast, dark } = palette.color
const themes = { light, contrast, dark }

/** Puts a translucent colour over an opaque one, as the browser does. */
function over(rgba: string, hex: string) {
  if (rgba.startsWith('#')) return rgba
  const [r, g, b, a] = rgba.match(/[\d.]+/g)!.map(Number)
  const base = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
  return '#' + [r, g, b].map((c, i) => Math.round(c * a + base[i] * (1 - a)).toString(16).padStart(2, '0')).join('')
}

describe.each(Object.entries(themes))('text contrast in the %s theme', (_, c) => {
  it.each(['bg', 'surface', 'raised'] as const)('body and muted text on %s', (background) => {
    expect(contrastRatio(c.text.$value, c[background].$value)).toBeGreaterThanOrEqual(AA)
    expect(contrastRatio(c.muted.$value, c[background].$value)).toBeGreaterThanOrEqual(AA)
  })

  it('muted text on the track of segmented controls', () => {
    expect(contrastRatio(c.muted.$value, over(c['seg-track'].$value, c.bg.$value))).toBeGreaterThanOrEqual(AA)
  })

  it.each(['accent', 'handoff', 'danger', 'success'] as const)('%s on the page, on cards and on its soft background', (role) => {
    for (const background of [c.bg, c.surface, c[`${role}-soft`]]) {
      expect(contrastRatio(c[role].$value, background.$value)).toBeGreaterThanOrEqual(AA)
    }
  })
})
