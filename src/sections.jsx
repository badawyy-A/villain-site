// Renders a list of sections from the dashboard. The page templates (home, category,
// product, help) and pages made in the dashboard all go through here, so a section
// added in the dashboard shows up wherever it was added.
import { CATEGORIES, CONTACT, PRODUCTS, SIZE_GUIDE, fill, toHref } from './content'
import { CategoryRows, Clip, Film, Promises, Stand } from './App'
import { OffersSection } from './offers'
import { ProductCard, SizeTable, listItems } from './pages'
import { href } from './router'

export function Sections({ list, ctx = {} }) {
  return list.map((sec) => <Section key={sec.id} sec={sec} ctx={ctx} />)
}

function Section({ sec, ctx }) {
  const p = sec.props || {}
  switch (sec.type) {
    case 'hero':
      return <Stand p={p} onAdd={ctx.onAdd} header={null} showIntro={false} inline />
    case 'film':
      return p.video || p.videoPhone ? <Film p={p} /> : null
    case 'offers':
      return <OffersSection p={p} onAddOffer={ctx.onAddOffer} />
    case 'collection':
      return <CategoryRows p={p} />
    case 'promises':
      return <Promises p={p} />
    case 'promisesRef':
      return <Promises />
    case 'productsRow':
      return <ProductsRow p={p} ctx={ctx} />
    case 'banner':
      return <Banner p={p} />
    case 'text':
      return <TextBlock p={p} ctx={ctx} />
    case 'image':
      return <Picture p={p} />
    case 'video':
      return <VideoBlock p={p} />
    case 'facts':
      return <Facts p={p} ctx={ctx} />
    case 'sizeGuide':
      return <SizeGuide p={p} ctx={ctx} />
    default:
      return null // the category and product templates draw their own fixed sections
  }
}

// a heading that is the page title when it opens the help page
function Title({ ctx, className, children }) {
  return ctx.inHelp && ctx.first ? <h1 className={className}>{children}</h1> : <h2 className={className}>{children}</h2>
}

function Link({ to, className, children }) {
  const url = toHref(to)
  if (!url) return null
  const out = /^https?:/.test(url)
  return (
    <a className={className} href={url} {...(out ? { target: '_blank', rel: 'noreferrer' } : {})}>
      {children}
    </a>
  )
}

// A row of product cards, picked by hand or from a category. On a product page it leaves
// out the product being shown and its other colours.
function ProductsRow({ p, ctx }) {
  const here = ctx.product
  const from = p.source === 'picked' ? (p.products || []).map((id) => PRODUCTS.find((x) => x.id === id)).filter(Boolean) : PRODUCTS.filter((x) => x.category === (p.category || CATEGORIES[0]?.id))
  const items = listItems(from)
    .filter((x) => !here || (here.model ? x.model !== here.model : x.id !== here.id))
    .slice(0, Number(p.limit) || 4)
  if (!items.length) return null
  const cat = p.source !== 'picked' && CATEGORIES.find((c) => c.id === p.category)
  return (
    <section className="more shell" aria-label={p.heading || 'Products'}>
      {(p.heading || (cat && p.link)) && (
        <div className="more__head">
          {p.heading ? <h2>{p.heading}</h2> : <span />}
          {cat && p.link && <a href={href.category(cat.id)}>{p.link}</a>}
        </div>
      )}
      <ul className="plp__grid">
        {items.map((x, i) => (
          <ProductCard key={x.id} p={x} index={i} />
        ))}
      </ul>
    </section>
  )
}

function Banner({ p }) {
  if (!p.image && !p.headline) return null
  return (
    <section className="banner" style={{ '--shade': (Number(p.shade ?? 25) / 100).toFixed(2) }} aria-label={p.headline || 'Banner'}>
      {p.image && <img className="banner__img" src={p.image} alt="" loading="lazy" />}
      <div className="banner__copy">
        {p.headline && <h2 className="banner__title">{p.headline}</h2>}
        {p.line && <p className="banner__line">{fill(p.line)}</p>}
        {p.button && (
          <Link to={p.to} className="banner__button">
            {p.button}
            <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
              <path d="M3 9l6-6M4 3h5v5" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
          </Link>
        )}
      </div>
    </section>
  )
}

function TextBlock({ p, ctx }) {
  const paras = fill(p.body)
    .split(/\n\s*\n/)
    .map((x) => x.trim())
    .filter(Boolean)
  if (!p.heading && !paras.length) return null
  return (
    <section className={`textblock${ctx.inHelp ? '' : ' shell'}${p.align === 'center' ? ' textblock--center' : ''}`}>
      {p.heading && <Title ctx={ctx} className="textblock__title">{p.heading}</Title>}
      {paras.map((x, i) => (
        <p key={i} className="textblock__p">
          {x.split('\n').map((line, j) => (
            <span key={j}>
              {j > 0 && <br />}
              {line}
            </span>
          ))}
        </p>
      ))}
    </section>
  )
}

function Picture({ p }) {
  if (!p.image) return null
  const img = <img className="picture__img" src={p.image} alt={p.caption || ''} loading="lazy" />
  return (
    <figure className={`picture${p.full === false ? ' picture--framed shell' : ''}`}>
      {toHref(p.to) ? <Link to={p.to}>{img}</Link> : img}
      {p.caption && <figcaption className="picture__caption">{p.caption}</figcaption>}
    </figure>
  )
}

function VideoBlock({ p }) {
  if (!p.video) return null
  return (
    <figure className="clipblock shell">
      <div className="clipblock__box">
        <Clip src={p.video} poster={p.poster} />
      </div>
      {p.caption && <figcaption className="picture__caption">{p.caption}</figcaption>}
    </figure>
  )
}

// Short facts (shipping, contact). Inside the help page they take its layout.
function Facts({ p, ctx }) {
  const items = (p.items || []).filter((x) => x.title || x.line)
  if (!items.length && !p.heading) return null
  const phone = CONTACT.phone
  const body = (
    <>
      {p.heading && <Title ctx={ctx} className="help__title">{p.heading}</Title>}
      <dl className="help__list">
        {items.map((x, i) => {
          const line = fill(x.line)
          return (
            <div key={i}>
              <dt>{fill(x.title)}</dt>
              <dd>{phone && line === phone ? <a href={`tel:${phone.replace(/[^\d+]/g, '')}`}>{line}</a> : line}</dd>
            </div>
          )
        })}
      </dl>
    </>
  )
  return ctx.inHelp ? body : <section className="facts shell">{body}</section>
}

function SizeGuide({ p, ctx }) {
  const body = (
    <>
      {p.heading && <Title ctx={ctx} className="help__title">{p.heading}</Title>}
      {SIZE_GUIDE.note && <p className="help__text">{SIZE_GUIDE.note}</p>}
      <SizeTable />
    </>
  )
  return ctx.inHelp ? body : <section className="facts shell">{body}</section>
}
