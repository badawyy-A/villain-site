// Everything the site shows comes from the dashboard: the latest published version, read
// when the site opens (live.js), is passed to applyContent() before the app starts.
// site-content.json is the store as it was when the dashboard was set up; it is used until
// something has been published, or when the database can't be reached.
import fallback from './site-content.json'

export let SITE = null // the published content, as the dashboard keeps it
export let PRODUCTS = [] // only products marked "On the website", with at least one photo
export let SHOES = []
export let CATEGORIES = []
export let OFFERS = [] // live offers whose products are all on the website
export let DELIVERY = { zones: [], note: '', local: {} }
export let CONTACT = {}
export let PAYMENTS = [] // switched on in the dashboard
// customer accounts: whether sign up is open, and the share off a new account's first order
export let ACCOUNTS = { open: true, offer: 0, wall: { note: '', big: '', line: '' } }
export let SIZE_CHART = []
export let SIZE_GUIDE = { title: '', note: '' }
export let BRANDS = []
export let NAV = { menu: [], menuHelp: [] }

export const egp = (n) => Number(n || 0).toLocaleString('en-US')
const byPosition = (a, b) => (a.position ?? 0) - (b.position ?? 0)

// which stands an offer uses, the same rule as the dashboard's preview
function offerLayout(items, products) {
  if (items.length === 1) return 'single'
  const kinds = items.map((id) => products.find((p) => p.id === id)?.category)
  if (items.length === 2 && kinds.includes('socks')) return 'bundle'
  return 'row'
}
function isLive(o, now = new Date()) {
  const day = (s) => (s ? new Date(s.length === 10 ? `${s}T00:00` : s) : null)
  const start = day(o.startsAt)
  const end = day(o.endsAt)
  if (end && o.endsAt.length === 10) end.setHours(23, 59, 59)
  return o.active && (!start || start <= now) && (!end || end >= now)
}

export function applyContent(c) {
  SITE = c
  const settings = c.settings || {}
  const brandName = (id) => c.brands?.find((b) => b.id === id)?.name || id

  PRODUCTS = [...(c.products || [])]
    .filter((p) => p.status === 'active' && (p.images || []).some(Boolean))
    .sort(byPosition)
    .map((p) => {
      const images = p.images.filter(Boolean).slice(0, 4)
      const sizes = (p.sizes || []).map((s) => (typeof s === 'string' ? { size: s, stock: 0 } : s))
      // stock counts once the product is confirmed in the dashboard; until then every size is available
      const tracked = !(p.sample || []).includes('sizes')
      return {
        id: p.id,
        category: p.category,
        brand: brandName(p.brand),
        label: p.name,
        model: p.model || undefined,
        colour: p.colour || undefined,
        swatch: p.swatch || undefined,
        price: egp(p.price),
        compareAt: p.compareAt > p.price ? egp(p.compareAt) : null,
        image: images[0],
        images,
        scale: p.scale || 0.76,
        sizes: sizes.map((s) => s.size),
        soldOut: tracked ? sizes.filter((s) => !(Number(s.stock) > 0)).map((s) => s.size) : [],
        description: p.description || '',
      }
    })
  SHOES = PRODUCTS.filter((p) => p.category === 'shoes')

  CATEGORIES = (c.categories || [])
    .filter((x) => x.visible !== false)
    .sort(byPosition)
    .map((x) => ({
      id: x.id,
      name: x.name,
      label: x.label,
      line: x.line,
      unit: [x.unitOne || 'product', x.unitMany || 'products'],
      film: x.film || '',
      poster: x.poster || '',
    }))

  const onSite = (id) => PRODUCTS.some((p) => p.id === id)
  OFFERS = (c.offers || [])
    .filter((o) => isLive(o) && o.items?.length && o.items.every(onSite))
    .sort(byPosition)
    .map((o) => ({ id: o.id, title: o.title, items: o.items, price: egp(o.price), layout: offerLayout(o.items, PRODUCTS) }))

  DELIVERY = { zones: settings.delivery?.zones || [], note: settings.delivery?.note || '', local: settings.delivery?.local || {} }
  CONTACT = { ...(settings.store || {}) }
  const acc = settings.accounts || {}
  const offer = acc.signupOffer?.on ? Math.min(90, Math.max(0, Number(acc.signupOffer.percent) || 0)) : 0
  // the words brushed on the sign-in wall, set in the dashboard's Offers; {percent} is the discount
  const words = (k, fallback) => String(acc.signupOffer?.[k] ?? fallback).replaceAll('{percent}', offer)
  ACCOUNTS = {
    open: acc.customersCanSignUp !== false,
    offer,
    wall: { note: words('note', 'Create an account'), big: words('big', '{percent}% off'), line: words('line', 'your first order') },
  }
  PAYMENTS = (settings.payments || []).filter((m) => m.on && m.id !== 'card') // no card payments for now
  SIZE_CHART = c.sizeChart?.rows || []
  SIZE_GUIDE = { title: c.sizeChart?.title || '', note: c.sizeChart?.note || '' }
  BRANDS = c.brands || []
  NAV = { menu: c.navigation?.menu || [], menuHelp: c.navigation?.menuHelp || [] }
}

// The sections of a page that are switched on, in order
export function sectionsOf(pageId) {
  const page = SITE?.pages?.find((p) => p.id === pageId)
  return (page?.sections || []).filter((s) => s.visible !== false)
}
export const sectionOf = (pageId, type) => sectionsOf(pageId).find((s) => s.type === type)
export const pageByPath = (path) =>
  SITE?.pages?.find((p) => p.kind === 'page' && p.path && p.path.replace(/^\/|\/$/g, '') === path.replace(/^\/|\/$/g, ''))

// A link from the dashboard: '/shoes' or 'shoes' is a page here, http(s) goes out, '' is plain text
export function toHref(to) {
  if (!to) return null
  if (/^(https?:|mailto:|tel:)/.test(to)) return to
  return `#/${to.replace(/^#?\/?/, '')}`
}

// Words in the dashboard that stand for a store detail: {phone}, {showroom}, {payments}...
export function fill(text) {
  return String(text || '')
    .replace(/\{phone\}/g, CONTACT.phone || '')
    .replace(/\{showroom\}/g, CONTACT.showroom || '')
    .replace(/\{email\}/g, CONTACT.email || '')
    .replace(/\{payments\}/g, PAYMENTS.map((m) => m.name).join(', '))
}

applyContent(fallback)
