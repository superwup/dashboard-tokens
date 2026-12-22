import { useCallback, useEffect, useState } from 'react'
import { CONVERSATIONS } from './data/generate.ts'
import { Sidebar, type Route } from './components/Sidebar.tsx'
import { useDemoState } from './hooks/useDemoState.ts'
import { useTheme, type Theme } from './hooks/useTheme.ts'
import { InterfacePanel } from './interface/InterfacePanel.tsx'
import { useUiPrefs } from './interface/useUiPrefs.ts'
import { useConsoleState } from './state/console.ts'
import { Conversations } from './screens/Conversations.tsx'
import { Overview } from './screens/Overview.tsx'
import { AgentSettings } from './screens/AgentSettings.tsx'
import { KnowledgeBase } from './screens/KnowledgeBase.tsx'
import { Marketplace } from './screens/Marketplace.tsx'
import styles from './App.module.css'

const WAITING_IDS = CONVERSATIONS.filter((c) => c.handoff?.status === 'waiting').map((c) => c.id)

const TITLES: Record<Route, string> = {
  overview: 'Overview',
  conversations: 'Conversations',
  knowledge: 'Knowledge base',
  settings: 'Agent settings',
  marketplace: 'Marketplace',
}

/** Routes live in the hash, so the site works on GitHub Pages: #/ and #/conversations/C-48213. */
function parseHash(): { route: Route; id?: string } {
  const [, page, id] = window.location.hash.split('/')
  if (page === 'conversations') return { route: 'conversations', id: id || undefined }
  if (page === 'knowledge' || page === 'settings' || page === 'marketplace') return { route: page }
  return { route: 'overview' }
}

export function App() {
  const [location, setLocation] = useState(parseHash)
  const [demo, setDemo] = useDemoState()
  const { theme, change } = useTheme()
  const ui = useUiPrefs(theme)
  // The panel opens in the opposite theme to the page at that moment, and keeps it while open.
  const [panelTone, setPanelTone] = useState<Theme | null>(null)
  const toggleUi = () => setPanelTone((t) => (t ? null : theme === 'dark' ? 'light' : 'dark'))
  const closeUi = useCallback(() => setPanelTone(null), [])
  const { decisions, threshold, policyVersion } = useConsoleState()

  useEffect(() => {
    const onHash = () => setLocation(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  useEffect(() => {
    document.title = `${TITLES[location.route]} · Comptoir`
  }, [location.route])

  const select = (id?: string) => {
    window.location.hash = id ? `#/conversations/${id}` : '#/conversations'
  }
  const needsDecision = WAITING_IDS.filter((id) => !decisions[id]).length

  return (
    <div className={styles.app}>
      {panelTone && <InterfacePanel tone={panelTone} theme={theme} ui={ui} onClose={closeUi} />}
      <Sidebar
        route={location.route}
        decisionCount={demo === 'live' ? needsDecision : undefined}
        footnote={
          location.route === 'conversations'
            ? { label: 'Handover threshold', value: `Below ${threshold}% confidence, a person decides` }
            : { label: 'Agent status', value: `Live · policy ${policyVersion}`, live: true }
        }
        demo={demo}
        onDemoChange={setDemo}
        theme={theme}
        onThemeChange={change}
        uiOpen={panelTone !== null}
        onUiToggle={toggleUi}
        tone={ui.prefs.sideTone}
        active={ui.prefs.sideActive}
      />
      <main className={styles.main}>
        {location.route === 'overview' && <Overview demo={demo} />}
        {location.route === 'conversations' && <Conversations demo={demo} selectedId={location.id} onSelect={select} />}
        {location.route === 'knowledge' && <KnowledgeBase demo={demo} />}
        {location.route === 'settings' && <AgentSettings demo={demo} />}
        {location.route === 'marketplace' && <Marketplace demo={demo} />}
      </main>
    </div>
  )
}
