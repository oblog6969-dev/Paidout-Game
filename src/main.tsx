import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Analytics } from '@vercel/analytics/react'
import { startSync } from './sync/outbox.ts'
import ErrorBoundary, { installGlobalErrorHandlers } from './components/ErrorBoundary.tsx'

installGlobalErrorHandlers()
startSync(import.meta.env.PROD)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
    <Analytics />
  </StrictMode>,
)
