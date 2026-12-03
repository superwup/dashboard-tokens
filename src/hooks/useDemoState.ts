import { useCallback, useState } from 'react'
import type { DemoState } from '../data/api.ts'

const STATES: DemoState[] = ['live', 'loading', 'empty', 'error']

function fromUrl(): DemoState {
  const value = new URLSearchParams(window.location.search).get('state')
  return STATES.includes(value as DemoState) ? (value as DemoState) : 'live'
}

/** The demo switch. Kept in the URL so a given state can be shared as a link. */
export function useDemoState() {
  const [state, setState] = useState<DemoState>(fromUrl)
  const change = useCallback((next: DemoState) => {
    const url = new URL(window.location.href)
    if (next === 'live') url.searchParams.delete('state')
    else url.searchParams.set('state', next)
    window.history.replaceState(null, '', url)
    setState(next)
  }, [])
  return [state, change] as const
}
