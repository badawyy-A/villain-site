import { useCallback, useEffect, useRef, useState } from 'react'
import { CATEGORIES, CONTACT, DELIVERY, OFFERS, PRODUCTS, SHOES } from './content'
import { href, useRoute } from './router'
import { CategoryPage, HelpPage, Menu, ProductPage } from './pages'
import { OffersPage, offerWas } from './offers'

const N = SHOES.length // the shoes take turns on the stand
// mask urls must be absolute: a relative url() in a custom property resolves against the CSS file
export const maskUrl = (path) => `url(${new URL(path, document.baseURI).href})`

const ZOOM = 2.6 // how much the hover lens magnifies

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

function Header({ cartCount, onCart, onMenu, solid }) {
  return (
    <header className={`header${solid ? ' header--solid' : ''}`}>
      {/* VELEN leads; the brands it stocks sit small and quiet beside it */}
      <div className="header__brand">
        <a href={href.home} className="header__home" aria-label="VELEN home">
          <img className="header__brandmark" src="img/logo-velen.svg" alt="VELEN" />
        </a>
        <span className="header__stock">
          <img src="img/logo-nike.png" alt="Nike" />
          <img src="img/logo-jordan.png" alt="Jordan" />
        </span>
      </div>
      <div className="header__right">
        <div className="header__contact">
          <span>Call us: {CONTACT.phone}</span>
          <span>Showroom: {CONTACT.showroom}</span>
        </div>
        {/* cart, then the menu at the far right */}
        <div className="header__actions">
          <button className="header__cart" onClick={onCart} aria-label={`Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}>
            <CartIcon />
            {cartCount > 0 && <span className="header__count">{cartCount}</span>}
          </button>
          <button className="header__menu" onClick={onMenu} aria-label="Menu">
            <span className="header__menuText">Menu</span>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M4 8.5h16M4 15.5h16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  )
}

// ---------- Cart (design mock-up: nothing is charged or sent) ----------
const toNumber = (price) => Number(String(price).replace(/,/g, ''))
const egp = (n) => n.toLocaleString('en-US')

const PAYMENT_METHODS = [
  { id: 'instapay', name: 'InstaPay', note: 'Transfer from any Egyptian bank app' },
  { id: 'vodafone', name: 'Vodafone Cash', note: 'Pay from your Vodafone Cash wallet' },
  { id: 'card', name: 'Card', note: 'Visa or Mastercard' },
]

function PayIcon({ id }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round' }
  if (id === 'card')
    return (
      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
        <rect x="3" y="5.5" width="18" height="13" rx="2" {...common} />
        <path d="M3 10h18M7 15h4" {...common} />
      </svg>
    )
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

function Cart({ cart, setCart, onClose }) {
  const [method, setMethod] = useState('instapay')
  const lines = Object.entries(cart).map(([key, l]) => {
    if (l.offer) {
      const o = OFFERS.find((x) => x.id === l.offer)
      return { key, ...l, o, items: o.items.map((id) => PRODUCTS.find((x) => x.id === id)), unit: toNumber(o.price) }
    }
    const p = PRODUCTS.find((x) => x.id === l.id)
    return { key, ...l, p, unit: toNumber(p.price) }
  })
  const subtotal = lines.reduce((sum, l) => sum + l.unit * l.qty, 0)
  const count = lines.reduce((n, l) => n + l.qty, 0)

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
            <div>
              <dt>Shipping, outside Arish</dt>
              <dd>{count ? `EGP ${DELIVERY.fee}` : '—'}</dd>
            </div>
            <div className="cart__total">
              <dt>Total</dt>
              <dd>EGP {egp(subtotal + (count ? DELIVERY.fee : 0))}</dd>
            </div>
          </dl>
        </div>

        <fieldset className="cart__block cart__pay">
          <legend className="cart__label">Pay with</legend>
          {PAYMENT_METHODS.map((m) => (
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

        <button className="cart__checkout" disabled={!count}>
          Checkout
        </button>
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
                    <a href={href.offers} onClick={onClose}>{o.title}</a>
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

// The four promises, between the film and the categories (Figma Make layout)
const PROMISES = [
  { n: '01', title: 'Original', line: 'Every pair is authentic, or your money back.' },
  { n: '02', title: 'Delivery across Egypt', line: '3 days anywhere outside Arish. 60 EGP shipping.' },
  { n: '03', title: 'Pay your way', line: 'Choose the payment method that works for you.', pay: ['InstaPay', 'Vodafone Cash'] },
  { n: '04', title: 'Check before you keep', line: "Inspect your pair at the door. Don't like it? Don't take it." },
]

// Each column reveals once when it scrolls in and stays; nothing replays on scroll back
export function Promises() {
  const ref = useRef(null)
  useEffect(() => {
    const cols = ref.current.querySelectorAll('.promise')
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) }
      }),
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' }
    )
    cols.forEach((c) => io.observe(c))

    return () => io.disconnect()
  }, [])
  return (
    <section className="promises" ref={ref} aria-labelledby="promises-title">
      <h2 className="promises__eyebrow" id="promises-title">The VELEN promise</h2>
      <div className="promises__grid">
        {PROMISES.map((p, i) => (
          <article className="promise" key={p.n} style={{ '--i': i }}>
            <p className="promise__n" aria-hidden="true">{p.n}</p>
            <div className="promise__body">
              <h3 className="promise__title">
                <span className="promise__mark">
                  <svg viewBox="0 0 240 112" preserveAspectRatio="none" aria-hidden="true">
                    <path pathLength="1" d="M8 59C8 18 43 7 119 6c79-1 112 14 113 50 1 36-37 49-113 50C43 107 6 94 8 59Z" />
                  </svg>
                  <span>{p.title}</span>
                </span>
              </h3>
              <p className="promise__line">{p.line}</p>
              {p.pay && (
                <ul className="promise__pay" aria-label="Accepted payment methods">
                  {p.pay.map((x) => <li key={x}>{x}</li>)}
                </ul>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}

// Placeholder for the offers section until the real offers are ready
// Placeholder for the offers section; the word opens the offers page
function Offers() {
  return (
    <section className="offers" aria-labelledby="offers-title">
      <h2 className="offers__word" id="offers-title">
        <a href={href.offers}>Offers</a>
      </h2>
    </section>
  )
}

// Layout from the user's "Shop the collection" design: label bars above and
// below, and one card per category with its clip filling it. Each card is a link.
function CategoryRows() {
  return (
    <section className="shop" aria-labelledby="shop-title">
      <div className="shop__bar">
        <h2 id="shop-title">03 / Build your rotation</h2>
        <span>The pairs. The finishing touches.</span>
      </div>
      <div className="shop__grid">
        {CATEGORIES.map((c, i) => (
          <a key={c.id} className={`shop-card shop-card--${c.id}`} href={href.category(c.id)}>
            <Clip src={`video/cat-${c.id}.mp4`} poster={`video/cat-${c.id}.jpg`} />
            <span className="shop-card__label">0{i + 1} / {c.label}</span>
            <span className="shop-card__body">
              <span className="shop-card__name">{c.name}</span>
              <span className="shop-card__foot">
                <span className="shop-card__line">{c.line}</span>
                <span className="shop-card__cta">
                  Shop {c.name}
                  <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
                    <path d="M3 9l6-6M4 3h5v5" fill="none" stroke="currentColor" strokeWidth="1.3" />
                  </svg>
                </span>
              </span>
            </span>
          </a>
        ))}
      </div>
      <div className="shop__bar">
        <span>Good style starts from the ground up.</span>
        <span>A class above.</span>
      </div>
    </section>
  )
}

// ---------- Footer ----------
function Footer() {
  return (
    <footer className="footer">
      <nav className="footer__cols" aria-label="Footer">
        <div>
          <h3>Shop</h3>
          <a href={href.category('shoes')}>Shoes</a>
          <a href={href.category('socks')}>Socks</a>
        </div>
        <div>
          <h3>Help</h3>
          <a href={href.help('contact')}>Track order</a>
          <a href={href.help('sizes')}>Size guide</a>
          <a href={href.help('shipping')}>Shipping and returns</a>
          <a href={href.help('contact')}>Contact</a>
        </div>
        <div>
          <h3>Showroom</h3>
          <p>{CONTACT.showroom}</p>
          <p>{CONTACT.phone}</p>
        </div>
        <div>
          <h3>We accept</h3>
          <p>{PAYMENT_METHODS.map((m) => m.name).join(', ')}</p>
        </div>
      </nav>
      <div className="footer__base">
        <span>© {new Date().getFullYear()} VELEN</span>
        <span>A class above.</span>
      </div>
      {/* the wordmark runs edge to edge, with a strip of black under it */}
      <img className="footer__mark" src="img/logo-velen.svg" alt="" aria-hidden="true" />
    </footer>
  )
}

// ---------- Full-width film under the hero ----------
// Wide cut on desktop, vertical cut on phones. Muted so browsers allow autoplay;
// it only loads and plays while it is on screen.
function Film() {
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

  const kind = tall ? '9x16' : '16x9'
  // Layout from the user's "Film transition" design: labels above and below,
  // the film filling a wide box, headline and links laid over it.
  return (
    <section className={`film film--${kind}`} aria-labelledby="film-title">
      <div className="film__bar">
        <span>01 / A VELEN film</span>
        <span>From the showroom to the streets</span>
      </div>
      <div className="film__box">
        <video
          ref={ref}
          className="film__video"
          src={`video/film-${kind}.mp4`}
          poster={`video/poster-${kind}.jpg`}
          loop
          playsInline
          preload="none"
        />
        <div className="film__copy">
          <h2 className="film__title" id="film-title">Off the stand.<br />Into the street.</h2>
          <p className="film__line">A different perspective. The same obsession.</p>
          <button className="film__watch" onClick={watch}>
            Watch the film
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <path d="M3 9l6-6M4 3h5v5" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </button>
        </div>
        <button className="film__sound" onClick={toggle} aria-pressed={!muted}>
          {muted ? 'Sound off' : 'Sound on'}
        </button>
      </div>
      <div className="film__bar">
        <span>The culture continues below</span>
        <span>VELEN / 001</span>
      </div>
    </section>
  )
}

// ---------- Home: the stand, the film, offers, the shop, the promise ----------
function Home({ onAdd, header, showIntro }) {
  // shown: the product on the stand. leaving: the one sliding off, until its slide ends.
  // Next slides the current product off to the left and brings the new one in from the right;
  // previous does the opposite.
  // dir 'drop': the first product falls onto the stand when the site opens
  const [view, setView] = useState({ shown: 0, leaving: null, dir: 'drop', key: 0 })
  const [intro, setIntro] = useState(showIntro)
  const endIntro = useCallback(() => {
    introPending = false
    setIntro(false)
  }, [])

  const go = useCallback((step) => {
    setView((v) => ({
      shown: (((v.shown + step) % N) + N) % N,
      leaving: v.shown,
      dir: step > 0 ? 'next' : 'prev',
      key: v.key + 1,
    }))
  }, [])

  // Load every product photo up front so a slide never waits on a download
  useEffect(() => {
    SHOES.forEach((item) => {
      const img = new Image()
      img.src = item.image
    })
  }, [])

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

  return (
    <>
    <main className="page">
      <section className="stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <h1 className="sr-only">VELEN. A class above.</h1>

        {/* The room: a real photo of a plaster wall and floor */}
        <div className="room" aria-hidden="true">
          <img className="room__photo" src="img/room.webp" alt="" draggable="false" />
          {/* Framed painting hanging on the back wall, left of the stand */}
          <img className="room__painting" src="img/painting.webp" alt="" draggable="false" />
        </div>

        {/* Warm yellow light from above, falling off toward the edges of the room */}
        <span className="balance" aria-hidden="true" />
        <span className="falloff" aria-hidden="true" />
        <span className="tint" aria-hidden="true" />
        <span className="bounce" aria-hidden="true" />

        {/* Dripping X-eyed smiley sprayed on the wall, right of the stand. It sits above the
            light layers and is multiplied into everything under it, so it reads as paint. */}
        <span className="room__smiley" style={{ '--src': maskUrl('img/smiley.webp') }} aria-hidden="true" />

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
              item={SHOES[leaving]}
              motion={dir === 'next' ? 'out-left' : 'out-right'}
              onDone={clearLeaving}
            />
          )}
          <Product
            key={`in-${key}`}
            item={SHOES[shown]}
            motion={dir === 'drop' ? 'drop' : dir === 'next' ? 'in-right' : 'in-left'}
          />
        </div>

        {/* Camera grain over the whole picture, like a real photo */}
        <span className="grain" aria-hidden="true" />

        {/* Price printed on the wall, with an add-to-cart button printed the same way.
            Keyed by product so it re-prints with each switch. */}
        <div className="wallprint" key={`price-${shown}`}>
          <p className="wallprint__price">
            <span className="wallprint__cur">EGP</span> {SHOES[shown].price}
          </p>
          <button className="wallprint__add" onClick={() => onAdd(SHOES[shown].id, null)}>
            Add to cart
          </button>
        </div>

        <Arrow dir="left" onClick={() => go(-1)} />
        <Arrow dir="right" onClick={() => go(1)} />
        <p className="sr-only" aria-live="polite">{SHOES[shown].label}, {shown + 1} of {N}</p>
      </section>
      {header}
      {intro && <Intro onDone={endIntro} />}
    </main>
    <Film />
    <Offers />
    <CategoryRows />
    <Promises />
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
  const cartCount = Object.values(cart).reduce((n, l) => n + l.qty, 0)
  const closeCart = useCallback(() => setCartOpen(false), [])
  const closeMenu = useCallback(() => setMenuOpen(false), [])

  const addOffer = useCallback((id) => {
    setCart((c) => {
      const k = offerKey(id)
      return { ...c, [k]: { offer: id, qty: (c[k]?.qty || 0) + 1, sizes: c[k]?.sizes || {} } }
    })
    setCartOpen(true)
  }, [])

  const add = useCallback((id, size) => {
    setCart((c) => {
      const k = lineKey(id, size)
      return { ...c, [k]: { id, size, qty: (c[k]?.qty || 0) + 1 } }
    })
  }, [])

  // a new page closes anything that was open over the last one
  useEffect(() => {
    setMenuOpen(false)
    setCartOpen(false)
  }, [route.page, route.id])

  const home = route.page === 'home'
  const offers = route.page === 'offers'
  const header = (
    <Header cartCount={cartCount} onCart={() => setCartOpen(true)} onMenu={() => setMenuOpen(true)} solid={!home && !offers} />
  )

  return (
    <>
      {home ? (
        <Home key="home" onAdd={add} header={header} showIntro={introPending} />
      ) : offers ? (
        <OffersPage key="offers" header={header} onAddOffer={addOffer} />
      ) : (
        <>
          {header}
          <main className="inner" key={`${route.page}-${route.id}`}>
            {route.page === 'category' && <CategoryPage id={route.id} />}
            {route.page === 'product' && <ProductPage id={route.id} onAdd={add} onOpenCart={() => setCartOpen(true)} />}
            {route.page === 'help' && <HelpPage section={route.id} />}
          </main>
        </>
      )}
      <Footer />
      {menuOpen && <Menu onClose={closeMenu} route={route} />}
      {cartOpen && <Cart cart={cart} setCart={setCart} onClose={closeCart} />}
    </>
  )
}
