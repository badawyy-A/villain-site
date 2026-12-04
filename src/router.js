import { useEffect, useLayoutEffect, useState } from 'react'

// Hash routes, so the site works on GitHub Pages without a server:
//   #/                home
//   #/shoes  #/socks  a category
//   #/p/<id>          one product
//   #/help/<section>  shipping, sizes or contact
//   #/offers          the offers, on stands
export const href = {
  home: '#/',
  category: (id) => `#/${id}`,
  product: (id) => `#/p/${id}`,
  help: (section) => `#/help/${section}`,
  offers: '#/offers',
}

const read = () => {
  const parts = window.location.hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  if (parts[0] === 'p' && parts[1]) return { page: 'product', id: parts[1] }
  if (parts[0] === 'help') return { page: 'help', id: parts[1] || 'shipping' }
  if (parts[0] === 'shoes' || parts[0] === 'socks') return { page: 'category', id: parts[0] }
  if (parts[0] === 'offers') return { page: 'offers', id: parts[1] || null }
  return { page: 'home', id: null }
}

// Scroll memory: a link click opens the new page at the top; Back and Forward
// return to where the visitor was, so leaving a product returns them to the
// same place in the list.
const scrolls = {}
let byLink = false
if (typeof window !== 'undefined') {
  window.addEventListener('click', (e) => {
    const a = e.target.closest?.('a[href^="#/"]')
    if (a) byLink = true
  }, true)
}

export function useRoute() {
  const [route, setRoute] = useState(read)
  const [key, setKey] = useState(window.location.hash)

  useEffect(() => {
    const onChange = (e) => {
      const old = new URL(e.oldURL).hash || '#/'
      scrolls[old] = window.scrollY
      setRoute(read())
      setKey(window.location.hash || '#/')
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  useLayoutEffect(() => {
    const y = byLink ? 0 : scrolls[key] || 0
    byLink = false
    window.scrollTo(0, y)
  }, [key])

  return route
}
