import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles/tokens/base.css'
import './styles/tokens/compact.css'
import './styles/tokens/theme-light.css'
import './styles/tokens/theme-contrast.css'
import './styles/tokens/theme-dark.css'
import './styles/global.css'
import { App } from './App.tsx'
import { ConsoleStateProvider } from './state/ConsoleStateProvider.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ConsoleStateProvider>
      <App />
    </ConsoleStateProvider>
  </StrictMode>,
)
