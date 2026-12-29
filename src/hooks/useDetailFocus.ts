import { useEffect, useRef } from 'react'

/**
 * When a detail replaces its list, the page starts again from the top and focus
 * goes to the detail's title; coming back, focus returns to the row that opened it.
 * Rows carry data-row="<id>".
 */
export function useDetailFocus(id: string | undefined, titleId: string, active: boolean) {
  const previous = useRef(id)
  useEffect(() => {
    const from = previous.current
    if (from === id) return
    previous.current = id
    if (!active) return
    if (id) {
      window.scrollTo(0, 0)
      document.getElementById(titleId)?.focus({ preventScroll: true })
    } else {
      const row = document.querySelector<HTMLElement>(`[data-row="${from}"]`)
      row?.scrollIntoView({ block: 'center' })
      row?.focus({ preventScroll: true })
    }
  }, [id, titleId, active])
}
