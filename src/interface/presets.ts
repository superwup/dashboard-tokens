import type { Theme } from '../hooks/useTheme.ts'
import palette from '../../tokens/primitives/color.json'

/**
 * Interface settings: each setting picks a preset, and each preset overrides
 * one or more design tokens (CSS variables) on <html>. Defaults override
 * nothing, so the token files stay the single source of truth.
 */

export type UiKey =
  | 'radius'
  | 'elevation'
  | 'stack'
  | 'inset'
  | 'title'
  | 'body'
  | 'small'
  | 'accent'
  | 'handover'
  | 'tint'
  | 'sideWidth'
  | 'sideTone'
  | 'sideActive'
  | 'sideIcon'
  | 'sideItem'

export type UiPrefs = Record<UiKey, string>

type Vars = Record<string, string>

export interface Option {
  id: string
  label: string
  /** Shown next to the setting's name, such as "24 px". */
  value?: string
  swatch?: string
  /** The tokens this preset overrides in a theme. The default preset overrides none. */
  vars?: (theme: Theme) => Vars
}

export interface Setting {
  key: UiKey
  label: string
  /** The main token the setting writes, shown under it. */
  token: string
  options: Option[]
}

const SIZES = ['s', 'm', 'l'] as const

/** Three size presets on the same tokens; the middle one is the token's own value. */
function sizes(labels: [string, string, string], tokens: Record<string, [string, string, string]>, value?: [string, string, string]): Option[] {
  return SIZES.map((id, i) => ({
    id,
    label: labels[i],
    value: value?.[i] ?? Object.values(tokens)[0][i].replace('px', ' px'),
    vars: id === 'm' ? undefined : () => Object.fromEntries(Object.entries(tokens).map(([name, v]) => [name, v[i]])),
  }))
}

/** Light colour and its soft background, then the same pair for the dark theme. */
type Pair = [string, string, string, string]

const colour = (id: string, label: string, [light, lightSoft, dark, darkSoft]: Pair, role: string): Option => ({
  id,
  label,
  swatch: light,
  vars: (theme) => ({
    [`--color-${role}`]: theme === 'dark' ? dark : light,
    [`--color-${role}-soft`]: theme === 'dark' ? darkSoft : lightSoft,
  }),
})

const p = palette.color
const shadow = (theme: Theme, light: string, dark: string): Vars => (theme === 'contrast' ? {} : { '--shadow-card': theme === 'dark' ? dark : light })

/** Page background, inset areas and borders, per theme (dark also tints the cards). */
const tint = (light: [string, string, string], contrast: [string, string, string], dark: [string, string, string, string]) => (theme: Theme): Vars => {
  if (theme === 'dark') return { '--color-bg': dark[0], '--color-surface': dark[1], '--color-surface-raised': dark[2], '--color-border': dark[3], '--color-toolbar': `color-mix(in srgb, ${dark[0]} 86%, transparent)` }
  const [bg, raised, border] = theme === 'contrast' ? contrast : light
  return { '--color-bg': bg, '--color-surface-raised': raised, '--color-border': border, '--color-toolbar': `color-mix(in srgb, ${bg} 88%, transparent)` }
}

const ALL: Setting[] = [
  {
    key: 'accent',
    label: 'Agent and actions',
    token: '--color-accent',
    options: [
      { id: 'blue', label: 'Blue', swatch: p.light.accent.$value },
      colour('indigo', 'Indigo', ['#4B44C8', '#ECEBFB', '#7D7AFF', '#1F1D47'], 'accent'),
      colour('teal', 'Teal', ['#00788A', '#DDF3F6', '#5AC8DA', '#0E2E34'], 'accent'),
      colour('purple', 'Purple', ['#8E3FC8', '#F3E8FB', '#BF5AF2', '#2E1A3D'], 'accent'),
    ],
  },
  {
    key: 'handover',
    label: 'Handover to a person',
    token: '--color-handoff',
    options: [
      { id: 'orange', label: 'Orange', swatch: p.light.handoff.$value },
      colour('yellow', 'Yellow', ['#946200', '#FFF5D6', '#FFD60A', '#3A3110'], 'handoff'),
      colour('red', 'Red', ['#D70015', '#FFE9EB', '#FF6961', '#3A1D1C'], 'handoff'),
    ],
  },
  {
    key: 'tint',
    label: 'Background tint',
    token: '--color-bg',
    options: [
      { id: 'neutral', label: 'Neutral', swatch: p.light.raised.$value },
      { id: 'warm', label: 'Warm', swatch: '#EFECE7', vars: tint(['#F7F5F2', '#EFECE7', '#E6E1D9'], ['#E8E3DB', '#DAD3C8', '#8F877B'], ['#1A1816', '#262421', '#312E2A', '#3F3B36']) },
      { id: 'cool', label: 'Cool', swatch: '#E8EDF3', vars: tint(['#F2F5F9', '#E8EDF3', '#DDE4EC'], ['#DFE5EC', '#D0D8E2', '#8892A0'], ['#15181C', '#20242A', '#2B3038', '#3A404A']) },
    ],
  },
  {
    key: 'radius',
    label: 'Corner radius',
    token: '--radius-m',
    options: sizes(['Crisp', 'Soft', 'Round'], { '--radius-m': ['8px', '14px', '20px'], '--radius-s': ['5px', '8px', '12px'] }),
  },
  {
    key: 'elevation',
    label: 'Card elevation',
    token: '--shadow-card',
    options: [
      { id: 's', label: 'Flat', vars: (t) => shadow(t, '0 0 0 .5px rgba(0,0,0,.06)', '0 0 0 .5px rgba(255,255,255,.08)') },
      { id: 'm', label: 'Light' },
      {
        id: 'l',
        label: 'Raised',
        vars: (t) => shadow(t, '0 0 0 .5px rgba(0,0,0,.04), 0 2px 4px rgba(0,0,0,.06), 0 16px 40px rgba(0,0,0,.12)', '0 0 0 .5px rgba(255,255,255,.08), 0 2px 4px rgba(0,0,0,.3), 0 16px 40px rgba(0,0,0,.5)'),
      },
    ],
  },
  { key: 'stack', label: 'Vertical space between blocks', token: '--layout-stack', options: sizes(['Tight', 'Default', 'Airy'], { '--layout-stack': ['16px', '24px', '36px'] }) },
  { key: 'inset', label: 'Horizontal page margin', token: '--layout-inset-x', options: sizes(['Narrow', 'Default', 'Wide'], { '--layout-inset-x': ['16px', '32px', '64px'] }) },
  { key: 'title', label: 'Titles', token: '--font-size-title', options: sizes(['S', 'M', 'L'], { '--font-size-title': ['15px', '17px', '20px'], '--font-size-section': ['15px', '17px', '20px'] }) },
  {
    key: 'body',
    label: 'Body text',
    token: '--font-size-m',
    options: sizes(['S', 'M', 'L'], { '--font-size-m': ['13px', '14px', '16px'], '--font-size-s': ['11px', '13px', '14px'] }, ['13 / 11 px', '14 / 13 px', '16 / 14 px']),
  },
  { key: 'small', label: 'Small labels', token: '--font-size-xs', options: sizes(['S', 'M', 'L'], { '--font-size-xs': ['11px', '12px', '13px'] }) },
  { key: 'sideWidth', label: 'Width', token: '--size-sidebar', options: sizes(['Narrow', 'Default', 'Wide'], { '--size-sidebar': ['200px', '240px', '280px'] }) },
  {
    key: 'sideTone',
    label: 'Background',
    token: '--color-sidebar',
    options: [
      { id: 'glass', label: 'Glass', swatch: '#ECECF0' },
      { id: 'page', label: 'Page', swatch: '#F5F5F7' },
      { id: 'dark', label: 'Dark', swatch: '#1C1C1E' },
    ],
  },
  {
    key: 'sideActive',
    label: 'Current page',
    token: '--color-selected',
    options: [
      { id: 'fill', label: 'Fill' },
      { id: 'bar', label: 'Side bar' },
      { id: 'text', label: 'Colour only' },
    ],
  },
  { key: 'sideIcon', label: 'Icon size', token: '--size-nav-icon', options: sizes(['S', 'M', 'L'], { '--size-nav-icon': ['16px', '18px', '20px'] }) },
  { key: 'sideItem', label: 'Item height', token: '--size-nav-item', options: sizes(['Compact', 'Default', 'Roomy'], { '--size-nav-item': ['32px', '36px', '44px'] }) },
]

export const SETTINGS = Object.fromEntries(ALL.map((s) => [s.key, s])) as Record<UiKey, Setting>

/** The panel's main sections, in order. */
export const MAIN_GROUPS: { title: string; keys: UiKey[] }[] = [
  { title: 'Colour', keys: ['accent', 'handover', 'tint'] },
  { title: 'Shape', keys: ['radius', 'elevation'] },
]

/** Folded under "Adjust each value". */
export const DETAIL_GROUPS: { title: string; keys: UiKey[] }[] = [
  { title: 'Spacing', keys: ['stack', 'inset'] },
  { title: 'Text', keys: ['title', 'body', 'small'] },
  { title: 'Side menu', keys: ['sideWidth', 'sideTone', 'sideActive', 'sideIcon', 'sideItem'] },
]

/** One choice for several sizes at once. */
export const DENSITY = {
  keys: ['stack', 'body', 'small', 'sideItem'] as UiKey[],
  options: [
    { id: 's', label: 'Compact' },
    { id: 'm', label: 'Comfortable' },
    { id: 'l', label: 'Airy' },
  ],
}

export const UI_DEFAULT: UiPrefs = {
  radius: 'm',
  elevation: 'm',
  stack: 'm',
  inset: 'm',
  title: 'm',
  body: 'm',
  small: 'm',
  accent: 'blue',
  handover: 'orange',
  tint: 'neutral',
  sideWidth: 'm',
  sideTone: 'glass',
  sideActive: 'fill',
  sideIcon: 'm',
  sideItem: 'm',
}

export const UI_KEYS = Object.keys(UI_DEFAULT) as UiKey[]

export function optionFor(setting: Setting, prefs: UiPrefs): Option {
  return setting.options.find((o) => o.id === prefs[setting.key]) ?? setting.options.find((o) => o.id === UI_DEFAULT[setting.key]) ?? setting.options[0]
}

/** The CSS variables to set on <html> for these preferences, in this theme. */
export function tokenOverrides(prefs: UiPrefs, theme: Theme): Vars {
  const vars: Vars = {}
  for (const setting of ALL) Object.assign(vars, optionFor(setting, prefs).vars?.(theme))
  return vars
}

/** Every token a setting can write, for the export. */
export const SETTING_TOKENS = [...new Set(ALL.flatMap((s) => s.options.flatMap((o) => [s.token, ...Object.keys(o.vars?.('light') ?? {}), ...Object.keys(o.vars?.('dark') ?? {})])))].filter((t) => t.startsWith('--'))

/** The colour a colour setting shows on cards in this theme, for the contrast check. */
export function colourOnCard(key: 'accent' | 'handover', prefs: UiPrefs, theme: Theme) {
  const role = key === 'accent' ? 'accent' : 'handoff'
  const vars = tokenOverrides(prefs, theme)
  const fg = vars[`--color-${role}`] ?? p[theme][role].$value
  const bg = vars['--color-surface'] ?? p[theme].surface.$value
  return { fg, bg, ratio: contrastRatio(fg, bg) }
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export function contrastRatio(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}
