import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@/styles/tcell-tokens.css'
import '@/styles/tcell-components.css'
import '@/styles/app.css'
import { App } from '@/App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
