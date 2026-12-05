import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, CONTACT, DELIVERY, PRODUCTS, SHOES, SIZE_CHART } from './content'
import { href } from './router'
import { Clip, Promises, maskUrl } from './App'

const byId = (id) => PRODUCTS.find((p) => p.id === id)
const inCategory = (id) => PRODUCTS.filter((p) => p.category === id)
const toNumber = (price) => Number(String(price).replace(/,/g, ''))

// The hand-drawn ring from the promise section, reused wherever a word is picked out
function Ring() {
  return (
    <svg className="ring" viewBox="0 0 240 112" preserveAspectRatio="none" aria-hidden="true">
      <path pathLength="1" d="M8 59C8 18 43 7 119 6c79-1 112 14 113 50 1 36-37 49-113 50C43 107 6 94 8 59Z" />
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
    ...CATEGORIES.map((c) => ({
      to: href.category(c.id),
      name: c.name,
      note: unitLabel(c, listItems(inCategory(c.id)).length),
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
// Colourways of one model show once in a list; the product page switches between them.
const colourways = (p) => (p.model ? PRODUCTS.filter((x) => x.model === p.model) : [p])
const listItems = (products) => {
  const seen = new Set()
  return products.filter((p) => {
    if (!p.model) return true
    if (seen.has(p.model)) return false
    seen.add(p.model)
    return true
  })
}
const nameOf = (p) => p.model || p.label
const sizeSpan = (p) => (p.sizes.length === 1 ? p.sizes[0] : `EU ${p.sizes[0]}–${p.sizes[p.sizes.length - 1]}`)
const unitLabel = (cat, n) => {
  const [one, many] = cat?.unit || ['product', 'products']
  return `${n} ${n === 1 ? one : many}`
}

// Figma's card: the cut-out on a calm stage (four quiet tones in turn), name and price under it.
// On a mouse, the card lifts and the sizes show along the bottom of the stage.
function ProductCard({ p, index }) {
  const ways = colourways(p).length
  return (
    <li className="card">
      <a href={href.product(p.id)} className="card__link">
        <span className={`card__stage card__stage--t${index % 4}`}>
          <span className="card__n" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
          <img src={p.image} alt="" loading="lazy" draggable="false" />
          <span className="card__sizes">{p.sizes.length === 1 ? p.sizes[0] : `Available sizes · ${sizeSpan(p)}`}</span>
        </span>
        <span className="card__info">
          <span className="card__name">
            {nameOf(p)}
            {ways > 1 && <span className="card__ways">{ways} colours</span>}
          </span>
          <span className="card__price">EGP {p.price}</span>
        </span>
      </a>
    </li>
  )
}

// A category with a single product: one large feature instead of a lonely card
function Feature({ p }) {
  return (
    <div className="feature">
      <a href={href.product(p.id)} className="feature__stage" aria-label={nameOf(p)}>
        <span className="feature__paint" style={{ '--src': maskUrl('img/smiley.webp') }} aria-hidden="true" />
        <img src={p.image} alt="" draggable="false" />
      </a>
      <div className="feature__info">
        <h2 className="feature__name">{nameOf(p)}</h2>
        <p className="feature__meta">{[p.colour, sizeSpan(p)].filter(Boolean).join(' · ')}</p>
        <p className="feature__price">EGP {p.price}</p>
        <a className="feature__link" href={href.product(p.id)}>View product</a>
      </div>
    </div>
  )
}

// Bottom sheet on phones, centred panel on larger screens
function Sheet({ title, onClose, children }) {
  const ref = useRef(null)
  useEffect(() => {
    const d = ref.current
    d.showModal()
    return () => d.open && d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet__body">
        <div className="sheet__head">
          <h2 className="sheet__title">{title}</h2>
          <button className="chip" onClick={onClose}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

function FilterIcon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M3 7h18M3 17h18M8 4v6m8 4v6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

// ---------- Category page (Figma Make design; every category uses it) ----------
const SORTS = [
  { id: 'featured', name: 'Featured' },
  { id: 'low', name: 'Price, low to high' },
  { id: 'high', name: 'Price, high to low' },
]

export function CategoryPage({ id }) {
  const cat = CATEGORIES.find((c) => c.id === id)
  const all = useMemo(() => listItems(inCategory(id)), [id])
  const brands = useMemo(() => [...new Set(all.map((p) => p.brand))], [all])
  // whole sizes only in the filter; a pick matches any product that comes in that size
  const sizes = useMemo(() => {
    const set = new Set()
    all.forEach((p) => colourways(p).forEach((w) => w.sizes.length > 1 && w.sizes.forEach((z) => !z.includes('.') && set.add(z))))
    return [...set].sort((a, b) => a - b)
  }, [all])
  const [picked, setPicked] = useState([]) // brands; several can be on at once
  const [eu, setEu] = useState([])
  const [sort, setSort] = useState('featured')
  const [sheet, setSheet] = useState(false)

  useEffect(() => {
    setPicked([])
    setEu([])
    setSort('featured')
    setSheet(false)
  }, [id])

  const list = useMemo(() => {
    let l = all.filter(
      (p) => (!picked.length || picked.includes(p.brand)) && (!eu.length || eu.some((s) => colourways(p).some((w) => w.sizes.includes(s))))
    )
    if (sort === 'low') l = [...l].sort((a, b) => toNumber(a.price) - toNumber(b.price))
    if (sort === 'high') l = [...l].sort((a, b) => toNumber(b.price) - toNumber(a.price))
    return l
  }, [all, picked, eu, sort])

  const toggle = (set, v) => set((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v]))
  const clear = () => {
    setPicked([])
    setEu([])
  }
  const count = unitLabel(cat, list.length)
  const single = all.length === 1
  const applied = [...eu.map((v) => ({ v, label: `EU ${v}`, off: () => toggle(setEu, v) })), ...picked.map((v) => ({ v, label: v, off: () => toggle(setPicked, v) }))]

  const filters = (
    <div className="plp__filters">
      {sizes.length > 1 && (
        <div className="plp__group" role="group" aria-labelledby="f-size">
          <span className="plp__label" id="f-size">Size (EU)</span>
          {sizes.map((s) => (
            <button key={s} className="chip" aria-pressed={eu.includes(s)} onClick={() => toggle(setEu, s)}>
              {s}
            </button>
          ))}
        </div>
      )}
      {brands.length > 1 && (
        <div className="plp__group" role="group" aria-labelledby="f-brand">
          <span className="plp__label" id="f-brand">Brand</span>
          {brands.map((b) => (
            <button key={b} className="chip" aria-pressed={picked.includes(b)} onClick={() => toggle(setPicked, b)}>
              {b}
              <span className="chip__n">{all.filter((p) => p.brand === b).length}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
  const sorter = (
    <label className="plp__sort">
      <span>Sort</span>
      <select value={sort} onChange={(e) => setSort(e.target.value)}>
        {SORTS.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>
    </label>
  )

  return (
    <>
      <section className="cat-hero" aria-labelledby="cat-title">
        <div className="cat-hero__film">
          <Clip src={`video/cat-${id}.mp4`} poster={`video/cat-${id}.jpg`} />
        </div>
        <span className="cat-hero__shade" aria-hidden="true" />
        <div className="cat-hero__copy shell">
          <p className="cat-hero__crumb">
            <span className="cat-hero__dot" aria-hidden="true" />
            Shop <span aria-hidden="true">/</span> {cat.name}
          </p>
          <h1 className="cat-hero__title" id="cat-title">{cat.name}</h1>
          <p className="cat-hero__line">{cat.line}</p>
        </div>
        <span className="cat-hero__tag" aria-hidden="true">A class above.</span>
      </section>

      <section className="plp shell" aria-label={`${cat.name} list`}>
        {!single && (
          <>
            {/* phones: count and one button that opens the filters in a sheet */}
            <div className="plp__bar">
              <span aria-live="polite">{count}</span>
              <button className="chip plp__open" onClick={() => setSheet(true)}>
                <FilterIcon />
                Filter and sort
              </button>
            </div>
            <div className="plp__tools">
              {filters}
              {sorter}
            </div>
            <div className="plp__applied">
              <p className="plp__count" aria-live="polite">{count}</p>
              {applied.map((a) => (
                <button key={a.label} className="chip" aria-label={`Remove ${a.label}`} onClick={a.off}>
                  {a.label} <span aria-hidden="true">×</span>
                </button>
              ))}
              {applied.length > 0 && (
                <button className="plp__clear" onClick={clear}>
                  Clear all
                </button>
              )}
            </div>
          </>
        )}

        {single ? (
          <Feature p={all[0]} />
        ) : list.length ? (
          <ul className="plp__grid">
            {list.map((p) => (
              <ProductCard key={p.id} p={p} index={all.indexOf(p)} />
            ))}
          </ul>
        ) : (
          <p className="plp__none">
            Nothing matches these filters. <button className="plp__clear" onClick={clear}>Clear all</button>
          </p>
        )}
      </section>
      <Promises />

      {sheet && (
        <Sheet title="Filter and sort" onClose={() => setSheet(false)}>
          {filters}
          <div className="sheet__sort">{sorter}</div>
          <button className="sheet__show" onClick={() => setSheet(false)}>
            Show {count}
          </button>
        </Sheet>
      )}
    </>
  )
}

// ---------- Product page ----------
// The product stands in the room from the home page (only the smiley on the wall, no stand),
// with Figma's buying column beside it. Up to 4 photos; colourways of a model switch here.
export function ProductPage({ id, onAdd, onOpenCart }) {
  const p = byId(id)
  const [size, setSize] = useState(null)
  const [error, setError] = useState(false)
  const [added, setAdded] = useState(false)
  const [guide, setGuide] = useState(false)
  const [shot, setShot] = useState(0)
  const [sticky, setSticky] = useState(false)
  const buyRef = useRef(null)
  const firstSize = useRef(null)

  useEffect(() => {
    setSize(p?.sizes.length === 1 ? p.sizes[0] : null)
    setError(false)
    setAdded(false)
    setGuide(false)
    setShot(0)
  }, [id, p])

  // phones: a bar with the size, price and button once the main button scrolls away
  useEffect(() => {
    const el = buyRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setSticky(!e.isIntersecting && e.boundingClientRect.bottom < 0))
    io.observe(el)
    return () => io.disconnect()
  }, [id])

  if (!p) return <NotFound />

  const cat = CATEGORIES.find((c) => c.id === p.category)
  const isShoe = p.category === 'shoes'
  const ways = colourways(p)
  const more = listItems(SHOES)
    .filter((x) => (p.model ? x.model !== p.model : x.id !== p.id))
    .slice(0, 4)

  const add = () => {
    if (!size) {
      setError(true)
      firstSize.current?.focus()
      return
    }
    onAdd(p.id, size)
    setAdded(true)
  }

  return (
    <>
      <section className="pdp">
        <div className={`pdp__stage pdp__stage--${p.category}`}>
          <div className="room" aria-hidden="true">
            <img className="pdp__room" src="img/room.webp" alt="" draggable="false" />
          </div>
          <span className="balance" aria-hidden="true" />
          <span className="falloff" aria-hidden="true" />
          <span className="tint" aria-hidden="true" />
          <span className="bounce" aria-hidden="true" />
          <span className="pdp__smiley" style={{ '--src': maskUrl('img/smiley.webp') }} aria-hidden="true" />
          <div className="pdp__product" key={`${p.id}-${shot}`}>
            <span className="pdp__contact" aria-hidden="true" />
            <img
              className="pdp__img"
              src={p.images[shot]}
              alt={p.images.length > 1 ? `${p.label}, photo ${shot + 1} of ${p.images.length}` : p.label}
              draggable="false"
            />
          </div>
          <span className="grain" aria-hidden="true" />
          {p.images.length > 1 && (
            <div className="pdp__shots" role="group" aria-label="Photos">
              {p.images.map((src, i) => (
                <button key={src} className="pdp__shot" aria-pressed={i === shot} aria-label={`Photo ${i + 1}`} onClick={() => setShot(i)}>
                  <img src={src} alt="" draggable="false" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp__info">
          <nav className="crumbs" aria-label="You are here">
            <a href={href.home}>Home</a>
            <span aria-hidden="true">/</span>
            <a href={href.category(cat.id)}>{cat.name}</a>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{p.brand}</span>
          </nav>

          <h1 className="pdp__name">{nameOf(p)}</h1>

          {ways.length > 1 ? (
            <div className="pdp__colours">
              <p className="pdp__colour">
                Colour: <span>{p.colour}</span>
              </p>
              <div className="pdp__swatches" role="group" aria-label="Colour">
                {ways.map((w) => (
                  <a
                    key={w.id}
                    href={href.product(w.id)}
                    className="swatch"
                    style={{ '--swatch': w.swatch }}
                    aria-label={w.colour}
                    aria-current={w.id === p.id ? 'true' : undefined}
                    title={w.colour}
                  />
                ))}
              </div>
            </div>
          ) : (
            p.colour && <p className="pdp__colour">{p.colour}</p>
          )}

          <p className="pdp__price">EGP {p.price}</p>

          <div className={`sizes ${error ? 'has-error' : ''}`} role="group" aria-labelledby="size-label">
            <div className="sizes__top">
              <p className="sizes__head">
                <strong id="size-label">{isShoe ? 'Size (EU)' : 'Size'}</strong>
                {!size && <span className="sizes__hint">Pick your size</span>}
              </p>
              {isShoe && (
                <button type="button" className="sizes__guide" onClick={() => setGuide((g) => !g)} aria-expanded={guide}>
                  {guide ? 'Hide size guide' : 'Size guide'}
                </button>
              )}
            </div>
            {guide && <SizeTable compact />}
            <div className={`sizes__grid ${p.sizes.length === 1 ? 'sizes__grid--one' : ''}`}>
              {p.sizes.map((s, i) => (
                <button
                  key={s}
                  ref={i === 0 ? firstSize : null}
                  type="button"
                  className="size"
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
          </div>

          <button ref={buyRef} className="buy" onClick={add}>
            Add to cart
          </button>
          <p className="pdp__status" role="status">
            {error && 'Pick your size first.'}
            {added && (
              <>
                Added to cart.{' '}
                <button className="pdp__view" onClick={onOpenCart}>
                  View cart
                </button>
              </>
            )}
          </p>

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

      <section className="more shell" aria-labelledby="more-title">
        <div className="more__head">
          <h2 id="more-title">{isShoe ? 'More shoes' : 'Shoes to wear them with'}</h2>
          <a href={href.category('shoes')}>All shoes</a>
        </div>
        <ul className="plp__grid">
          {more.map((x, i) => (
            <ProductCard key={x.id} p={x} index={i} />
          ))}
        </ul>
      </section>

      {sticky && (
        <div className="pdp-bar">
          <div className="pdp-bar__what">
            <span>{size ? (isShoe ? `EU ${size}` : size) : 'Pick your size'}</span>
            <span className="pdp-bar__price">EGP {p.price}</span>
          </div>
          <button className="pdp-bar__buy" onClick={add}>
            Add to cart
          </button>
        </div>
      )}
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
