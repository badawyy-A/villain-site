import { useCallback, useEffect, useRef, useState } from 'react'
import { OFFERS, PRODUCTS } from './content'
import { Arrow, maskUrl } from './App'

const byId = (id) => PRODUCTS.find((p) => p.id === id)
const toNumber = (price) => Number(String(price).replace(/,/g, ''))
const egp = (n) => n.toLocaleString('en-US')

// Stand photos (public/img/offers): height / width, measured from the cutouts
const STANDS = {
  main: { img: 'img/offers/stand-main.webp', ar: 0.473 },
  tall: { img: 'img/offers/stand-tall.webp', ar: 1.452 },
  medium: { img: 'img/offers/stand-medium.webp', ar: 0.617 },
  short: { img: 'img/offers/stand-short.webp', ar: 0.544 },
  wide: { img: 'img/offers/stand-wide.webp', ar: 0.38 },
}

// Which stands an offer stands on: one item on the main stand, two on a
// medium and a short one, three rising from short to tall, a bundle
// together on the wide stand.
function slotsFor(offer) {
  const items = offer.items.map(byId)
  if (offer.layout === 'bundle') return [{ stand: 'wide', items }]
  if (items.length === 1) return [{ stand: 'main', items }]
  if (items.length === 2) return [{ stand: 'medium', items: [items[0]] }, { stand: 'short', items: [items[1]] }]
  // three: rising left to right, so the middle stays low under the printed price
  return [
    { stand: 'short', items: [items[0]] },
    { stand: 'medium', items: [items[1]] },
    { stand: 'tall', items: [items[2]] },
  ]
}

// Spray paint on the wall (public/img/prints, black masks made from the Gemini
// prompts in prompts/image-prompts.json). ar is width / height of each mask.
// Where each one sits is in the CSS, per screen type.
const PRINTS = [
  { id: 'crown', src: 'img/prints/print-crown.webp', ar: 800 / 795 },
  { id: 'tag', src: 'img/prints/print-tag-velen.webp', ar: 800 / 586 },
  { id: 'original', src: 'img/prints/print-original.webp', ar: 761 / 800 },
  { id: 'lightning', src: 'img/prints/print-lightning.webp', ar: 544 / 800 },
  { id: 'class', src: 'img/prints/print-class-above.webp', ar: 800 / 241 },
  { id: 'smiley', src: 'img/smiley.webp', ar: 1014 / 986 },
  { id: 'sneaker', src: 'img/prints/print-sneaker.webp', ar: 800 / 602 },
  { id: 'new', src: 'img/prints/print-new-arrow.webp', ar: 796 / 800 },
]

export const offerWas = (offer) => offer.items.reduce((sum, id) => sum + toNumber(byId(id).price), 0)

// The offers section on the home page, right under the film: the hero's room
// with one ceiling spotlight per stand. The lights switch on when the section
// scrolls into view, and again each time the offer changes.
export function OffersSection({ onAddOffer }) {
  const [i, setI] = useState(0)
  const [lit, setLit] = useState(false)
  const box = useRef(null)
  const n = OFFERS.length
  const go = useCallback((step) => setI((v) => (v + step + n) % n), [n])

  useEffect(() => {
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setLit(true)
          io.disconnect()
        }
      },
      { threshold: 0.45 }
    )
    io.observe(box.current)
    return () => io.disconnect()
  }, [])

  const touch = useRef(null)
  const onTouchStart = (e) => (touch.current = e.touches[0].clientX)
  const onTouchEnd = (e) => {
    if (touch.current == null) return
    const dx = e.changedTouches[0].clientX - touch.current
    touch.current = null
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
  }

  const offer = OFFERS[i]
  const slots = slotsFor(offer)
  const was = offerWas(offer)
  const layout = offer.layout === 'bundle' ? 'bundle' : `n${slots.length}`

  return (
    <section ref={box} className={`offers-block${lit ? ' is-lit' : ''}`} aria-labelledby="offers-title">
      <div className="stage stage--offers" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} aria-roledescription="carousel">
        <h2 className="sr-only" id="offers-title">Offers</h2>

        <div className="room" aria-hidden="true">
          <img className="room__photo" src="img/room.webp" alt="" draggable="false" />
        </div>
        <span className="balance" aria-hidden="true" />
        <span className="falloff" aria-hidden="true" />
        <span className="tint" aria-hidden="true" />
        {/* the room is dimmer here, so the spotlights carry the light */}
        <span className="offers-dim" aria-hidden="true" />
        {/* spray paint on the wall, kept clear of every offer's stands */}
        <div className="prints" aria-hidden="true">
          {PRINTS.map((p) => (
            <span
              className={`print print--${p.id}`}
              key={p.id}
              style={{ '--src': maskUrl(p.src), '--ar': p.ar }}
            />
          ))}
        </div>

        {/* Ceiling track the spotlights hang from */}
        <span className="track" aria-hidden="true" />

        {/* One spotlight per stand. Keyed by offer, so the lights switch on again
            each time the offer changes. */}
        <div className={`offer-set offer-set--${layout}`} key={offer.id}>
          {slots.map((slot, k) => {
            const s = STANDS[slot.stand]
            return (
              <div className={`slot slot--${slot.stand}`} key={k} style={{ '--ar': s.ar, '--k': k, '--topf': `${Math.round((0.21 / s.ar) * 100)}%` }}>
                <img className="slot__fixture" src="img/offers/fixture.webp" alt="" aria-hidden="true" draggable="false" />
                {/* where the spotlight grazes the wall behind, and spills on the floor */}
                <span className="slot__scallop" aria-hidden="true" />
                <span className="slot__floorlight" aria-hidden="true" />
                <span className="slot__beam" aria-hidden="true" />
                <span className="slot__shadow" aria-hidden="true" />
                <div className="slot__stand">
                  <img className="slot__stand-img" src={s.img} alt="" aria-hidden="true" draggable="false" />
                  <span className="slot__stand-shade" style={{ '--src': maskUrl(s.img) }} aria-hidden="true" />
                  <span className="slot__pool" aria-hidden="true" />
                  <span className="slot__contact" aria-hidden="true" />
                  {slot.items.map((p, j) => (
                    <div className={`slot__item slot__item--${p.category} slot__item--at${slot.items.length > 1 ? j : 'c'}`} key={p.id}>
                      <img src={p.image} alt={p.label} draggable="false" />
                      <span className="slot__lit" style={{ '--src': maskUrl(p.image) }} aria-hidden="true" />
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>

        <span className="grain" aria-hidden="true" />

        {/* The offer, printed on the wall like the price on the home page */}
        <div className="wallprint wallprint--offer" key={`print-${offer.id}`} aria-live="polite">
          <p className="wallprint__name">{offer.title}</p>
          <p className="wallprint__was">
            <span className="sr-only">Usual price </span>
            <span className="wallprint__wasText">EGP {egp(was)}</span>
            <svg className="wallprint__strike" viewBox="0 0 200 20" preserveAspectRatio="none" aria-hidden="true">
              <path d="M4 13C52 9 118 8 196 6" />
            </svg>
          </p>
          <p className="wallprint__price">
            <span className="sr-only">Offer price </span>
            <span className="wallprint__cur">EGP</span> {offer.price}
          </p>
          <button className="wallprint__add" onClick={() => onAddOffer(offer.id)}>
            Add offer to cart
          </button>
        </div>

        <p className="offers-count" aria-hidden="true">
          {i + 1} / {n}
        </p>
        <Arrow dir="left" onClick={() => go(-1)} />
        <Arrow dir="right" onClick={() => go(1)} />
      </div>
    </section>
  )
}
