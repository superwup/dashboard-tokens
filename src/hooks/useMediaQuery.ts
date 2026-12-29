import { useCallback, useSyncExternalStore } from 'react'

/** Phones and upright tablets: the menu is a bar at the top, and fingers replace the pointer. Same width as tokens/compact.json. */
export const COMPACT = '(max-width: 1020px)'
/** No room for a list and its detail side by side: the screen shows one, then the other. */
export const SINGLE_PANE = '(max-width: 1120px)'
/** The actions table needs the full width: the detail opens under the selected row. */
export const INLINE_DETAIL = '(max-width: 1360px)'

/** Follows a media query, for layouts that change what is on screen and not only its size. */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}
