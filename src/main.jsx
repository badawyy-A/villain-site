import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { SITE, applyContent } from './content'
import { loadContent } from './live'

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

// Colours, fonts and the text search engines and shared links show, from the dashboard
const FONT_VARS = { Titles: '--font-title', 'Interface and text': '--font-text', 'Prices and main button': '--font-brush' }
function applyLook(settings = {}) {
  const root = document.documentElement.style
  for (const c of settings.palette || []) if (/^#[0-9a-f]{3,8}$/i.test(c.hex)) root.setProperty(`--${c.id}`, c.hex)
  for (const f of settings.fonts || []) if (FONT_VARS[f.role] && f.family) root.setProperty(FONT_VARS[f.role], `'${f.family.replace(/'/g, '')}'`)
  const seo = settings.seo || {}
  if (seo.title) document.title = seo.title
  const meta = (attr, key, value) => {
    if (!value) return
    let el = document.head.querySelector(`meta[${attr}="${key}"]`)
    if (!el) {
      el = document.createElement('meta')
      el.setAttribute(attr, key)
      document.head.appendChild(el)
    }
    el.setAttribute('content', value)
  }
  meta('name', 'description', seo.description)
  meta('property', 'og:title', seo.title)
  meta('property', 'og:description', seo.description)
  if (seo.image) meta('property', 'og:image', new URL(seo.image, document.baseURI).href)
}

// Read what was last published, then start the site with it. The app is loaded only
// after the content is in place, because it lays itself out from it.
async function start() {
  const published = await loadContent().catch(() => null)
  if (published) applyContent(published)
  applyLook(SITE.settings)
  const { default: App } = await import('./App.jsx')
  createRoot(document.getElementById('root')).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
start()
