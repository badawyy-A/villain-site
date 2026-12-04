import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, CONTACT, DELIVERY, PRODUCTS, SHOES, SIZE_CHART } from './content'
import { href } from './router'
import { Clip, Promises } from './App'

const byId = (id) => PRODUCTS.find((p) => p.id === id)
const inCategory = (id) => PRODUCTS.filter((p) => p.category === id)
const toNumber = (price) => Number(String(price).replace(/,/g, ''))
const countLabel = (n) => `${n} ${n === 1 ? 'pair' : 'pairs'}`

// The hand-drawn ring from the promise section, reused wherever a word is picked out
function Ring() {
  return (
    <svg className="ring" viewBox="0 0 240 112" preserveAspectRatio="none" aria-hidden="true">
      <path pathLength="1" d="M8 59C8 18 43 7 119 6c79-1 112 14 113 50 1 36-37 49-113 50C43 107 6 94 8 59Z" />
    </svg>
  )
}

// The hand-drawn box from the category CTA, for the main button on a page
function BoxStroke() {
  return (
    <svg className="box-stroke" viewBox="0 0 260 64" preserveAspectRatio="none" aria-hidden="true">
      <path d="M5 8C62 3 196 6 254 4c2 15 0 35 2 50-67 6-185 1-250 5C3 43 7 24 5 8Z" />
    </svg>
  )
}

// ---------- Menu: black panel from the right, where its button is ----------
export function Menu({ onClose, route }) {
  const first = useRef(null)
  useEffect(() => {
    first.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const links = [
    { to: href.home, name: 'Home', on: route.page === 'home' },
    { to: href.offers, name: 'Offers', on: route.page === 'offers' },
    ...CATEGORIES.map((c) => ({
      to: href.category(c.id),
      name: c.name,
      note: countLabel(inCategory(c.id).length),
      on: route.page === 'category' && route.id === c.id,
    })),
  ]

  return (
    <div className="menu" role="dialog" aria-modal="true" aria-label="Menu">
      <button className="menu__scrim" onClick={onClose} aria-label="Close menu" tabIndex={-1} />
      <nav className="menu__panel">
        <div className="menu__top">
          <img className="menu__logo" src="img/logo-velen.svg" alt="VELEN" />
          <button className="menu__close" onClick={onClose}>
            <span>Close</span>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <ul className="menu__links">
          {links.map((l, i) => (
            <li key={l.to} style={{ '--i': i }}>
              <a ref={i === 0 ? first : null} href={l.to} onClick={onClose} aria-current={l.on ? 'page' : undefined} className={l.on ? 'is-on' : ''}>
                <span className="menu__word">
                  <Ring />
                  <span>{l.name}</span>
                </span>
                {l.note && <span className="menu__note">{l.note}</span>}
              </a>
            </li>
          ))}
        </ul>
        <div className="menu__foot">
          <div className="menu__help">
            <a href={href.help('shipping')} onClick={onClose}>Shipping and returns</a>
            <a href={href.help('sizes')} onClick={onClose}>Size guide</a>
            <a href={href.help('contact')} onClick={onClose}>Contact</a>
          </div>
          <div className="menu__contact">
            <span>{CONTACT.phone}</span>
            <span>Showroom: {CONTACT.showroom}</span>
          </div>
        </div>
      </nav>
    </div>
  )
}

// ---------- One product in a list ----------
function ProductCard({ p }) {
  return (
    <li className="card">
      <a href={href.product(p.id)} className="card__link">
        <span className={`card__stage card__stage--${p.category}`}>
          <img src={p.image} alt="" loading="lazy" draggable="false" />
        </span>
        <span className="card__info">
          <span className="card__name">{p.label}</span>
          <span className="card__price">EGP {p.price}</span>
        </span>
      </a>
    </li>
  )
}

// ---------- Category page ----------
const SORTS = [
  { id: 'featured', name: 'Featured' },
  { id: 'low', name: 'Price, low to high' },
  { id: 'high', name: 'Price, high to low' },
]

export function CategoryPage({ id }) {
  const cat = CATEGORIES.find((c) => c.id === id)
  const all = inCategory(id)
  const brands = [...new Set(all.map((p) => p.brand))]
  const [picked, setPicked] = useState([]) // brands; several can be on at once
  const [sort, setSort] = useState('featured')

  useEffect(() => {
    setPicked([])
    setSort('featured')
  }, [id])

  const list = useMemo(() => {
    let l = picked.length ? all.filter((p) => picked.includes(p.brand)) : all
    if (sort === 'low') l = [...l].sort((a, b) => toNumber(a.price) - toNumber(b.price))
    if (sort === 'high') l = [...l].sort((a, b) => toNumber(b.price) - toNumber(a.price))
    return l
  }, [all, picked, sort])

  const toggle = (b) => setPicked((s) => (s.includes(b) ? s.filter((x) => x !== b) : [...s, b]))

  return (
    <>
      <section className="cat-hero" aria-labelledby="cat-title">
        <div className="shop__bar">
          <span>Shop / {cat.name}</span>
          <span>{countLabel(all.length)}</span>
        </div>
        <div className="cat-hero__box">
          <Clip src={`video/cat-${id}.mp4`} poster={`video/cat-${id}.jpg`} />
          <div className="cat-hero__copy">
            <h1 className="cat-hero__title" id="cat-title">{cat.name}</h1>
            <p className="cat-hero__line">{cat.line}</p>
          </div>
        </div>
      </section>

      <section className="plp" aria-label={`${cat.name} list`}>
        <div className="plp__tools">
          {brands.length > 1 ? (
            <div className="plp__brands" role="group" aria-label="Filter by brand">
              <button className={`chip ${picked.length === 0 ? 'is-on' : ''}`} onClick={() => setPicked([])} aria-pressed={picked.length === 0}>
                All
              </button>
              {brands.map((b) => (
                <button key={b} className={`chip ${picked.includes(b) ? 'is-on' : ''}`} onClick={() => toggle(b)} aria-pressed={picked.includes(b)}>
                  {b}
                  <span className="chip__n">{all.filter((p) => p.brand === b).length}</span>
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <label className="plp__sort">
            <span>Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
        </div>
        <p className="plp__count" aria-live="polite">
          {picked.length ? `${countLabel(list.length)} from ${picked.join(', ')}` : countLabel(list.length)}
        </p>
        <ul className={`plp__grid ${list.length < 3 ? 'plp__grid--few' : ''}`}>
          {list.map((p) => (
            <ProductCard key={p.id} p={p} />
          ))}
        </ul>
      </section>
      <Promises />
    </>
  )
}

// ---------- Product page ----------
export function ProductPage({ id, onAdd, onOpenCart }) {
  const p = byId(id)
  const [size, setSize] = useState(null)
  const [error, setError] = useState(false)
  const [added, setAdded] = useState(false)
  const [guide, setGuide] = useState(false)

  useEffect(() => {
    setSize(p?.sizes.length === 1 ? p.sizes[0] : null)
    setError(false)
    setAdded(false)
    setGuide(false)
  }, [id, p])

  if (!p) return <NotFound />

  const cat = CATEGORIES.find((c) => c.id === p.category)
  const more = (p.category === 'shoes' ? SHOES.filter((x) => x.id !== p.id) : SHOES).slice(0, 4)
  const isShoe = p.category === 'shoes'

  const add = () => {
    if (!size) {
      setError(true)
      return
    }
    onAdd(p.id, size)
    setAdded(true)
  }

  return (
    <>
      <section className="pdp">
        {/* The product on its own stand, in the room's warm light */}
        <div className={`pdp__stage pdp__stage--${p.category}`}>
          <div className="pdp__stand">
            <img className="pdp__img" src={p.image} alt={p.label} draggable="false" />
            <div className="pdp__base">
              <img className="pdp__podium" src="img/podium.webp" alt="" aria-hidden="true" draggable="false" />
              <span className="pdp__shadow" aria-hidden="true" />
            </div>
          </div>
        </div>

        <div className="pdp__info">
          <nav className="crumbs" aria-label="You are here">
            <a href={href.home}>Home</a>
            <span aria-hidden="true">/</span>
            <a href={href.category(cat.id)}>{cat.name}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{p.brand}</span>
          </nav>

          <h1 className="pdp__name">{p.label}</h1>
          <p className="pdp__price">EGP {p.price}</p>

          <fieldset className={`sizes ${error ? 'has-error' : ''}`}>
            <legend className="sizes__head">
              <span>{isShoe ? 'Size (EU)' : 'Size'}</span>
            </legend>
            {isShoe && (
              <button type="button" className="sizes__guide" onClick={() => setGuide((g) => !g)} aria-expanded={guide}>
                {guide ? 'Hide size guide' : 'Size guide'}
              </button>
            )}
            <div className="sizes__grid">
              {p.sizes.map((s) => (
                <button
                  key={s}
                  type="button"
                  className={`size ${size === s ? 'is-on' : ''}`}
                  onClick={() => {
                    setSize(s)
                    setError(false)
                    setAdded(false)
                  }}
                  aria-pressed={size === s}
                >
                  {s}
                </button>
              ))}
            </div>
            {error && <p className="sizes__error" role="alert">Choose a size first.</p>}
            {guide && <SizeTable compact />}
          </fieldset>

          <div className="pdp__actions">
            <button className="buy" onClick={add}>
              <BoxStroke />
              <span>{added ? 'Added to cart' : 'Add to cart'}</span>
            </button>
            {added && (
              <button className="pdp__view" onClick={onOpenCart}>
                View cart
              </button>
            )}
          </div>

          <ul className="pdp__facts">
            <li>
              <strong>Original.</strong> Every pair is authentic, or your money back.
            </li>
            <li>
              <strong>Delivery.</strong> {DELIVERY.days}. {DELIVERY.fee} EGP shipping.
            </li>
            <li>
              <strong>Check before you keep.</strong> Inspect it at the door. Don't like it? Don't take it.
            </li>
            <li>
              <strong>Pay.</strong> InstaPay or Vodafone Cash.
            </li>
          </ul>
        </div>
      </section>

      <section className="more" aria-labelledby="more-title">
        <div className="more__head">
          <h2 id="more-title">{isShoe ? 'More shoes' : 'Shoes to wear them with'}</h2>
          <a href={href.category('shoes')}>All shoes</a>
        </div>
        <ul className="plp__grid">
          {more.map((x) => (
            <ProductCard key={x.id} p={x} />
          ))}
        </ul>
      </section>
    </>
  )
}

// ---------- Size table (Nike's men's chart, the sizes we carry) ----------
function SizeTable({ compact }) {
  return (
    <div className={`size-table ${compact ? 'size-table--compact' : ''}`}>
      <table>
        <thead>
          <tr>
            <th scope="col">EU</th>
            <th scope="col">US men</th>
            <th scope="col">UK</th>
            <th scope="col">Foot length (cm)</th>
          </tr>
        </thead>
        <tbody>
          {SIZE_CHART.map((r) => (
            <tr key={r.eu}>
              <th scope="row">{r.eu}</th>
              <td>{r.us}</td>
              <td>{r.uk}</td>
              <td>{r.cm}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="size-table__note">
        From Nike's men's size chart. Other brands can run slightly differently. Between two sizes? Take the bigger one.
      </p>
    </div>
  )
}

// ---------- Help: shipping and returns, size guide, contact ----------
const HELP = [
  { id: 'shipping', name: 'Shipping and returns' },
  { id: 'sizes', name: 'Size guide' },
  { id: 'contact', name: 'Contact' },
]

export function HelpPage({ section }) {
  useEffect(() => {
    if (section === 'shipping') return
    document.getElementById(`help-${section}`)?.scrollIntoView({ block: 'start' })
  }, [section])

  return (
    <section className="help">
      <div className="shop__bar help__bar">
        <span>Help</span>
        <span>{CONTACT.phone}</span>
      </div>
      <div className="help__body">
        <nav className="help__nav" aria-label="Help topics">
          {HELP.map((h) => (
            <a key={h.id} href={href.help(h.id)} aria-current={section === h.id ? 'true' : undefined}>
              {h.name}
            </a>
          ))}
        </nav>
        <div className="help__content">
          <article id="help-shipping" className="help__part">
            <h1 className="help__title">Shipping and returns</h1>
            <dl className="help__list">
              <div>
                <dt>Delivery</dt>
                <dd>{DELIVERY.days}.</dd>
              </div>
              <div>
                <dt>Shipping</dt>
                <dd>{DELIVERY.fee} EGP.</dd>
              </div>
              <div>
                <dt>Check before you keep</dt>
                <dd>Inspect your order at the door when it arrives. If you don't like it, don't take it.</dd>
              </div>
              <div>
                <dt>Original</dt>
                <dd>Every pair is authentic, or your money back.</dd>
              </div>
            </dl>
          </article>

          <article id="help-sizes" className="help__part">
            <h2 className="help__title">Size guide</h2>
            <p className="help__text">
              Measure your foot from heel to longest toe, standing, then find that length in the last column.
            </p>
            <SizeTable />
          </article>

          <article id="help-contact" className="help__part">
            <h2 className="help__title">Contact</h2>
            <dl className="help__list">
              <div>
                <dt>Phone</dt>
                <dd>
                  <a href={`tel:${CONTACT.phone.replace(/\s/g, '')}`}>{CONTACT.phone}</a>
                </dd>
              </div>
              <div>
                <dt>Showroom</dt>
                <dd>{CONTACT.showroom}</dd>
              </div>
              <div>
                <dt>Your order</dt>
                <dd>To check on an order, call us.</dd>
              </div>
            </dl>
          </article>
        </div>
      </div>
    </section>
  )
}

function NotFound() {
  return (
    <section className="missing">
      <h1>This product isn't here</h1>
      <p>It may have sold out or moved.</p>
      <a className="missing__link" href={href.category('shoes')}>See all shoes</a>
    </section>
  )
}
