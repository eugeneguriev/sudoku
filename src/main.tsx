import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

const splash = document.getElementById('splash-screen')
if (splash) {
  const MIN_SPLASH_MS = 2000
  const FADE_MS = 320
  window.setTimeout(() => {
    splash.classList.add('hidden')
    window.setTimeout(() => {
      splash.remove()
    }, FADE_MS)
  }, MIN_SPLASH_MS)
}
