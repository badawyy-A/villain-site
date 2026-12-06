import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BRANDS, CATEGORIES, CONTACT, DELIVERY, OFFERS, PAYMENTS, PRODUCTS, SHOES, egp, fill, pageByPath, sectionOf, sectionsOf, toHref } from './content'
import { href, useRoute } from './router'
import { CategoryPage, CustomPage, HelpPage, Menu, ProductPage } from './pages'
import { OffersSection, offerWas } from './offers'
import { Sections } from './sections'
import { track } from './live'
import { ACCOUNTS } from './content'
import { account, fullName, startAccount, useAccount } from './account'
import { AccountPage, AuthDialog, Avatar } from './auth'
// mask urls must be absolute: a relative url() in a custom property resolves against the CSS file
export const maskUrl = (path) => `url(${new URL(path, document.baseURI).href})`

export const ZOOM = 2.6 // how much the hover lens magnifies (home stand and product page)

// One product standing on the stand. `motion` is the slide it plays:
// 'in-right' / 'in-left' arriving, 'out-left' / 'out-right' leaving, 'drop' falling in, or ''.
// On a mouse, hovering the product shows a round lens that magnifies the spot under the cursor.
function Product({ item, motion, onDone }) {
  const lensRef = useRef(null)
  const leaving = motion.startsWith('out')

  const onMove = (e) => {
    if (e.pointerType !== 'mouse' || leaving) return
    const lens = lensRef.current
    const box = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - box.left
    const y = e.clientY - box.top
    const d = lens.offsetWidth
    lens.style.left = `${x}px`
    lens.style.top = `${y}px`
    lens.style.backgroundSize = `${box.width * ZOOM}px ${box.height * ZOOM}px`
    lens.style.backgroundPosition = `${d / 2 - x * ZOOM}px ${d / 2 - y * ZOOM}px`
    lens.classList.add('is-on')
  }
  const onLeave = () => lensRef.current?.classList.remove('is-on')

  return (
    <div
      className={`product ${motion ? `is-${motion}` : ''}`}
      style={{ '--scale': item.scale }}
      onAnimationEnd={onDone}
      aria-hidden={leaving || undefined}
    >
      <div className="product__stand">
        <div className="product__body" onPointerMove={onMove} onPointerLeave={onLeave}>
          <img className="product__img" src={item.image} alt={item.label} draggable="false" />
          <span className="product__shade" style={{ '--src': maskUrl(item.image) }} aria-hidden="true" />
          <span className="product__sheen" style={{ '--src': maskUrl(item.image) }} aria-hidden="true" />
          <span className="product__spec" style={{ '--src': maskUrl(item.image) }} aria-hidden="true" />
          <span
            ref={lensRef}
            className="product__lens"
            style={{ backgroundImage: `url(${new URL(item.image, document.baseURI).href})` }}
            aria-hidden="true"
          />
        </div>
      </div>
      <span className="product__shadow" aria-hidden="true" />
      <span className="product__contact" aria-hidden="true" />
    </div>
  )
}

// Opening: black screen, the VELEN wordmark comes up through TV static, the static
// flares twice, then the room is revealed. Total length matches the CSS timings;
// the shoe's drop starts once the black has lifted.
const INTRO_MS = 2100

// How strong the static is at time t (seconds): a full burst at the start that clears
// to reveal the word, a low hiss, two short flares, then it fades out with the black.
function staticLevel(t) {
  if (t < 0.22) return 0.95
  if (t < 0.6) return 0.95 - ((t - 0.22) / 0.38) * 0.77
  if (t > 0.86 && t < 0.96) return 0.7
  if (t > 1.2 && t < 1.27) return 0.55
  return 0.18
}

function Intro({ onDone }) {
  const canvasRef = useRef(null)

  useEffect(() => {
    const t = setTimeout(onDone, INTRO_MS)
    return () => clearTimeout(t)
  }, [onDone])

  // TV static: a handful of random grey frames, flipped through at ~30fps
  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    const W = 640
    const H = 360
    canvas.width = W
    canvas.height = H
    const frames = Array.from({ length: 8 }, () => {
      const img = ctx.createImageData(W, H)
      const d = img.data
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255
        d[i] = d[i + 1] = d[i + 2] = v
        d[i + 3] = 255
      }
      return img
    })
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const start = performance.now()
    let raf = 0
    let last = -1
    const tick = (now) => {
      // the first frame's timestamp can be a hair before `start`, so clamp at zero
      const t = Math.max(0, (now - start) / 1000)
      const f = Math.floor(t * 30)
      if (f !== last) {
        last = f
        ctx.putImageData(frames[f % frames.length], 0, 0)
        canvas.style.opacity = reduce ? 0 : staticLevel(t)
      }
      if (t < INTRO_MS / 1000) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="intro" aria-hidden="true">
      <span className="intro__word" style={{ '--src': maskUrl('img/logo-velen.svg') }} />
      <canvas ref={canvasRef} className="intro__static" />
      <span className="intro__scan" />
    </div>
  )
}

export function Arrow({ dir, onClick }) {
  return (
    <button className={`arrow arrow--${dir}`} onClick={onClick} aria-label={dir === 'left' ? 'Previous product' : 'Next product'}>
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <path d={dir === 'left' ? 'M14.5 5.5 8 12l6.5 6.5' : 'M9.5 5.5 16 12l-6.5 6.5'} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  )
}

function CartIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M3 4h2.2l2.1 10.2a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.1" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="9.5" cy="19.5" r="1.3" fill="currentColor" />
      <circle cx="17" cy="19.5" r="1.3" fill="currentColor" />
    </svg>
  )
}

// No background on any page. Inner pages get the compact phone layout; over the dark
// category film the header turns light.
// Sign in on computers: a word like Menu, or the avatar once signed in. Phones have it in the menu.
function AccountButton({ onAuth }) {
  const { ready, user, profile } = useAccount()
  if (user)
    return (
      <a className="header__account header__account--in" href={href.account} aria-label={`Your account${profile?.first_name ? `, ${profile.first_name}` : ''}`}>
        <Avatar gender={profile?.gender} size={36} />
      </a>
    )
  return (
    <button className="header__account header__signin" onClick={() => onAuth('signin')} style={ready ? undefined : { visibility: 'hidden' }}>
      Sign in
    </button>
  )
}

function Header({ cartCount, onCart, onMenu, onAuth, inner, onDark }) {
  const p = sectionOf('header', 'header')?.props || {}
  const logos = BRANDS.filter((b) => b.inHeader && b.logo)
  return (
    <header className={`header${inner ? ' header--inner' : ''}${onDark ? ' header--onDark' : ''}`}>
      {/* VELEN leads; the brands it stocks sit small and quiet beside it */}
      <div className="header__brand">
        <a href={href.home} className="header__home" aria-label="VELEN home">
          <img className="header__brandmark" src="img/logo-velen.svg" alt="VELEN" />
        </a>
        {p.brandLogos !== false && logos.length > 0 && (
          <span className="header__stock">
            {logos.map((b) => (
              <img key={b.id} src={b.logo} alt={b.name} />
            ))}
          </span>
        )}
      </div>
      <div className="header__right">
        {p.contact !== false && (
          <div className="header__contact">
            {CONTACT.phone && <span>Call us: {CONTACT.phone}</span>}
            {CONTACT.showroom && <span>Showroom: {CONTACT.showroom}</span>}
          </div>
        )}
        {/* cart, then the menu at the far right */}
        <div className="header__actions">
          <AccountButton onAuth={onAuth} />
          <button className="header__cart" onClick={onCart} aria-label={`Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}>
            <CartIcon />
            {cartCount > 0 && <span className="header__count">{cartCount}</span>}
          </button>
          <button className="header__menu" onClick={onMenu} aria-label="Menu">
            <span className="header__menuText">{p.menuLabel || 'Menu'}</span>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M4 8.5h16M4 15.5h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}

// ---------- Cart ----------
// Checkout happens on WhatsApp: the button opens a chat with the store's number (Settings,
// Phone and WhatsApp) with the whole order written out; the customer presses send and the
// store replies to arrange delivery and payment (InstaPay or Vodafone Cash).
const toNumber = (price) => Number(String(price).replace(/,/g, ''))

// wa.me wants the full international number, digits only: 010… becomes 2010…
const waNumber = (raw) => {
  let d = String(raw || '').replace(/\D/g, '')
  if (d.startsWith('00')) d = d.slice(2)
  if (d.startsWith('0')) d = `20${d.slice(1)}`
  return d
}

// Where "in Arish" is measured from: the city centre (Wikipedia, 31.132072 N 33.803376 E). Arish
// covers 308 km2, about a 10 km circle, so 10 km is the default reach; Settings, Delivery changes it.
const ARISH = { lat: 31.132072, lng: 33.803376, km: 10 }
// metres: a fix this close (a phone's GPS, or its Wi-Fi fix, often 65 m) is trusted for the address
const CLOSE = 100
const kmBetween = (a, b) => {
  const rad = (d) => (d * Math.PI) / 180
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(h))
}
// a delivery area is for Arish when the dashboard marks it so; older areas go by their name
const forArish = (z) => z.local ?? (/arish|العريش/i.test(z.name) && !/outside|خارج/i.test(z.name))

// The street address under a close pin, from OpenStreetMap's public Nominatim service: one lookup
// per tap, far under its limit of one request a second for the whole site, credited where it shows.
async function streetAt(lat, lng) {
  const res = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=ar`
  )
  if (!res.ok) return ''
  const { address: a = {} } = await res.json()
  const parts = [
    [a.house_number, a.road].filter(Boolean).join(' '),
    a.neighbourhood || a.quarter || a.suburb || a.hamlet,
    a.city || a.town || a.village || a.county,
    a.state,
  ]
  return [...new Set(parts.filter(Boolean))].join('، ')
}

function PinIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.3" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function PayIcon({ id }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
  if (id === 'vodafone')
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect x="7" y="3" width="10" height="18" rx="2" {...common} />
        <path d="M11 17.5h2" {...common} />
      </svg>
    )
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M4 12h13M13 7l5 5-5 5" {...common} />
      <path d="M4 5v14" {...common} />
    </svg>
  )
}

// cart: { 'id|size': { id, size, qty } }. Added from the stand, a line has no size yet;
// the visitor picks it here. An offer is one line, { offer, qty, sizes: { itemId: size } },
// at the offer price.
const lineKey = (id, size) => `${id}|${size || ''}`
const offerKey = (id) => `offer:${id}`

function Cart({ cart, setCart, onClose, onAuth }) {
  const { user, profile, offer } = useAccount()
  const [placing, setPlacing] = useState(false)
  const [placed, setPlaced] = useState(null) // { number, url } once a signed-in order is saved
  const [saveNote, setSaveNote] = useState('')
  const placedRef = useRef(false)
  // a saved order leaves the cart when the cart closes, so it can't be saved twice
  useEffect(() => () => placedRef.current && setCart({}), [setCart])
  const [method, setMethod] = useState(PAYMENTS[0]?.id || '')
  // where the order goes: the customer's location from the phone, or an address they type
  // gps: { lat, lng, acc (metres), arish, street }, kept only for a close fix (see CLOSE)
  const [gps, setGps] = useState(null)
  const [typing, setTyping] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')
  const [address, setAddress] = useState('')
  const [zoneId, setZoneId] = useState('')
  // typed in: governorate and city, then the address. egypt-areas.json holds Egypt's 27 governorates
  // and 396 cities (public Tech-Labs egypt-governorates-and-cities-db), loaded only when needed
  const [gov, setGov] = useState('')
  const [city, setCity] = useState('')
  const [areas, setAreas] = useState(null)
  // delivery inside Arish is free: until the dashboard has an Arish area, Arish orders get that
  const zones = DELIVERY.zones.some(forArish) ? DELIVERY.zones : [...DELIVERY.zones, { id: 'arish', name: 'Arish', days: '', fee: 0, local: true }]
  const picking = typing // governorate, city and address typed in
  const place = areas?.find((g) => g.en === gov)
  const town = place?.cities.find((c) => c[0] === city)
  const inArish = gps ? gps.arish : picking && city ? gov === 'North Sinai' && city === 'Arish' : null
  const choices = inArish === null ? [] : zones.filter((z) => forArish(z) === inArish)
  const zone =
    inArish === null
      ? null
      : choices.find((z) => z.id === zoneId) ||
        choices[0] || { id: inArish ? 'arish' : 'outside', name: inArish ? 'Arish' : 'Outside Arish', days: '', fee: inArish ? 0 : null }
  const fee = zone && zone.fee != null && zone.fee !== '' ? Number(zone.fee) : null
  const shipping = fee === 0 ? 'Free' : fee == null ? 'To confirm' : `EGP ${egp(fee)}`
  useEffect(() => {
    if (picking && !areas) import('./egypt-areas.json').then((m) => setAreas(m.default))
  }, [picking, areas])
  // A phone's GPS lands within metres; a laptop guesses from the network and can be kilometres off.
  // A close fix fills in the address by itself (typing is optional); a rough one is dropped and the
  // customer types everything.
  const precise = Boolean(gps)
  const located = Boolean(zone && (gps || address.trim()))
  const distance = (m) => (m >= 1000 ? `${Number((m / 1000).toFixed(m < 10000 ? 1 : 0))} km` : `${m} m`)

  const locate = () => {
    if (!navigator.geolocation) {
      setLocError('This browser can’t share your location. Type your address instead.')
      setTyping(true)
      return
    }
    setLocating(true)
    setLocError('')
    // GPS sharpens over a few seconds: keep the closest fix, stop at 50 m or after 10 s
    let best = null
    let done = false
    const stop = () => {
      done = true
      navigator.geolocation.clearWatch(watch)
      clearTimeout(timer)
      setLocating(false)
    }
    const finish = () => {
      if (done) return
      stop()
      if (!best) {
        setTyping(true)
        setLocError('We couldn’t find your location. Type your address instead.')
        return
      }
      const centre = { lat: Number(DELIVERY.local.lat) || ARISH.lat, lng: Number(DELIVERY.local.lng) || ARISH.lng }
      const reach = Number(DELIVERY.local.km) || ARISH.km
      const here = { lat: best.latitude, lng: best.longitude }
      const acc = Math.round(best.accuracy)
      setZoneId('')
      if (acc > CLOSE) {
        setGps(null)
        setTyping(true)
        setLocError(`Your device only gave a rough location (about ${distance(acc)} off). Fill in your address below.`)
        return
      }
      setGps({ ...here, acc, arish: kmBetween(here, centre) <= reach, street: null })
      setTyping(false)
      streetAt(here.lat, here.lng)
        .catch(() => '')
        .then((street) => setGps((g) => (g && g.lat === here.lat ? { ...g, street } : g)))
    }
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        if (!best || coords.accuracy < best.accuracy) best = coords
        if (coords.accuracy <= 50) finish()
      },
      (err) => {
        if (err.code !== 1) return finish()
        if (done) return
        stop()
        setTyping(true)
        setLocError('Location is blocked for this site. Type your address instead.')
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    )
    const timer = setTimeout(finish, 10000)
  }
  const typeInstead = () => {
    setGps(null)
    setZoneId('')
    setTyping(true)
    setLocError('')
  }
  const lines = Object.entries(cart)
    .map(([key, l]) => {
      if (l.offer) {
        const o = OFFERS.find((x) => x.id === l.offer)
        return o && { key, ...l, o, items: o.items.map((id) => PRODUCTS.find((x) => x.id === id)), unit: toNumber(o.price) }
      }
      const p = PRODUCTS.find((x) => x.id === l.id)
      return p && { key, ...l, p, unit: toNumber(p.price) }
    })
    .filter(Boolean)
  const subtotal = lines.reduce((sum, l) => sum + l.unit * l.qty, 0)
  const count = lines.reduce((n, l) => n + l.qty, 0)
  const [missing, setMissing] = useState(false)

  // same rule as the red "Choose" boxes below: every line needs its size before checkout
  const unsized = lines.some((l) =>
    l.o ? l.items.some((it) => it.sizes.length > 1 && !l.sizes?.[it.id]) : l.p.sizes.length > 0 && !l.size
  )
  const pay = PAYMENTS.find((m) => m.id === method)
  // a signed-in customer's first order: the sign-up offer off the items (the database
  // works it out again when the order is saved)
  const discount = user && offer > 0 ? Math.round((subtotal * offer) / 100) : 0
  const total = subtotal - discount + (fee || 0)
  // The order as the customer sends it on WhatsApp: plain text in WhatsApp's own formatting
  // (*bold* headings, a numbered list, the totals in a monospace block so the amounts line up)
  const delivery = [
    fee === 0 ? 'free' : fee == null ? 'shipping to confirm' : `EGP ${egp(fee)}`,
    zone?.days && `arrives in ${zone.days}`,
  ]
    .filter(Boolean)
    .join(', ')
  const deliverTo = picking ? [town?.[0], gov].filter(Boolean).join(', ') : zone?.name || ''
  const writeMessage = (saved) => {
  const off = saved ? Number(saved.discount) || 0 : discount
  const sums = [
    ['Items', `EGP ${egp(subtotal)}`],
    ...(off ? [[`${offer || ACCOUNTS.offer}% off`, `-EGP ${egp(off)}`]] : []),
    ['Delivery', fee === 0 ? 'Free' : fee == null ? 'To confirm' : `EGP ${egp(fee)}`],
    ['Total', `EGP ${egp(saved ? Number(saved.total) : total)}`],
  ]
  const wide = Math.max(...sums.map(([, v]) => v.length))
  const label = Math.max(9, ...sums.map(([k]) => k.length + 2))
  return [
    saved ? `Hi VELEN, I’ve placed order ${saved.number}.` : 'Hi VELEN, I’d like to place this order.',
    '',
    ...(user ? ['*Customer*', ...[fullName(profile), profile?.phone, profile?.email || user.email].filter(Boolean), ''] : []),
    '*Order*',
    ...lines.flatMap((l, i) => {
      if (l.o) {
        const parts = l.items.map((it) => (it.sizes.length > 1 ? `${it.label} size ${l.sizes?.[it.id] || '?'}` : it.label))
        return [
          `${i + 1}. ${l.o.title} (offer)`,
          `   ${parts.join(', ')}`,
          `   Qty ${l.qty}: EGP ${egp(l.unit * l.qty)}, was EGP ${egp(offerWas(l.o) * l.qty)}`,
        ]
      }
      const was = l.p.compareAt ? `, was EGP ${egp(toNumber(l.p.compareAt) * l.qty)}` : ''
      return [`${i + 1}. ${l.p.label}`, `   ${l.size ? `Size ${l.size}, qty` : 'Qty'} ${l.qty}: EGP ${egp(l.unit * l.qty)}${was}`]
    }),
    '',
    '*Delivery*',
    `${deliverTo} (${delivery})`,
    ...address
      .trim()
      .split(/\s*\n\s*/)
      .filter(Boolean),
    ...(precise && gps.street ? [`Map address: ${gps.street}`] : []),
    ...(precise ? [`https://maps.google.com/?q=${gps.lat.toFixed(6)},${gps.lng.toFixed(6)}`, `_Pinned within ${distance(gps.acc)}_`] : []),
    '',
    '*Payment*',
    pay ? pay.name : 'To agree',
    '',
    '```',
    ...sums.map(([k, v]) => `${k.padEnd(label)}${v.padStart(wide)}`),
    '```',
    ...(fee == null ? ['_Delivery fee to be confirmed_'] : []),
  ].join('\n')
  }
  const message = writeMessage(null)
  // the sample number from the starter settings is someone else's: no checkout until the real one is set
  const number = CONTACT.sample?.includes('phone') ? '' : waNumber(CONTACT.phone)
  const waLink = (text) => `https://wa.me/${number}?text=${encodeURIComponent(text)}`
  const whatsapp = waLink(message)

  const checkout = async (e) => {
    if (placed) return // the link now just opens the same message again
    if (!count || unsized || !located) {
      e.preventDefault()
      setMissing(true)
      return
    }
    track('checkout')
    if (!user) return // guests: the link opens WhatsApp as it is
    // Signed in: save the order first, so the message carries its number. The tab is opened
    // inside the click, where browsers allow it, and pointed at WhatsApp once the order is in.
    e.preventDefault()
    const tab = window.open('', '_blank')
    setPlacing(true)
    setSaveNote('')
    let saved = null
    try {
      saved = await account.placeOrder({
        name: fullName(profile),
        phone: profile?.phone || '',
        zone: zone.id,
        payment: method,
        city: deliverTo,
        address: [address.trim().replace(/\s*\n\s*/g, ', '), precise && gps.street].filter(Boolean).join(', '),
        notes: precise ? `Map pin (within ${distance(gps.acc)}): https://maps.google.com/?q=${gps.lat.toFixed(6)},${gps.lng.toFixed(6)}` : '',
        items: lines.map((l) =>
          l.o
            ? { offerId: l.o.id, qty: l.qty, sizes: l.items.map((it) => ({ item: it.label, size: l.sizes?.[it.id] || '' })) }
            : { productId: l.p.id, size: l.size || '', qty: l.qty }
        ),
      })
    } catch {
      setSaveNote('We couldn’t save this order to your account, but the WhatsApp message has everything.')
    }
    const url = waLink(writeMessage(saved))
    if (tab) {
      tab.opener = null
      tab.location.href = url
    } else window.location.href = url
    if (saved) {
      placedRef.current = true
      setPlaced({ number: saved.number, url })
    }
    setPlacing(false)
  }

  const change = (key, step) =>
    setCart((c) => {
      const next = { ...c }
      const q = next[key].qty + step
      if (q <= 0) delete next[key]
      else next[key] = { ...next[key], qty: q }
      return next
    })

  // choosing a size moves the line to that size, merging with one already there
  const pickSize = (key, size) =>
    setCart((c) => {
      const next = { ...c }
      const l = next[key]
      delete next[key]
      const k = lineKey(l.id, size)
      next[k] = { id: l.id, size, qty: (next[k]?.qty || 0) + l.qty }
      return next
    })

  const pickOfferSize = (key, itemId, size) =>
    setCart((c) => ({ ...c, [key]: { ...c[key], sizes: { ...c[key].sizes, [itemId]: size } } }))

  const placeFields = (
    <>
      <label className="cart__field">
        <span>Governorate</span>
        <select
          value={gov}
          disabled={!areas}
          onChange={(e) => {
            setGov(e.target.value)
            setCity('')
            setZoneId('')
          }}
        >
          <option value="" disabled>{areas ? 'Choose' : 'Loading…'}</option>
          {areas?.map((g) => (
            <option key={g.en} value={g.en}>
              {g.en} ({g.ar})
            </option>
          ))}
        </select>
      </label>
      <label className="cart__field">
        <span>City or area</span>
        <select
          value={city}
          disabled={!place}
          onChange={(e) => {
            setCity(e.target.value)
            setZoneId('')
          }}
        >
          <option value="" disabled>Choose</option>
          {place?.cities.map(([en, ar]) => (
            <option key={en} value={en}>
              {en} ({ar})
            </option>
          ))}
          {place && <option value="other">Not in the list</option>}
        </select>
      </label>
    </>
  )
  const zoneField = (
    <label className="cart__field">
      <span>Delivery</span>
      <select value={zone?.id} onChange={(e) => setZoneId(e.target.value)}>
        {choices.map((z) => (
          <option key={z.id} value={z.id}>
            {z.name}{z.days ? `, ${z.days}` : ''}
          </option>
        ))}
      </select>
    </label>
  )
  const addressField = (
    <label className="cart__field">
      <span>{picking ? 'Address: street, building, floor, landmark' : 'Building, floor, apartment (optional)'}</span>
      <textarea rows={picking ? 3 : 2} value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />
    </label>
  )

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  return (
    <div className="cart" role="dialog" aria-modal="true" aria-label="Your cart">
      {/* Left: black — totals, payment and checkout */}
      <aside className="cart__summary">
        <img className="cart__logo" src="img/logo-velen.svg" alt="VELEN" />

        <div className="cart__block">
          <h2 className="cart__label">Order summary</h2>
          <dl className="cart__totals">
            <div>
              <dt>Items ({count})</dt>
              <dd>EGP {egp(subtotal)}</dd>
            </div>
            {discount > 0 && (
              <div className="cart__discount">
                <dt>First order, {offer}% off</dt>
                <dd>−EGP {egp(discount)}</dd>
              </div>
            )}
            <div>
              <dt>{zone ? `Shipping, ${zone.name.replace(/^(Outside|Inside)\b/, (w) => w.toLowerCase())}` : 'Shipping'}</dt>
              <dd>{!count ? '—' : !zone ? 'After your address' : shipping}</dd>
            </div>
            <div className="cart__total">
              <dt>{count && zone && fee == null ? 'Total before shipping' : 'Total'}</dt>
              <dd>EGP {egp(subtotal - discount + (count && fee ? fee : 0))}</dd>
            </div>
          </dl>
          {user ? (
            <p className="cart__who">
              <Avatar gender={profile?.gender} size={24} />
              <span>Ordering as {fullName(profile) || profile?.email || user.email}</span>
            </p>
          ) : (
            ACCOUNTS.open &&
            ACCOUNTS.offer > 0 &&
            count > 0 && (
              <p className="cart__perk">
                <button className="cart__link" onClick={() => onAuth('signup')}>
                  Create an account
                </button>{' '}
                and get {ACCOUNTS.offer}% off this order.
              </p>
            )
          )}
        </div>

        <div className="cart__block cart__where">
          <h2 className="cart__label">Deliver to</h2>
          {gps ? (
            <>
              <div className="cart__pinned">
                <PinIcon />
                <span className="cart__pinnedText">
                  <span className="cart__pinnedName">{gps.arish ? 'In Arish' : 'Outside Arish'}</span>
                  {gps.street !== '' && (
                    <span className="cart__street" dir="auto">
                      {gps.street ?? 'Finding the street…'}
                    </span>
                  )}
                  <span className="cart__pinnedNote">Accurate to about {distance(gps.acc)}. Your map pin goes with the order.</span>
                  {gps.street && <span className="cart__credit">Street from © OpenStreetMap contributors</span>}
                </span>
                <button className="cart__link" onClick={typeInstead}>
                  Change
                </button>
              </div>
              {choices.length > 1 && zoneField}
              {addressField}
            </>
          ) : typing ? (
            <>
              {locError && <p className="cart__note cart__note--inline">{locError}</p>}
              {placeFields}
              {choices.length > 1 && zoneField}
              {addressField}
              <button className="cart__link" onClick={locate} disabled={locating}>
                {locating ? 'Finding you…' : 'Use my location instead'}
              </button>
            </>
          ) : (
            <>
              <button className="cart__locate" onClick={locate} disabled={locating}>
                <PinIcon />
                {locating ? 'Finding you…' : 'Use my location'}
              </button>
              <button className="cart__link" onClick={typeInstead}>
                Type your address instead
              </button>
            </>
          )}
        </div>

        <fieldset className="cart__block cart__pay">
          <legend className="cart__label">Pay with</legend>
          {PAYMENTS.map((m) => (
            <label key={m.id} className={`cart__method ${method === m.id ? 'is-on' : ''}`}>
              <input type="radio" name="pay" value={m.id} checked={method === m.id} onChange={() => setMethod(m.id)} />
              <PayIcon id={m.id} />
              <span className="cart__methodText">
                <span className="cart__methodName">{m.name}</span>
                <span className="cart__methodNote">{m.note}</span>
              </span>
              <span className="cart__radio" aria-hidden="true" />
            </label>
          ))}
        </fieldset>

        <a
          className={`cart__checkout${!count || !number || placing ? ' is-off' : ''}`}
          href={placed ? placed.url : count && number ? whatsapp : undefined}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!count || !number || placing || undefined}
          onClick={checkout}
        >
          {placing ? 'Saving your order…' : placed ? 'Open WhatsApp again' : 'Checkout on WhatsApp'}
        </a>
        {placed ? (
          <p className="cart__note cart__note--done" role="status">
            Order {placed.number} is saved to <a href="#/account" onClick={onClose}>your account</a>. Send the WhatsApp message, and we reply to
            confirm delivery and payment.
          </p>
        ) : saveNote ? (
          <p className="cart__note" role="status">{saveNote}</p>
        ) : missing && (unsized || !located) ? (
          <p className="cart__note cart__note--error" role="alert">
            {unsized
              ? 'Pick a size for every item first.'
              : !gps && !typing
                ? 'Add where we deliver: use your location or type your address.'
                : picking && !gov
                  ? 'Choose your governorate.'
                  : picking && !city
                    ? 'Choose your city or area.'
                    : 'Write your address: street, building, floor.'}
          </p>
        ) : (
          count > 0 && (
            <p className="cart__note">
              {number
                ? 'WhatsApp opens with your order written out. Send it, and we reply to arrange delivery and payment.'
                : 'Ordering opens soon.'}
            </p>
          )
        )}
      </aside>

      {/* Right: the room's colours — what's in the bag */}
      <section className="cart__items">
        <header className="cart__head">
          <h1 className="cart__title">Your cart</h1>
          <button className="cart__close" onClick={onClose} aria-label="Close cart">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </header>

        {lines.length === 0 ? (
          <div className="cart__empty">
            <p>Your cart is empty.</p>
            <button className="cart__back" onClick={onClose}>
              Back to the shop
            </button>
          </div>
        ) : (
          <ul className="cart__list">
            {lines.map(({ key, p, o, items, sizes, size, qty, unit }) => o ? (
              <li key={key} className="cart__item cart__item--offer">
                <div className="cart__thumb cart__thumb--offer">
                  {items.map((it) => (
                    <img key={it.id} src={it.image} alt="" draggable="false" />
                  ))}
                </div>
                <div className="cart__info">
                  <p className="cart__name">
                    <a href={href.home} onClick={onClose}>{o.title}</a>
                  </p>
                  <p className="cart__unit">
                    Offer EGP {o.price} <s className="cart__was">EGP {egp(offerWas(o))}</s>
                  </p>
                  {items.filter((it) => it.sizes.length > 1).map((it) => (
                    <label key={it.id} className={`cart__size ${sizes?.[it.id] ? '' : 'is-missing'}`}>
                      <span>{items.length > 1 ? `${it.label}, size` : 'Size'}</span>
                      <select value={sizes?.[it.id] || ''} onChange={(e) => pickOfferSize(key, it.id, e.target.value)}>
                        {!sizes?.[it.id] && <option value="" disabled>Choose</option>}
                        {it.sizes.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                  <div className="cart__qty">
                    <button onClick={() => change(key, -1)} aria-label={`One less ${o.title}`}>
                      −
                    </button>
                    <span aria-live="polite">{qty}</span>
                    <button onClick={() => change(key, 1)} aria-label={`One more ${o.title}`}>
                      +
                    </button>
                  </div>
                </div>
                <div className="cart__line">
                  <p className="cart__lineTotal">EGP {egp(unit * qty)}</p>
                  <button className="cart__remove" onClick={() => change(key, -qty)}>
                    Remove
                  </button>
                </div>
              </li>
            ) : (
              <li key={key} className="cart__item">
                <div className="cart__thumb">
                  <img src={p.image} alt="" draggable="false" />
                </div>
                <div className="cart__info">
                  <p className="cart__name">
                    <a href={href.product(p.id)} onClick={onClose}>{p.label}</a>
                  </p>
                  <p className="cart__unit">EGP {p.price}</p>
                  <label className={`cart__size ${size ? '' : 'is-missing'}`}>
                    <span>Size</span>
                    <select value={size || ''} onChange={(e) => pickSize(key, e.target.value)}>
                      {!size && <option value="" disabled>Choose</option>}
                      {p.sizes.map((s) => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </label>
                  <div className="cart__qty">
                    <button onClick={() => change(key, -1)} aria-label={`One less ${p.label}`}>
                      −
                    </button>
                    <span aria-live="polite">{qty}</span>
                    <button onClick={() => change(key, 1)} aria-label={`One more ${p.label}`}>
                      +
                    </button>
                  </div>
                </div>
                <div className="cart__line">
                  <p className="cart__lineTotal">EGP {egp(unit * qty)}</p>
                  <button className="cart__remove" onClick={() => change(key, -qty)}>
                    Remove
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

// ---------- Category rows: text on one side, a looping clip on the other ----------
// Mock-up content: the clips and wording are stand-ins until the real ones arrive.
// A muted clip that only plays while it is on screen
export function Clip({ src, poster }) {
  const ref = useRef(null)
  useEffect(() => {
    const v = ref.current
    const io = new IntersectionObserver(
      ([e]) => (e.isIntersecting ? v.play().catch(() => {}) : v.pause()),
      { threshold: 0.25 }
    )
    io.observe(v)
    return () => io.disconnect()
  }, [])
  return <video ref={ref} className="row__video" src={src} poster={poster} muted loop playsInline preload="none" />
}

// The promises (Figma Make layout). Edited in the dashboard on the home page; other pages
// show the same ones through a "Promises (same as home)" section.
export function Promises({ p }) {
  const ref = useRef(null)
  const props = p || sectionOf('home', 'promises')?.props || { items: [] }
  const items = props.items || []
  useEffect(() => {
    const cols = ref.current?.querySelectorAll('.promise') || []
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) }
      }),
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' }
    )
    cols.forEach((c) => io.observe(c))

    return () => io.disconnect()
  }, [items.length])
  if (!items.length) return null
  return (
    <section className={`promises${props.circleFirst === false ? ' promises--plain' : ''}`} ref={ref} aria-label={props.heading || 'Promises'}>
      {props.heading && <h2 className="promises__eyebrow">{props.heading}</h2>}
      <div className="promises__grid">
        {items.map((item, i) => {
          const pay = String(item.extra || '').split(',').map((x) => x.trim()).filter(Boolean)
          return (
            <article className="promise" key={i} style={{ '--i': i }}>
              <p className="promise__n" aria-hidden="true">{String(i + 1).padStart(2, '0')}</p>
              <div className="promise__body">
                <h3 className="promise__title">
                  <span className="promise__mark">
                    <svg viewBox="0 0 240 112" preserveAspectRatio="none" aria-hidden="true">
                      <path pathLength="1" d="M8 59C8 18 43 7 119 6c79-1 112 14 113 50 1 36-37 49-113 50C43 107 6 94 8 59Z" />
                    </svg>
                    <span>{fill(item.title)}</span>
                  </span>
                </h3>
                <p className="promise__line">{fill(item.line)}</p>
                {pay.length > 0 && (
                  <ul className="promise__pay" aria-label={item.title}>
                    {pay.map((x) => <li key={x}>{fill(x)}</li>)}
                  </ul>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </section>
  )
}

// Layout from the user's "Shop the collection" design: label bars above and
// below, and one card per category with its clip filling it. Each card is a link.
export function CategoryRows({ p }) {
  const cats = (p.categories?.length ? p.categories.map((id) => CATEGORIES.find((c) => c.id === id)) : CATEGORIES).filter(Boolean)
  if (!cats.length) return null
  return (
    <section className="shop" aria-label={p.topLeft || 'Shop the collection'}>
      {(p.topLeft || p.topRight) && (
        <div className="shop__bar">
          <h2>{p.topLeft}</h2>
          <span>{p.topRight}</span>
        </div>
      )}
      <div className={`shop__grid shop__grid--n${cats.length}`}>
        {cats.map((c, i) => (
          <a key={c.id} className={`shop-card shop-card--${c.id}`} href={href.category(c.id)}>
            {c.film ? <Clip src={c.film} poster={c.poster} /> : c.poster && <img className="row__video" src={c.poster} alt="" />}
            <span className="shop-card__label">{String(i + 1).padStart(2, '0')} / {c.label}</span>
            <span className="shop-card__body">
              <span className="shop-card__name">{c.name}</span>
              <span className="shop-card__foot">
                <span className="shop-card__line">{c.line}</span>
                <span className="shop-card__cta">
                  {(p.cta || 'Shop {category}').replace(/\{category\}/g, c.name)}
                  <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
                    <path d="M3 9l6-6M4 3h5v5" fill="none" stroke="currentColor" strokeWidth="1.3" />
                  </svg>
                </span>
              </span>
            </span>
          </a>
        ))}
      </div>
      {(p.bottomLeft || p.bottomRight) && (
        <div className="shop__bar">
          <span>{p.bottomLeft}</span>
          <span>{p.bottomRight}</span>
        </div>
      )}
    </section>
  )
}

// ---------- Footer ----------
// Columns of links from the dashboard. A link with no address is plain text, and
// {phone}, {showroom} and {payments} stand for the store's details.
function Footer() {
  const p = sectionOf('footer', 'footer')?.props || {}
  return (
    <footer className="footer">
      <nav className="footer__cols" aria-label="Footer">
        {(p.columns || []).map((col, i) => (
          <div key={i}>
            {col.title && <h3>{col.title}</h3>}
            {(col.links || []).map((l, j) => {
              const to = toHref(l.to)
              const label = fill(l.label)
              if (!label) return null
              return to ? (
                <a key={j} href={to} {...(/^https?:/.test(to) ? { target: '_blank', rel: 'noreferrer' } : {})}>
                  {label}
                </a>
              ) : (
                <p key={j}>{label}</p>
              )
            })}
          </div>
        ))}
      </nav>
      <div className="footer__base">
        <span>© {new Date().getFullYear()} {CONTACT.name || 'VELEN'}</span>
        {p.tagline && <span>{p.tagline}</span>}
      </div>
      {/* the wordmark runs edge to edge, with a strip of black under it */}
      {p.wordmark !== false && <img className="footer__mark" src="img/logo-velen.svg" alt="" aria-hidden="true" />}
    </footer>
  )
}

// ---------- Full-width film under the hero ----------
// Wide cut on desktop, vertical cut on phones. Muted so browsers allow autoplay;
// it only loads and plays while it is on screen.
export function Film({ p }) {
  const ref = useRef(null)
  const [tall] = useState(() => window.matchMedia('(orientation: portrait)').matches) // phones and upright tablets get the 9:16 cut
  // Browsers only let a page start sound after the visitor has clicked or tapped
  // somewhere on it (scrolling doesn't count). So the film tries to play with its
  // soundtrack; if the browser refuses, it plays muted and the sound button shows.
  const [muted, setMuted] = useState(false)
  const inView = useRef(false)
  const userChose = useRef(false) // once the visitor uses the sound button, respect it

  const start = useCallback(() => {
    const v = ref.current
    v.muted = false
    v.play()
      .then(() => setMuted(false))
      .catch(() => {
        v.muted = true
        setMuted(true)
        v.play().catch(() => {})
      })
  }, [])

  useEffect(() => {
    const v = ref.current
    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting
        if (entry.isIntersecting) userChose.current && v.muted ? v.play().catch(() => {}) : start()
        else v.pause()
      },
      { threshold: 0.35 }
    )
    io.observe(v)
    // the first click or tap anywhere unlocks sound; if the film is on screen, turn it on
    const unlock = (e) => {
      if (e.target.closest?.('.film__sound, .film__watch')) return // these buttons handle themselves
      if (inView.current && v.muted && !userChose.current) start()
    }
    window.addEventListener('pointerdown', unlock)
    window.addEventListener('keydown', unlock)
    return () => {
      io.disconnect()
      window.removeEventListener('pointerdown', unlock)
      window.removeEventListener('keydown', unlock)
    }
  }, [start])

  const toggle = () => {
    const v = ref.current
    userChose.current = true
    v.muted = !v.muted
    setMuted(v.muted)
    if (v.paused) v.play().catch(() => {})
  }

  // "Watch the film": the whole film, from the start, with sound, full screen.
  // Full screen shows it uncropped, since the section crops it to its box.
  const watch = () => {
    const v = ref.current
    userChose.current = true
    v.currentTime = 0
    v.muted = false
    setMuted(false)
    v.play().catch(() => {})
    if (v.requestFullscreen) v.requestFullscreen().catch(() => {})
    else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen() // iPhone Safari
  }

  // the phone cut where there is one, the wide cut otherwise
  const kind = tall && p.videoPhone ? '9x16' : '16x9'
  const src = kind === '9x16' ? p.videoPhone : p.video || p.videoPhone
  const poster = kind === '9x16' ? p.posterPhone || p.poster : p.poster || p.posterPhone
  const lines = String(p.headline || '').split('\n')
  // Layout from the user's "Film transition" design: labels above and below,
  // the film filling a wide box, headline and links laid over it.
  return (
    <section className={`film film--${kind}`} aria-label={p.headline ? lines.join(' ') : 'Film'} style={{ '--shade': (Number(p.shade ?? 18) / 100).toFixed(2) }}>
      {(p.topLeft || p.topRight) && (
        <div className="film__bar">
          <span>{p.topLeft}</span>
          <span>{p.topRight}</span>
        </div>
      )}
      <div className="film__box">
        <video ref={ref} className="film__video" src={src} poster={poster} loop playsInline preload="none" />
        <div className="film__copy">
          {p.headline && (
            <h2 className="film__title">
              {lines.map((l, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {l}
                </span>
              ))}
            </h2>
          )}
          {p.line && <p className="film__line">{p.line}</p>}
          {p.button && (
            <button className="film__watch" onClick={watch}>
              {p.button}
              <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
                <path d="M3 9l6-6M4 3h5v5" fill="none" stroke="currentColor" strokeWidth="1.3" />
              </svg>
            </button>
          )}
        </div>
        <button className="film__sound" onClick={toggle} aria-pressed={!muted}>
          {muted ? 'Sound off' : 'Sound on'}
        </button>
      </div>
      {(p.bottomLeft || p.bottomRight) && (
        <div className="film__bar">
          <span>{p.bottomLeft}</span>
          <span>{p.bottomRight}</span>
        </div>
      )}
    </section>
  )
}

// ---------- The stand: the room with one product at a time ----------
// Its products, in order, and what hangs on the wall come from the dashboard's
// "Product stand" section.
export function Stand({ p, onAdd, header, showIntro, inline }) {
  const Wrap = inline ? 'div' : 'main' // a stand lower down a page sits inside that page's main
  const items = useMemo(() => {
    const picked = (p.products || []).map((id) => PRODUCTS.find((x) => x.id === id)).filter(Boolean)
    return picked.length ? picked : SHOES.length ? SHOES : PRODUCTS
  }, [p.products])
  const N = items.length
  // shown: the product on the stand. leaving: the one sliding off, until its slide ends.
  // Next slides the current product off to the left and brings the new one in from the right;
  // previous does the opposite.
  // dir 'drop': the first product falls onto the stand when the site opens
  const [view, setView] = useState({ shown: 0, leaving: null, dir: 'drop', key: 0 })
  const [intro, setIntro] = useState(showIntro && p.intro !== false)
  const endIntro = useCallback(() => {
    introPending = false
    setIntro(false)
  }, [])

  const go = useCallback((step) => {
    if (N < 2) return
    setView((v) => ({
      shown: (((v.shown + step) % N) + N) % N,
      leaving: v.shown,
      dir: step > 0 ? 'next' : 'prev',
      key: v.key + 1,
    }))
  }, [N])

  // Load every product photo up front so a slide never waits on a download
  useEffect(() => {
    items.forEach((item) => {
      const img = new Image()
      img.src = item.image
    })
  }, [items])

  const clearLeaving = useCallback(() => setView((v) => ({ ...v, leaving: null })), [])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [go])

  // Swipe on touch screens
  const touch = useRef(null)
  const onTouchStart = (e) => {
    touch.current = e.touches[0].clientX
  }
  const onTouchEnd = (e) => {
    if (touch.current == null) return
    const dx = e.changedTouches[0].clientX - touch.current
    touch.current = null
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
  }

  const { shown, leaving, dir, key } = view
  if (!N) return header || null

  return (
    <Wrap className="page">
      <section className="stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <h1 className="sr-only">VELEN. A class above.</h1>

        {/* The room: a real photo of a plaster wall and floor */}
        <div className="room" aria-hidden="true">
          <img className="room__photo" src="img/room.webp" alt="" draggable="false" />
          {/* Framed painting hanging on the back wall, left of the stand */}
          {p.painting !== false && <img className="room__painting" src="img/painting.webp" alt="" draggable="false" />}
        </div>

        {/* Warm yellow light from above, falling off toward the edges of the room */}
        <span className="balance" aria-hidden="true" />
        <span className="falloff" aria-hidden="true" />
        <span className="tint" aria-hidden="true" />
        <span className="bounce" aria-hidden="true" />

        {/* Dripping X-eyed smiley sprayed on the wall, right of the stand. It sits above the
            light layers and is multiplied into everything under it, so it reads as paint. */}
        {p.smiley !== false && <span className="room__smiley" style={{ '--src': maskUrl('img/smiley.webp') }} aria-hidden="true" />}

        {/* Round white floor stand; the product stands on its top */}
        <div className="podium">
          <span className="podium__shadow" aria-hidden="true" />
          <img className="podium__img" src="img/podium.webp" alt="" aria-hidden="true" draggable="false" />
          <span className="podium__shade" style={{ '--src': maskUrl('img/podium.webp') }} aria-hidden="true" />
          <span className="podium__relight" style={{ '--src': maskUrl('img/podium.webp') }} aria-hidden="true" />
          <span className="podium__grade" style={{ '--src': maskUrl('img/podium.webp') }} aria-hidden="true" />
          <span className="podium__contact" aria-hidden="true" />

          {leaving != null && (
            <Product
              key={`out-${key}`}
              item={items[leaving]}
              motion={dir === 'next' ? 'out-left' : 'out-right'}
              onDone={clearLeaving}
            />
          )}
          <Product
            key={`in-${key}`}
            item={items[shown]}
            motion={dir === 'drop' ? 'drop' : dir === 'next' ? 'in-right' : 'in-left'}
          />
        </div>

        {/* Camera grain over the whole picture, like a real photo */}
        <span className="grain" aria-hidden="true" />

        {/* Price printed on the wall, with an add-to-cart button printed the same way.
            Keyed by product so it re-prints with each switch. */}
        {p.showPrice !== false && (
          <div className="wallprint" key={`price-${shown}`}>
            <p className="wallprint__price">
              <span className="wallprint__cur">EGP</span> {items[shown].price}
            </p>
            <button className="wallprint__add" onClick={() => onAdd(items[shown].id, null)}>
              Add to cart
            </button>
          </div>
        )}

        {N > 1 && <Arrow dir="left" onClick={() => go(-1)} />}
        {N > 1 && <Arrow dir="right" onClick={() => go(1)} />}
        <p className="sr-only" aria-live="polite">{items[shown].label}, {shown + 1} of {N}</p>
      </section>
      {header}
      {intro && <Intro onDone={endIntro} />}
    </Wrap>
  )
}

// ---------- Home: the sections of the home page, in the dashboard's order ----------
// The header floats over the first section when that is the stand.
function Home({ onAdd, onAddOffer, header, showIntro }) {
  const sections = sectionsOf('home')
  const [first, ...rest] = sections
  if (first?.type === 'hero')
    return (
      <>
        <Stand p={first.props} onAdd={onAdd} header={header} showIntro={showIntro} />
        <Sections list={rest} ctx={{ onAdd, onAddOffer }} />
      </>
    )
  return (
    <>
      {header}
      <Sections list={sections} ctx={{ onAdd, onAddOffer }} />
    </>
  )
}

// The intro plays once, and only when the site is opened on the home page
let introPending = !window.location.hash.replace(/^#\/?/, '')

export default function App() {
  const route = useRoute()
  const [cart, setCart] = useState({})
  const [cartOpen, setCartOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [authView, setAuthView] = useState(null) // 'signin' or 'signup' while the account dialog is open
  const closeAuth = useCallback(() => setAuthView(null), [])
  const openAuth = useCallback((view) => {
    setMenuOpen(false)
    setCartOpen(false)
    setAuthView(view)
  }, [])
  useEffect(() => startAccount(), [])
  const cartCount = Object.values(cart).reduce((n, l) => n + l.qty, 0)
  const closeCart = useCallback(() => setCartOpen(false), [])
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  const addOffer = useCallback((id) => {
    track('add_to_cart', { product: `offer:${id}` })
    setCart((c) => {
      const k = offerKey(id)
      return { ...c, [k]: { offer: id, qty: (c[k]?.qty || 0) + 1, sizes: c[k]?.sizes || {} } }
    })
    setCartOpen(true)
  }, [])

  const add = useCallback((id, size) => {
    track('add_to_cart', { product: id })
    setCart((c) => {
      const k = lineKey(id, size)
      return { ...c, [k]: { id, size, qty: (c[k]?.qty || 0) + 1 } }
    })
  }, [])

  // a new page closes anything that was open over the last one, and counts as a visit
  useEffect(() => {
    setMenuOpen(false)
    setCartOpen(false)
    setAuthView(null)
    track('page_view')
    if (route.page === 'product') track('product_view', { product: route.id })
  }, [route.page, route.id])

  const home = route.page === 'home'
  const custom = route.page === 'custom' ? pageByPath(route.id) : null
  // a page made in the dashboard that starts with the stand gets the home page's floating header
  const standFirst = custom && sectionsOf(custom.id)[0]?.type === 'hero'
  const header = (
    <Header
      cartCount={cartCount}
      onCart={() => setCartOpen(true)}
      onMenu={() => setMenuOpen(true)}
      onAuth={openAuth}
      inner={!home && !standFirst}
      onDark={route.page === 'category' && sectionsOf('category')[0]?.type === 'categoryHero'}
    />
  )

  return (
    <>
      {home ? (
        <Home key="home" onAdd={add} onAddOffer={addOffer} header={header} showIntro={introPending} />
      ) : standFirst ? (
        <CustomPage key={`custom-${route.id}`} page={custom} header={header} ctx={{ onAdd: add, onAddOffer: addOffer }} />
      ) : (
        <>
          {header}
          <main className={`inner inner--${route.page}`} key={`${route.page}-${route.id}`}>
            {route.page === 'category' && <CategoryPage id={route.id} ctx={{ onAdd: add, onAddOffer: addOffer }} />}
            {route.page === 'product' && <ProductPage id={route.id} onAdd={add} onOpenCart={() => setCartOpen(true)} ctx={{ onAdd: add, onAddOffer: addOffer }} />}
            {route.page === 'help' && <HelpPage section={route.id} ctx={{ onAdd: add, onAddOffer: addOffer }} />}
            {route.page === 'account' && <AccountPage onAuth={openAuth} />}
            {route.page === 'custom' && <CustomPage page={custom} ctx={{ onAdd: add, onAddOffer: addOffer }} />}
          </main>
        </>
      )}
      <Footer />
      {menuOpen && <Menu onClose={closeMenu} route={route} onAuth={openAuth} />}
      {cartOpen && <Cart cart={cart} setCart={setCart} onClose={closeCart} onAuth={openAuth} />}
      {authView && <AuthDialog start={authView} onClose={closeAuth} />}
    </>
  )
}
