// Customer accounts, through Supabase Auth (the dashboard's database). Signing in is optional:
// guests still order on WhatsApp. Supabase's library loads only when it's needed, when the
// visitor opens sign in or comes back with a saved session, so the shop doesn't wait for it.
import { useEffect, useState } from 'react'
import { SB_KEY, SB_URL, connected } from './live'

const STORAGE = 'velen.auth'
let client = null
let state = { ready: false, user: null, profile: null, offer: 0 }
const subs = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  subs.forEach((f) => f(state))
}

async function sb() {
  if (!connected) throw problem({ message: 'offline' })
  if (!client) {
    const { createClient } = await import('@supabase/supabase-js')
    client = createClient(SB_URL, SB_KEY, {
      auth: { storageKey: STORAGE, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
    })
    // outside the library's own lock, as its docs ask
    client.auth.onAuthStateChange((_event, session) => setTimeout(() => apply(session?.user || null), 0))
  }
  return client
}

async function apply(user) {
  if (!user) return set({ ready: true, user: null, profile: null, offer: 0 })
  const same = state.user?.id === user.id && state.profile
  set({ user })
  if (!same) await refresh()
  else set({ ready: true })
}

// the customer's profile and whether the first-order offer still applies
export async function refresh() {
  const c = await sb()
  const uid = state.user?.id
  if (!uid) return
  const [{ data: profile }, { data: offer }] = await Promise.all([
    c.from('profiles').select('email, full_name, first_name, last_name, phone, gender').eq('id', uid).maybeSingle(),
    c.rpc('first_order_offer'),
  ])
  set({ ready: true, profile: profile || { email: state.user.email }, offer: Number(offer) || 0 })
}

// on load: only a visitor with a saved session pulls in the library
export function startAccount() {
  let saved = null
  try {
    saved = localStorage.getItem(STORAGE)
  } catch {
    /* storage blocked: treat as signed out */
  }
  if (!connected || !saved) return set({ ready: true })
  sb()
    .then((c) => c.auth.getSession())
    .then(({ data }) => apply(data.session?.user || null))
    .catch(() => set({ ready: true }))
}

export function useAccount() {
  const [s, setS] = useState(state)
  useEffect(() => {
    subs.add(setS)
    setS(state)
    return () => subs.delete(setS)
  }, [])
  return s
}

export const fullName = (p) => (p ? [p.first_name, p.last_name].filter(Boolean).join(' ') || p.full_name || '' : '')

// Supabase's answers, said the way the store speaks. err.code marks the ones the screens act on.
function problem(e) {
  const m = String(e?.message || '')
  const code = e?.code || ''
  const out = (text, c = '') => Object.assign(new Error(text), { code: c })
  if (m === 'offline') return out('Accounts open once the store is connected.')
  if (code === 'email_not_confirmed' || /not confirmed/i.test(m)) return out('Confirm your email first.', 'unconfirmed')
  if (code === 'invalid_credentials' || /invalid login/i.test(m)) return out('That email and password don’t match.')
  if (code === 'user_already_exists' || /already registered|already exists/i.test(m))
    return out('There’s already an account with this email. Sign in instead.', 'exists')
  if (code === 'otp_expired' || /token has expired|invalid.*(otp|token)|otp.*invalid/i.test(m)) return out('That code is wrong or has expired.')
  if (/rate limit|too many|security purposes/i.test(m) || code.startsWith('over_')) return out('Too many tries just now. Wait a minute, then try again.')
  if (code === 'weak_password' || /password should|at least/i.test(m)) return out('Use a password of at least 8 characters.')
  if (code === 'email_address_invalid' || /email address .* invalid|unable to validate email/i.test(m)) return out('Check the email address.')
  if (code === 'signup_disabled' || /signups? not allowed|database error saving new user|sign up is closed/i.test(m))
    return out('New accounts are paused right now. You can still order as a guest.')
  if (code === 'same_password') return out('That’s already your password.')
  if (/fetch|network|load failed/i.test(m)) return out('Couldn’t reach the store. Check your connection and try again.')
  return out('Something went wrong. Try again in a moment.')
}

const run = async (fn) => {
  const c = await sb()
  const { data, error } = await fn(c)
  if (error) throw problem(error)
  return data
}

export const account = {
  load: () => sb(), // start loading the library while the visitor types

  async signIn(email, password) {
    const data = await run((c) => c.auth.signInWithPassword({ email, password }))
    await apply(data.user)
  },

  // 'code' when an email code is on its way, 'in' if Supabase signed them straight in
  async signUp({ firstName, lastName, email, phone, gender, password }) {
    const data = await run((c) =>
      c.auth.signUp({
        email,
        password,
        options: {
          data: { first_name: firstName, last_name: lastName, full_name: `${firstName} ${lastName}`.trim(), phone, gender },
        },
      })
    )
    // an address that already has an account comes back with no identities and no email sent
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0)
      throw Object.assign(new Error('There’s already an account with this email. Sign in instead.'), { code: 'exists' })
    if (data.session) {
      await apply(data.user)
      return 'in'
    }
    return 'code'
  },

  async verify(email, token, type = 'signup') {
    const data = await run((c) => c.auth.verifyOtp({ email, token, type }))
    await apply(data.user)
  },

  resend: (email) => run((c) => c.auth.resend({ type: 'signup', email })),
  sendReset: (email) => run((c) => c.auth.resetPasswordForEmail(email)),
  setPassword: (password) => run((c) => c.auth.updateUser({ password })),

  async saveProfile({ firstName, lastName, phone, gender }) {
    const c = await sb()
    const { error } = await c
      .from('profiles')
      .update({ first_name: firstName, last_name: lastName, full_name: `${firstName} ${lastName}`.trim(), phone, gender })
      .eq('id', state.user.id)
    if (error) throw problem(error)
    await refresh()
  },

  async orders() {
    const c = await sb()
    const { data, error } = await c
      .from('orders')
      .select('number, created_at, status, items, subtotal, discount, shipping, total')
      .eq('customer_id', state.user.id)
      .order('created_at', { ascending: false })
      .limit(50)
    if (error) throw problem(error)
    return data || []
  },

  // a signed-in checkout: the order is saved in the dashboard's Orders, priced by the database
  async placeOrder(payload) {
    const c = await sb()
    const { data, error } = await c.rpc('place_order', { payload })
    if (error) throw problem(error)
    refresh().catch(() => {})
    return data
  },

  async signOut() {
    const c = await sb()
    await c.auth.signOut()
    set({ user: null, profile: null, offer: 0 })
  },
}
