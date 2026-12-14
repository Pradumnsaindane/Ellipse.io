import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { CrashBoundary } from './components/ui/CrashBoundary.tsx'
import { initMonitoring } from './lib/monitoring.ts'

initMonitoring()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CrashBoundary>
      <App />
    </CrashBoundary>
  </StrictMode>,
)
