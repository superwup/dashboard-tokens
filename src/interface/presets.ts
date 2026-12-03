import type { Theme } from '../hooks/useTheme.ts'

/**
 * Interface settings: each setting picks a preset, and each preset overrides
 * one or more design tokens (CSS variables) on <html>. Defaults override
 * nothing, so the token files stay the single source of truth.
 */

export type UiKey =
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

interface Option {
  id: string
  label: string
  /** Shown next to the setting's name, such as "24 px". */
  value?: string
  swatch?: string
}

export interface Setting {
  key: UiKey
  label: string
  options: Option[]
}

const sizes = (labels: [string, string, string], values: [string, string, string]): Option[] =>
  (['s', 'm', 'l'] as const).map((id, i) => ({ id, label: labels[i], value: values[i] }))

export const GROUPS: { title: string; settings: Setting[] }[] = [
  {
    title: 'Spacing',
    settings: [
      { key: 'stack', label: 'Vertical space between blocks', options: sizes(['Tight', 'Default', 'Airy'], ['16 px', '24 px', '36 px']) },
      { key: 'inset', label: 'Horizontal page margin', options: sizes(['Narrow', 'Default', 'Wide'], ['16 px', '32 px', '64 px']) },
    ],
  },
  {
    title: 'Text',
    settings: [
      { key: 'title', label: 'Page title', options: sizes(['S', 'M', 'L'], ['26 px', '30 px', '36 px']) },
      { key: 'body', label: 'Body text', options: sizes(['S', 'M', 'L'], ['14 / 12 px', '15 / 13 px', '17 / 15 px']) },
      { key: 'small', label: 'Small labels', options: sizes(['S', 'M', 'L'], ['11 px', '12 px', '13 px']) },
    ],
  },
  {
    title: 'Colour',
    settings: [
      {
        key: 'accent',
        label: 'Agent and actions',
        options: [
          { id: 'blue', label: 'Blue', swatch: '#2F55D4' },
          { id: 'navy', label: 'Dark blue', swatch: '#1E3A8A' },
          { id: 'teal', label: 'Teal', swatch: '#0F766E' },
          { id: 'violet', label: 'Violet', swatch: '#6D28D9' },
        ],
      },
      {
        key: 'handover',
        label: 'Handover to a person',
        options: [
          { id: 'orange', label: 'Orange', swatch: '#A84B0D' },
          { id: 'amber', label: 'Amber', swatch: '#92600A' },
          { id: 'red', label: 'Red', swatch: '#B42318' },
        ],
      },
      {
        key: 'tint',
        label: 'Background tint',
        options: [
          { id: 'neutral', label: 'Neutral', swatch: '#EEF0F3' },
          { id: 'warm', label: 'Warm', swatch: '#F0EDE8' },
          { id: 'cool', label: 'Cool', swatch: '#EAF0F7' },
        ],
      },
    ],
  },
  {
    title: 'Side menu',
    settings: [
      { key: 'sideWidth', label: 'Width', options: sizes(['Narrow', 'Default', 'Wide'], ['200 px', '240 px', '280 px']) },
      {
        key: 'sideTone',
        label: 'Background',
        options: [
          { id: 'surface', label: 'Surface', swatch: '#FFFFFF' },
          { id: 'page', label: 'Page', swatch: '#F5F6F8' },
          { id: 'dark', label: 'Dark', swatch: '#14171C' },
        ],
      },
      {
        key: 'sideActive',
        label: 'Current page',
        options: [
          { id: 'fill', label: 'Fill' },
          { id: 'bar', label: 'Side bar' },
          { id: 'text', label: 'Colour only' },
        ],
      },
      { key: 'sideIcon', label: 'Icon size', options: sizes(['S', 'M', 'L'], ['16 px', '18 px', '20 px']) },
      { key: 'sideItem', label: 'Item height', options: sizes(['Compact', 'Default', 'Roomy'], ['40 px', '44 px', '52 px']) },
    ],
  },
]

export const UI_DEFAULT: UiPrefs = {
  stack: 'm',
  inset: 'm',
  title: 'm',
  body: 'm',
  small: 'm',
  accent: 'blue',
  handover: 'orange',
  tint: 'neutral',
  sideWidth: 'm',
  sideTone: 'surface',
  sideActive: 'fill',
  sideIcon: 'm',
  sideItem: 'm',
}

type Three = Record<'s' | 'l', string>

/** Size presets: the default ('m') is the token's own value, so only S and L are listed. */
const SIZE_VARS: Partial<Record<UiKey, Record<string, Three>>> = {
  stack: { '--layout-stack': { s: '16px', l: '36px' } },
  inset: { '--layout-inset-x': { s: '16px', l: '64px' } },
  title: { '--font-size-title': { s: '26px', l: '36px' }, '--font-size-section': { s: '15px', l: '20px' } },
  body: { '--font-size-m': { s: '14px', l: '17px' }, '--font-size-s': { s: '12px', l: '15px' } },
  small: { '--font-size-xs': { s: '11px', l: '13px' } },
  sideWidth: { '--size-sidebar': { s: '200px', l: '280px' } },
  sideIcon: { '--size-nav-icon': { s: '16px', l: '20px' } },
  sideItem: { '--size-nav-item': { s: '40px', l: '52px' } },
}

/** Light colour, its soft background, then the same pair for the dark theme. */
const ACCENT: Record<string, [string, string, string, string]> = {
  navy: ['#1E3A8A', '#E3E8F6', '#A5B8FF', '#1B2340'],
  teal: ['#0F766E', '#DFF3F0', '#4FD1C5', '#12302D'],
  violet: ['#6D28D9', '#EEE7FB', '#B79CFF', '#261C3D'],
}

const HANDOVER: Record<string, [string, string, string, string]> = {
  amber: ['#92600A', '#FBF1DC', '#F5C451', '#3A2E12'],
  red: ['#B42318', '#FDECEA', '#FF8A80', '#3A1C1A'],
}

/** Page background, inset areas and borders, per theme (dark also tints the cards). */
const TINT: Record<string, Record<Theme, Record<string, string>>> = {
  warm: {
    light: { bg: '#F7F5F2', 'surface-raised': '#F0EDE8', border: '#E5E0D8' },
    contrast: { bg: '#E6E0D7', 'surface-raised': '#D6CEC2', border: '#ABA193' },
    dark: { bg: '#12100E', surface: '#1B1916', 'surface-raised': '#25221E', border: '#332F2A' },
  },
  cool: {
    light: { bg: '#F3F6FA', 'surface-raised': '#EAF0F7', border: '#DAE2EC' },
    contrast: { bg: '#DCE3EC', 'surface-raised': '#CAD4E1', border: '#9FAEC2' },
    dark: { bg: '#0C1118', surface: '#141B24', 'surface-raised': '#1C2531', border: '#283444' },
  },
}

/** The CSS variables to set on <html> for these preferences, in this theme. */
export function tokenOverrides(prefs: UiPrefs, theme: Theme): Record<string, string> {
  const vars: Record<string, string> = {}
  for (const [key, byVar] of Object.entries(SIZE_VARS)) {
    const size = prefs[key as UiKey]
    if (size !== 's' && size !== 'l') continue
    for (const [name, values] of Object.entries(byVar)) vars[name] = values[size]
  }
  const dark = theme === 'dark'
  const accent = ACCENT[prefs.accent]
  if (accent) {
    vars['--color-accent'] = dark ? accent[2] : accent[0]
    vars['--color-accent-soft'] = dark ? accent[3] : accent[1]
  }
  const handover = HANDOVER[prefs.handover]
  if (handover) {
    vars['--color-handoff'] = dark ? handover[2] : handover[0]
    vars['--color-handoff-soft'] = dark ? handover[3] : handover[1]
  }
  const tint = TINT[prefs.tint]?.[theme]
  if (tint) for (const [role, value] of Object.entries(tint)) vars[`--color-${role}`] = value
  return vars
}

export function optionFor(setting: Setting, prefs: UiPrefs): Option {
  return setting.options.find((o) => o.id === prefs[setting.key]) ?? setting.options[0]
}
