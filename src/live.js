// The connection to the dashboard's database (Supabase). Two things go through it here:
// reading what was last published, and reporting visits for the dashboard's Visitors page.
// The project address and its publishable key come from the build (VITE_ variables). That
// key is meant to be public: the database rules decide what it can do.
const URL_ = (import.meta.env.VITE_SUPABASE_URL || '').replace(/\/+$/, '')
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY || ''
export const connected = Boolean(URL_ && KEY)
export { URL_ as SB_URL, KEY as SB_KEY }

const CACHE = 'velen.site'
const store = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null')
    } catch {
      return null
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v))
    } catch {
      /* storage full or blocked: the site still works, it just reads again next time */
    }
  },
}

async function rpc(name, body, opts = {}) {
  const r = await fetch(`${URL_}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: KEY },
    body: JSON.stringify(body || {}),
    ...opts,
  })
  if (!r.ok) throw new Error(`${name}: ${r.status}`)
  return r.status === 204 ? null : r.json()
}

// The published content, or null to use the content built into the site.
// A visitor who has been here before sees the copy from their last visit at once if the
// database is slow; the fresh copy is saved for the next page they open.
export async function loadContent() {
  if (!connected) return null
  const cached = store.get(CACHE)
  const fresh = (async () => {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 8000)
    try {
      const d = await rpc('site_content', {}, { signal: ctrl.signal })
      if (!d?.content) return null // nothing published yet
      store.set(CACHE, { release: d.release, content: d.content })
      return d.content
    } finally {
      clearTimeout(t)
    }
  })()
  const wait = (ms) => new Promise((resolve) => setTimeout(() => resolve(undefined), ms))
  try {
    const got = await Promise.race([fresh, wait(cached ? 1500 : 8000)])
    if (got !== undefined) return got
  } catch {
    /* unreachable: fall through to the saved copy */
  }
  fresh.catch(() => {})
  return cached?.content || null
}

// ---------- Visits ----------
// A random number kept in this browser, so visitors can be counted without knowing who
// they are. No names, no addresses; only the site that sent them, never the full link.
const safe = (fn, fallback) => {
  try {
    return fn()
  } catch {
    return fallback
  }
}
const randomId = () => safe(() => crypto.randomUUID(), `${Date.now().toString(36)}${Math.random().toString(36).slice(2)}`)
function idIn(storage, key) {
  return safe(() => {
    let v = storage.getItem(key)
    if (!v) {
      v = randomId()
      storage.setItem(key, v)
    }
    return v
  }, 'no-storage')
}
const device = () => {
  const w = Math.min(window.innerWidth, window.screen?.width || window.innerWidth)
  return w < 640 ? 'mobile' : w < 1024 ? 'tablet' : 'desktop'
}
function referrer() {
  return safe(() => {
    if (sessionStorage.getItem('velen.ref')) return ''
    sessionStorage.setItem('velen.ref', '1')
    if (!document.referrer) return 'direct'
    const host = new URL(document.referrer).hostname
    return host === location.hostname ? '' : host
  }, '')
}

let queue = []
let timer = 0
function flush(leaving = false) {
  clearTimeout(timer)
  timer = 0
  if (!queue.length || !connected) return
  const batch = queue.splice(0, 20)
  rpc('track', { batch }, { keepalive: leaving }).catch(() => {})
  if (queue.length) flush(leaving)
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && flush(true))
}

// kind: page_view, product_view, add_to_cart, checkout or order
export function track(kind, { path, product } = {}) {
  if (!connected) return
  queue.push({
    kind,
    visitor: idIn(localStorage, 'velen.visitor'),
    session: idIn(sessionStorage, 'velen.session'),
    path: path || (location.hash.replace(/^#/, '') || '/'),
    product: product || null,
    referrer: referrer(),
    device: device(),
  })
  if (!timer) timer = setTimeout(flush, 3000)
}
