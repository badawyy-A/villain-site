import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// The first screen fills exactly what the phone shows. Measured once, and again only
// when the width changes (rotation, window resize); the height changes a phone makes
// while its browser bars slide in and out are ignored so the hero doesn't jump.
let lastWidth = 0
function setScreen() {
  if (window.innerWidth === lastWidth) return
  lastWidth = window.innerWidth
  document.documentElement.style.setProperty('--screen', `${window.innerHeight}px`)
}
setScreen()
window.addEventListener('resize', setScreen)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
