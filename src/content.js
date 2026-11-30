// Every product in the store. The shoes also take turns on the home page stand, in this order.
// SAMPLE DATA, to be replaced with the real stock: prices (EGP), sizes, and the socks entry.
// `scale` is the product's width relative to the stand's width on the home page.
const SHOE_SIZES = ['40', '40.5', '41', '42', '42.5', '43', '44', '44.5', '45'] // EU, sample

export const PRODUCTS = [
  { id: 'vomero', category: 'shoes', brand: 'Nike', label: 'Nike Zoom Vomero 5', price: '4,850', image: 'img/vomero.webp', scale: 0.76, sizes: SHOE_SIZES },
  { id: 'nb1906a', category: 'shoes', brand: 'New Balance', label: 'New Balance 1906A', price: '5,200', image: 'img/nb1906a.webp', scale: 0.76, sizes: SHOE_SIZES },
  { id: 'aj1-mocha', category: 'shoes', brand: 'Jordan', label: 'Air Jordan 1 Low, mocha', price: '6,400', image: 'img/aj1-mocha.webp', scale: 0.76, sizes: SHOE_SIZES },
  { id: 'aj1-olive', category: 'shoes', brand: 'Jordan', label: 'Air Jordan 1 Low, olive', price: '6,400', image: 'img/aj1-olive.webp', scale: 0.76, sizes: SHOE_SIZES },
  { id: 'speedcat', category: 'shoes', brand: 'Puma', label: 'Puma Speedcat', price: '3,900', image: 'img/speedcat.webp', scale: 0.76, sizes: SHOE_SIZES },
  { id: 'p6000', category: 'shoes', brand: 'Nike', label: 'Nike P-6000', price: '4,300', image: 'img/p6000.webp', scale: 0.76, sizes: SHOE_SIZES },
  { id: 'onitsuka', category: 'shoes', brand: 'Onitsuka Tiger', label: 'Onitsuka Tiger Mexico 66', price: '4,600', image: 'img/shoe-side.webp', scale: 0.74, sizes: SHOE_SIZES },
  { id: 'aj1-chicago', category: 'shoes', brand: 'Jordan', label: 'Air Jordan 1 High, Chicago', price: '7,200', image: 'img/aj1-chicago.webp', scale: 0.63, sizes: SHOE_SIZES },
  // the socks from the category clip; name, price and size are samples
  { id: 'lightning-crew', category: 'socks', brand: 'VELEN', label: 'Lightning crew socks', price: '350', image: 'img/socks-lightning.webp', sizes: ['One size'] },
]

export const SHOES = PRODUCTS.filter((p) => p.category === 'shoes')

export const CATEGORIES = [
  { id: 'shoes', name: 'Shoes', label: 'Footwear', line: 'Jordan, Nike, New Balance, Puma and Onitsuka.' },
  { id: 'socks', name: 'Socks', label: 'The details', line: 'Crew and ankle socks.' },
]

// Store facts the client confirmed (Nov 2026)
export const DELIVERY = {
  days: '3 days anywhere outside Arish',
  fee: 60, // EGP
}

// Sample contact details. Replace with the real ones.
export const CONTACT = {
  phone: '+20 100 123 4567',
  showroom: 'Arish, North Sinai',
}

// Nike men's footwear size chart (nike.com/size-fit/mens-footwear), the sizes we carry.
// Foot length is the foot itself, not the cm printed on the box.
export const SIZE_CHART = [
  { eu: '40', us: '7', uk: '6', cm: '24.5' },
  { eu: '40.5', us: '7.5', uk: '6.5', cm: '25' },
  { eu: '41', us: '8', uk: '7', cm: '25.4' },
  { eu: '42', us: '8.5', uk: '7.5', cm: '25.8' },
  { eu: '42.5', us: '9', uk: '8', cm: '26.2' },
  { eu: '43', us: '9.5', uk: '8.5', cm: '26.7' },
  { eu: '44', us: '10', uk: '9', cm: '27.1' },
  { eu: '44.5', us: '10.5', uk: '9.5', cm: '27.5' },
  { eu: '45', us: '11', uk: '10', cm: '27.9' },
]
