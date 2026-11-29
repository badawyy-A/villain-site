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
  const root = document.documentElement.style
  root.setProperty('--screen', `${window.innerHeight}px`)
  // 100lvh reaches the bottom edge of the display, under a floating browser bar
  root.setProperty('--page', `max(${window.innerHeight}px, 100lvh)`)
}
setScreen()
window.addEventListener('resize', setScreen)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
