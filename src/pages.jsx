import { useEffect, useMemo, useRef, useState } from 'react'
import { CATEGORIES, CONTACT, NAV, PRODUCTS, SIZE_CHART, SIZE_GUIDE, fill, sectionsOf, toHref } from './content'
import { href } from './router'
import { Clip, Stand, ZOOM, maskUrl } from './App'
import { Sections } from './sections'
import { ACCOUNTS } from './content'
import { Avatar } from './auth'
import { fullName, useAccount } from './account'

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
export function Menu({ onClose, route, onAuth }) {
  const first = useRef(null)
  const { ready, user, profile } = useAccount()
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

  // the menu from the dashboard; a link to a category shows how many it has
  const here = `#/${route.page === 'home' ? '' : route.page === 'category' || route.page === 'custom' ? route.id : route.page === 'help' ? `help/${route.id}` : `p/${route.id}`}`
  const links = NAV.menu
    .map((l) => {
      const to = toHref(l.to) || href.home
      const cat = CATEGORIES.find((c) => to === href.category(c.id))
      return { to, name: l.label, note: cat ? unitLabel(cat, listItems(inCategory(cat.id)).length) : '', on: to === here || (to === '#/' && here === '#/') }
    })
    .filter((l) => l.name)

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
        {/* the account on phones; computers have it in the header */}
        {ready && (
          <div className="menu__account">
            {user ? (
              <a href={href.account} onClick={onClose}>
                <Avatar gender={profile?.gender} size={36} />
                <span>
                  <span className="menu__accountName">{fullName(profile) || 'Your account'}</span>
                  <span className="menu__note">Your account</span>
                </span>
              </a>
            ) : (
              <>
                <button onClick={() => onAuth('signin')}>Sign in</button>
                {ACCOUNTS.open && <button onClick={() => onAuth('signup')}>Create account</button>}
              </>
            )}
          </div>
        )}
        <div className="menu__foot">
          <div className="menu__help">
            {NAV.menuHelp.map((l, i) => {
              const to = toHref(l.to)
              return to ? (
                <a key={i} href={to} onClick={onClose}>{l.label}</a>
              ) : (
                <span key={i}>{l.label}</span>
              )
            })}
          </div>
          <div className="menu__contact">
            {CONTACT.phone && <span>{CONTACT.phone}</span>}
            {CONTACT.showroom && <span>Showroom: {CONTACT.showroom}</span>}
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
export function ProductCard({ p, index, numbers = true, hoverSizes = true }) {
  const ways = colourways(p).length
  const soldOut = p.soldOut.length > 0 && p.soldOut.length === p.sizes.length
  return (
    <li className={`card${soldOut ? ' is-out' : ''}`}>
      <a href={href.product(p.id)} className="card__link">
        <span className={`card__stage card__stage--t${index % 4}`}>
          {numbers && <span className="card__n" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>}
          <img src={p.image} alt="" loading="lazy" draggable="false" />
          {hoverSizes && !soldOut && <span className="card__sizes">{p.sizes.length === 1 ? p.sizes[0] : `Available sizes · ${sizeSpan(p)}`}</span>}
          {soldOut && <span className="card__out">Sold out</span>}
        </span>
        <span className="card__info">
          <span className="card__name">
            {nameOf(p)}
            {ways > 1 && <span className="card__ways">{ways} colours</span>}
          </span>
          <span className="card__price">
            EGP {p.price}
            {p.compareAt && <s className="card__was">EGP {p.compareAt}</s>}
          </span>
        </span>
      </a>
    </li>
  )
}
export { colourways, listItems }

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

export function CategoryPage({ id, ctx }) {
  const cat = CATEGORIES.find((c) => c.id === id)
  if (!cat) return <NotFound />
  // every category uses the dashboard's category page, section by section
  return sectionsOf('category').map((sec) =>
    sec.type === 'categoryHero' ? (
      <CategoryHero key={sec.id} cat={cat} p={sec.props} />
    ) : sec.type === 'productGrid' ? (
      <ProductGrid key={sec.id} cat={cat} p={sec.props} />
    ) : (
      <Sections key={sec.id} list={[sec]} ctx={{ ...ctx, category: cat }} />
    )
  )
}

function CategoryHero({ cat, p }) {
  return (
    <section className="cat-hero" aria-labelledby="cat-title">
      <div className="cat-hero__film">
        {cat.film ? <Clip src={cat.film} poster={cat.poster} /> : cat.poster && <img className="row__video" src={cat.poster} alt="" />}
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
      {p.showTag !== false && p.tag && <span className="cat-hero__tag" aria-hidden="true">{p.tag}</span>}
    </section>
  )
}

function ProductGrid({ cat, p }) {
  const id = cat.id
  const all = useMemo(() => listItems(inCategory(id)), [id])
  const brands = useMemo(() => [...new Set(all.map((x) => x.brand))], [all])
  // whole sizes only in the filter; a pick matches any product that comes in that size
  const sizes = useMemo(() => {
    const set = new Set()
    all.forEach((x) => colourways(x).forEach((w) => w.sizes.length > 1 && w.sizes.forEach((z) => !z.includes('.') && set.add(z))))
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
      (x) => (!picked.length || picked.includes(x.brand)) && (!eu.length || eu.some((z) => colourways(x).some((w) => w.sizes.includes(z))))
    )
    if (sort === 'low') l = [...l].sort((a, b) => toNumber(a.price) - toNumber(b.price))
    if (sort === 'high') l = [...l].sort((a, b) => toNumber(b.price) - toNumber(a.price))
    return l
  }, [all, picked, eu, sort])

  const toggle = (set, v) => set((x) => (x.includes(v) ? x.filter((y) => y !== v) : [...x, v]))
  const clear = () => {
    setPicked([])
    setEu([])
  }
  const showSizes = p.sizeFilter !== false && sizes.length > 1
  const showBrands = p.brandFilter !== false && brands.length > 1
  const showSort = p.sort !== false
  const hasTools = showSizes || showBrands || showSort
  const count = unitLabel(cat, list.length)
  const single = all.length === 1
  const applied = [...eu.map((v) => ({ v, label: `EU ${v}`, off: () => toggle(setEu, v) })), ...picked.map((v) => ({ v, label: v, off: () => toggle(setPicked, v) }))]

  const filters = (
    <div className="plp__filters">
      {showSizes && (
        <div className="plp__group" role="group" aria-labelledby="f-size">
          <span className="plp__label" id="f-size">Size (EU)</span>
          {sizes.map((z) => (
            <button key={z} className="chip" aria-pressed={eu.includes(z)} onClick={() => toggle(setEu, z)}>
              {z}
            </button>
          ))}
        </div>
      )}
      {showBrands && (
        <div className="plp__group" role="group" aria-labelledby="f-brand">
          <span className="plp__label" id="f-brand">Brand</span>
          {brands.map((b) => (
            <button key={b} className="chip" aria-pressed={picked.includes(b)} onClick={() => toggle(setPicked, b)}>
              {b}
              <span className="chip__n">{all.filter((x) => x.brand === b).length}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
  const sorter = showSort && (
    <label className="plp__sort">
      <span>Sort</span>
      <select value={sort} onChange={(e) => setSort(e.target.value)}>
        {SORTS.map((x) => (
          <option key={x.id} value={x.id}>{x.name}</option>
        ))}
      </select>
    </label>
  )

  if (!all.length)
    return (
      <section className="plp shell">
        <p className="plp__none">Nothing here yet. New {cat.unit[1]} are on the way.</p>
      </section>
    )

  return (
    <>
      <section className="plp shell" aria-label={`${cat.name} list`}>
        {!single && (
          <>
            {/* phones: count and one button that opens the filters in a sheet */}
            <div className="plp__bar">
              <span aria-live="polite">{count}</span>
              {hasTools && (
                <button className="chip plp__open" onClick={() => setSheet(true)}>
                  <FilterIcon />
                  {showSort && (showSizes || showBrands) ? 'Filter and sort' : showSort ? 'Sort' : 'Filter'}
                </button>
              )}
            </div>
            {hasTools && (
              <div className="plp__tools">
                {filters}
                {sorter}
              </div>
            )}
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
            {list.map((x) => (
              <ProductCard key={x.id} p={x} index={all.indexOf(x)} numbers={p.numbers !== false} hoverSizes={p.hoverSizes !== false} />
            ))}
          </ul>
        ) : (
          <p className="plp__none">
            Nothing matches these filters. <button className="plp__clear" onClick={clear}>Clear all</button>
          </p>
        )}
      </section>

      {sheet && (
        <Sheet title="Filter and sort" onClose={() => setSheet(false)}>
          {filters}
          {sorter && <div className="sheet__sort">{sorter}</div>}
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
export function ProductPage({ id, onAdd, onOpenCart, ctx }) {
  const p = byId(id)
  if (!p) return <NotFound />
  // the dashboard's product page, section by section
  return sectionsOf('product').map((sec) =>
    sec.type === 'productDetail' ? (
      <ProductDetail key={sec.id} p={p} d={sec.props} onAdd={onAdd} onOpenCart={onOpenCart} />
    ) : (
      <Sections key={sec.id} list={[sec]} ctx={{ ...ctx, product: p }} />
    )
  )
}

const withStop = (t) => (/[.!?:]$/.test(t) ? t : `${t}.`)

function ProductDetail({ p, d, onAdd, onOpenCart }) {
  const id = p.id
  const [size, setSize] = useState(null)
  const [error, setError] = useState(false)
  const [added, setAdded] = useState(false)
  const [guide, setGuide] = useState(false)
  const [shot, setShot] = useState(0)
  const [sticky, setSticky] = useState(false)
  const buyRef = useRef(null)
  const lensRef = useRef(null)

  // The home stand's hover lens: on a mouse, a round lens magnifies the spot under the
  // cursor. The photo is fitted inside its box (contain, bottom), so the lens maps the
  // cursor onto the drawn picture, not the box, and hides over the empty part of the box.
  const zoomMove = (e) => {
    const lens = lensRef.current
    if (e.pointerType !== 'mouse' || !lens) return
    const img = e.currentTarget
    const nw = img.naturalWidth
    const nh = img.naturalHeight
    if (!nw || !nh) return
    const box = img.getBoundingClientRect()
    const k = Math.min(box.width / nw, box.height / nh)
    const cw = nw * k
    const ch = nh * k
    const ox = (box.width - cw) / 2
    const oy = box.height - ch
    const x = e.clientX - box.left
    const y = e.clientY - box.top
    if (x < ox || x > ox + cw || y < oy || y > oy + ch) return lens.classList.remove('is-on')
    const dd = lens.offsetWidth
    lens.style.left = `${x}px`
    lens.style.top = `${y}px`
    lens.style.backgroundSize = `${cw * ZOOM}px ${ch * ZOOM}px`
    lens.style.backgroundPosition = `${dd / 2 - (x - ox) * ZOOM}px ${dd / 2 - (y - oy) * ZOOM}px`
    lens.classList.add('is-on')
  }
  const zoomLeave = () => lensRef.current?.classList.remove('is-on')
  const firstSize = useRef(null)

  const available = (z) => !p.soldOut.includes(z)
  const allOut = p.sizes.length > 0 && p.sizes.every((z) => !available(z))
  useEffect(() => {
    setSize(p.sizes.length === 1 && available(p.sizes[0]) ? p.sizes[0] : null)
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

  const cat = CATEGORIES.find((c) => c.id === p.category)
  const isShoe = p.category === 'shoes'
  const ways = colourways(p)
  const images = d.gallery === false ? p.images.slice(0, 1) : p.images

  const add = () => {
    if (allOut) return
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
          <div className="pdp__product" key={`${p.id}-${shot}`}>
            <img
              className="pdp__img"
              src={images[shot] || images[0]}
              alt={images.length > 1 ? `${p.label}, photo ${shot + 1} of ${images.length}` : p.label}
              draggable="false"
              onPointerMove={zoomMove}
              onPointerLeave={zoomLeave}
            />
            <span
              ref={lensRef}
              className="product__lens pdp__lens"
              style={{ backgroundImage: `url("${new URL(images[shot] || images[0], document.baseURI).href}")` }}
              aria-hidden="true"
            />
          </div>
          <span className="grain" aria-hidden="true" />
          {images.length > 1 && (
            <div className="pdp__shots" role="group" aria-label="Photos">
              {images.map((src, i) => (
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
            {cat && (
              <>
                <a href={href.category(cat.id)}>{cat.name}</a>
                <span aria-hidden="true">/</span>
              </>
            )}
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

          <p className="pdp__price">
            EGP {p.price}
            {p.compareAt && <s className="pdp__was">EGP {p.compareAt}</s>}
          </p>
          {p.description && <p className="pdp__desc">{p.description}</p>}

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
                  ref={i === p.sizes.findIndex(available) ? firstSize : null}
                  type="button"
                  className="size"
                  disabled={!available(s)}
                  onClick={() => {
                    setSize(s)
                    setError(false)
                    setAdded(false)
                  }}
                  aria-pressed={size === s}
                  aria-label={available(s) ? undefined : `${s}, sold out`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <button ref={buyRef} className="buy" onClick={add} disabled={allOut}>
            {allOut ? 'Sold out' : 'Add to cart'}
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

          {(d.facts || []).length > 0 && (
            <ul className="pdp__facts">
              {d.facts.map((f, i) => (
                <li key={i}>
                  {f.title && <strong>{withStop(fill(f.title))}</strong>} {fill(f.line)}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {sticky && d.stickyBar !== false && !allOut && (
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

// ---------- Size table, from the size chart in the dashboard ----------
export function SizeTable({ compact }) {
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
        {SIZE_GUIDE.title ? `From the ${SIZE_GUIDE.title} size chart. ` : ''}Other brands can run slightly differently. Between two sizes? Take the bigger one.
      </p>
    </div>
  )
}

// ---------- Help: the help page's sections, with a list of them on the side ----------
// Each part has an address (#/help/shipping, #/help/sizes, #/help/contact) taken from what
// it is about, so the links in the menu and footer keep working when it is edited.
export function helpKey(sec, i) {
  if (sec.type === 'sizeGuide') return 'sizes'
  const h = String(sec.props?.heading || '').toLowerCase()
  if (/ship|deliver|return/.test(h)) return 'shipping'
  if (/contact|call|reach/.test(h)) return 'contact'
  return h.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `part-${i + 1}`
}

export function HelpPage({ section, ctx }) {
  const parts = sectionsOf('help').map((sec, i) => ({ sec, key: helpKey(sec, i) }))
  const named = parts.filter((x) => x.sec.props?.heading)
  useEffect(() => {
    if (!section || section === parts[0]?.key) return
    document.getElementById(`help-${section}`)?.scrollIntoView({ block: 'start' })
  }, [section]) // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section className="help">
      <div className="shop__bar help__bar">
        <span>Help</span>
        <span>{CONTACT.phone}</span>
      </div>
      <div className="help__body">
        {named.length > 1 && (
          <nav className="help__nav" aria-label="Help topics">
            {named.map(({ sec, key }) => (
              <a key={sec.id} href={href.help(key)} aria-current={(section || parts[0]?.key) === key ? 'true' : undefined}>
                {sec.props.heading}
              </a>
            ))}
          </nav>
        )}
        <div className="help__content">
          {parts.map(({ sec, key }, i) => (
            <article key={sec.id} id={`help-${key}`} className="help__part">
              <Sections list={[sec]} ctx={{ ...ctx, inHelp: true, first: i === 0 }} />
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

// ---------- A page made in the dashboard ----------
export function CustomPage({ page, header, ctx }) {
  if (!page) return <NotFound page />
  const sections = sectionsOf(page.id)
  const [first, ...rest] = sections
  if (header && first?.type === 'hero')
    return (
      <>
        <Stand p={first.props} onAdd={ctx.onAdd} header={header} showIntro={false} />
        <Sections list={rest} ctx={ctx} />
      </>
    )
  return <Sections list={sections} ctx={ctx} />
}

function NotFound({ page }) {
  const first = CATEGORIES[0]
  return (
    <section className="missing">
      <h1>{page ? "This page isn't here" : "This product isn't here"}</h1>
      <p>{page ? 'The link may be old.' : 'It may have sold out or moved.'}</p>
      {first ? (
        <a className="missing__link" href={href.category(first.id)}>See all {first.name.toLowerCase()}</a>
      ) : (
        <a className="missing__link" href={href.home}>Back to the home page</a>
      )}
    </section>
  )
}
