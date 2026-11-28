import { useCallback, useEffect, useRef, useState } from 'react'
import { CONTACT, PRODUCTS } from './content'

const N = PRODUCTS.length
// mask urls must be absolute: a relative url() in a custom property resolves against the CSS file
const maskUrl = (path) => `url(${new URL(path, document.baseURI).href})`

// One product standing on the stand. `motion` is the slide it plays:
// 'in-right' / 'in-left' arriving, 'out-left' / 'out-right' leaving, or '' (still).
function Product({ item, motion, onDone }) {
  return (
    <div
      className={`product ${motion ? `is-${motion}` : ''}`}
      style={{ '--scale': item.scale }}
      onAnimationEnd={onDone}
      aria-hidden={motion.startsWith('out') || undefined}
    >
      <div className="product__stand">
        <div className="product__body">
          <img className="product__img" src={item.image} alt={item.label} draggable="false" />
          <span className="product__shade" style={{ '--src': maskUrl(item.image) }} aria-hidden="true" />
          <span className="product__sheen" style={{ '--src': maskUrl(item.image) }} aria-hidden="true" />
          <span className="product__spec" style={{ '--src': maskUrl(item.image) }} aria-hidden="true" />
        </div>
      </div>
      <span className="product__shadow" aria-hidden="true" />
      <span className="product__contact" aria-hidden="true" />
    </div>
  )
}

// Opening: black screen, the VILLAIN wordmark glitches for a moment, then the room is revealed.
// Total length matches --intro-ms in the CSS; the shoe's drop starts as it fades.
const INTRO_MS = 2100

function Intro({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, INTRO_MS)
    return () => clearTimeout(t)
  }, [onDone])
  const src = maskUrl('img/logo-villain.png')
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro__logo">
        <span className="intro__layer intro__layer--c" style={{ '--src': src }} />
        <span className="intro__layer intro__layer--r" style={{ '--src': src }} />
        <span className="intro__layer intro__layer--base" style={{ '--src': src }} />
      </div>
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

function Header() {
  return (
    <header className="header">
      {/* VILLAIN leads; the brands it stocks sit small and quiet beside it */}
      <div className="header__brand">
        <img className="header__villain" src="img/logo-villain.png" alt="VILLAIN" />
        <span className="header__stock">
          <img src="img/logo-nike.png" alt="Nike" />
          <img src="img/logo-jordan.png" alt="Jordan" />
        </span>
      </div>
      <div className="header__contact">
        <span>Call us: {CONTACT.phone}</span>
        <span>Showroom: {CONTACT.showroom}</span>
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

        <Arrow dir="left" onClick={() => go(-1)} />
        <Arrow dir="right" onClick={() => go(1)} />
        <p className="sr-only" aria-live="polite">{PRODUCTS[shown].label}, {shown + 1} of {N}</p>
      </section>
      <Header />
      {intro && <Intro onDone={endIntro} />}
    </main>
  )
}
