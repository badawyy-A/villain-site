import { useCallback, useEffect, useRef, useState } from 'react'
import { CONTACT, PRODUCTS } from './content'

const N = PRODUCTS.length
// mask urls must be absolute: a relative url() in a custom property resolves against the CSS file
const maskUrl = (path) => `url(${new URL(path, document.baseURI).href})`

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

// Opening: black screen, the VILLAIN wordmark comes up through TV static, the static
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
      <span className="intro__word" style={{ '--src': maskUrl('img/logo-villain.svg') }} />
      <canvas ref={canvasRef} className="intro__static" />
      <span className="intro__scan" />
    </div>
  )
}

function Arrow({ dir, onClick }) {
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

function Header({ cartCount }) {
  return (
    <header className="header">
      {/* VILLAIN leads; the brands it stocks sit small and quiet beside it */}
      <div className="header__brand">
        <img className="header__villain" src="img/logo-villain.svg" alt="VILLAIN" />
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
        <button className="header__cart" aria-label={`Cart, ${cartCount} item${cartCount === 1 ? '' : 's'}`}>
          <CartIcon />
          {cartCount > 0 && <span className="header__count">{cartCount}</span>}
        </button>
      </div>
    </header>
  )
}

export default function App() {
  // shown: the product on the stand. leaving: the one sliding off, until its slide ends.
  // Next slides the current product off to the left and brings the new one in from the right;
  // previous does the opposite.
  // dir 'drop': the first product falls onto the stand when the site opens
  const [view, setView] = useState({ shown: 0, leaving: null, dir: 'drop', key: 0 })
  const [intro, setIntro] = useState(true)
  const [cart, setCart] = useState([])
  const endIntro = useCallback(() => setIntro(false), [])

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
    PRODUCTS.forEach((item) => {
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
    <main className="page">
      <section className="stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <h1 className="sr-only">VILLAIN. A class above.</h1>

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
              item={PRODUCTS[leaving]}
              motion={dir === 'next' ? 'out-left' : 'out-right'}
              onDone={clearLeaving}
            />
          )}
          <Product
            key={`in-${key}`}
            item={PRODUCTS[shown]}
            motion={dir === 'drop' ? 'drop' : dir === 'next' ? 'in-right' : 'in-left'}
          />
        </div>

        {/* Camera grain over the whole picture, like a real photo */}
        <span className="grain" aria-hidden="true" />

        {/* Price printed on the wall, with an add-to-cart button printed the same way.
            Keyed by product so it re-prints with each switch. */}
        <div className="wallprint" key={`price-${shown}`}>
          <p className="wallprint__price">
            <span className="wallprint__cur">EGP</span> {PRODUCTS[shown].price}
          </p>
          <button className="wallprint__add" onClick={() => setCart((c) => [...c, PRODUCTS[shown].id])}>
            Add to cart
          </button>
        </div>

        <Arrow dir="left" onClick={() => go(-1)} />
        <Arrow dir="right" onClick={() => go(1)} />
        <p className="sr-only" aria-live="polite">{PRODUCTS[shown].label}, {shown + 1} of {N}</p>
      </section>
      <Header cartCount={cart.length} />
      {intro && <Intro onDone={endIntro} />}
    </main>
  )
}
