import { useEffect, useState } from 'react'
import { CONVERSATIONS } from './data/generate.ts'
import { ThemeToggle } from './components/HeaderControls.tsx'
import { Sidebar, type Route } from './components/Sidebar.tsx'
import { useDemoState } from './hooks/useDemoState.ts'
import { useTheme } from './hooks/useTheme.ts'
import { Conversations } from './screens/Conversations.tsx'
import { Overview } from './screens/Overview.tsx'
import styles from './App.module.css'

const WAITING = CONVERSATIONS.filter((c) => c.handoff?.status === 'waiting').length

function routeFromHash(): Route {
  return window.location.hash.startsWith('#/conversations') ? 'conversations' : 'overview'
}

export function App() {
  const [route, setRoute] = useState<Route>(routeFromHash)
  const [demo, setDemo] = useDemoState()
  const { theme, toggle } = useTheme()

  useEffect(() => {
    const onHash = () => setRoute(routeFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const themeToggle = <ThemeToggle theme={theme} onToggle={toggle} />

  return (
    <div className={styles.app}>
      <Sidebar route={route} queueCount={demo === 'live' ? WAITING : undefined} demo={demo} onDemoChange={setDemo} />
      <main className={styles.main}>
        {route === 'overview' ? <Overview demo={demo} headerExtra={themeToggle} /> : <Conversations headerExtra={themeToggle} />}
      </main>
    </div>
  )
}
