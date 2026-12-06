import { useEffect, useRef, useState } from 'react'
import { ACCOUNTS, CONTACT, egp } from './content'
import { account, fullName, useAccount } from './account'
import { href } from './router'

// ---------- Avatar ----------
// No photo uploads: a drawn bust in the room's colours, with short hair or long hair by the
// gender on the account, and a plain bust before one is picked.
export function Avatar({ gender, size = 40, className = '' }) {
  return (
    <svg className={`avatar ${className}`} viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <g>
        <rect width="64" height="64" fill="#e6dccd" />
        {gender === 'female' && (
          <path d="M19.4 28.5C19.4 18.4 25 12 32 12s12.6 6.4 12.6 16.5v14.3c-2.7 2.6-6.6 3.6-8.7 3.6h-7.8c-2.1 0-6-1-8.7-3.6z" fill="#15120f" />
        )}
        <path d="M9 64c1.6-12.8 10.8-19.6 23-19.6S53.4 51.2 55 64z" fill="#624535" />
        <path d="M27.6 36h8.8v10.2h-8.8z" fill="#55392b" />
        <ellipse cx="32" cy="27.6" rx="10.6" ry="12.2" fill="#624535" />
        {gender === 'male' && (
          <path d="M21.3 26.6c-.9-8.6 4-14.6 10.7-14.6 6.9 0 11.8 5.4 10.9 14-1.3-4-4.3-6.6-8.9-7.2-2.6 2.6-7.6 4.6-12.7 7.8z" fill="#15120f" />
        )}
        {gender === 'female' && (
          <path d="M21.5 27c.3-7.8 5-12.6 10.5-12.6 5.9 0 10.4 4.8 10.5 12.4-4-1.1-7.8-3.9-9.8-7.5-2.1 3.8-6.3 6.6-11.2 7.7z" fill="#15120f" />
        )}
      </g>
    </svg>
  )
}

// ---------- Small parts shared by the forms ----------
function Field({ label, hint, children }) {
  return (
    <label className="auth__field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

function Password({ value, onChange, autoComplete, label = 'Password', hint }) {
  const [shown, setShown] = useState(false)
  return (
    <Field label={label} hint={hint}>
      <span className="auth__password">
        <input
          type={shown ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          minLength={8}
          required
        />
        <button type="button" className="auth__show" onClick={() => setShown((v) => !v)} aria-pressed={shown}>
          {shown ? 'Hide' : 'Show'}
        </button>
      </span>
    </Field>
  )
}

function GenderChoice({ value, onChange, light }) {
  return (
    <fieldset className={`auth__gender${light ? ' auth__gender--light' : ''}`}>
      <legend>Avatar</legend>
      {[
        ['male', 'Male'],
        ['female', 'Female'],
      ].map(([v, name]) => (
        <label key={v} className={value === v ? 'is-on' : ''}>
          <input type="radio" name={light ? 'gender-page' : 'gender'} value={v} checked={value === v} onChange={() => onChange(v)} required />
          <Avatar gender={v} size={36} />
          <span>{name}</span>
        </label>
      ))}
    </fieldset>
  )
}

const looksLikePhone = (v) => /^\+?[0-9 ()-]{7,20}$/.test(v.trim()) && v.replace(/\D/g, '').length >= 10

// ---------- Sign in / create account ----------
// Built like the cart: a black panel for the form, and the room's wall beside it (above it on
// phones) with the sign-up offer brushed on like the prices on the home page.
export function AuthDialog({ start = 'signin', onClose }) {
  const { profile } = useAccount()
  const [view, setView] = useState(start) // signin, signup, code, forgot, reset, welcome
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [phone, setPhone] = useState('')
  const [gender, setGender] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [wait, setWait] = useState(0) // seconds until another code can be sent
  const panel = useRef(null)
  const offer = ACCOUNTS.offer

  useEffect(() => {
    account.load().catch(() => {})
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  useEffect(() => {
    if (wait <= 0) return
    const t = setTimeout(() => setWait((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  // a new screen starts at its top, with its first field ready
  useEffect(() => {
    setError('')
    panel.current?.scrollTo?.(0, 0)
    panel.current?.querySelector('input:not([type=radio]), button.auth__submit')?.focus()
  }, [view])

  const go = (v) => {
    setInfo('')
    setView(v)
  }
  const attempt = async (fn) => {
    setBusy(true)
    setError('')
    try {
      await fn()
    } catch (e) {
      setError(e.message)
      return e
    } finally {
      setBusy(false)
    }
  }

  const signIn = (e) => {
    e.preventDefault()
    attempt(async () => {
      try {
        await account.signIn(email.trim(), password)
        go('welcome')
      } catch (err) {
        if (err.code !== 'unconfirmed') throw err
        await account.resend(email.trim()).catch(() => {})
        setWait(60)
        setInfo('This account isn’t confirmed yet. We sent a new code.')
        setView('code')
      }
    })
  }

  const signUp = (e) => {
    e.preventDefault()
    if (!looksLikePhone(phone)) return setError('Type your mobile number with its 11 digits, like 010 1234 5678.')
    if (!gender) return setError('Pick an avatar.')
    attempt(async () => {
      const how = await account.signUp({ firstName: first.trim(), lastName: last.trim(), email: email.trim(), phone: phone.trim(), gender, password })
      if (how === 'in') return go('welcome')
      setWait(60)
      go('code')
    })
  }

  const confirm = (token) =>
    attempt(async () => {
      await account.verify(email.trim(), token, 'signup')
      go('welcome')
    }).then((err) => err && setCode(''))

  const onCode = (v) => {
    const digits = v.replace(/\D/g, '').slice(0, 6)
    setCode(digits)
    if (digits.length === 6 && !busy) confirm(digits)
  }

  const resend = () =>
    attempt(async () => {
      await account.resend(email.trim())
      setWait(60)
      setInfo('A new code is on its way.')
    })

  const sendReset = (e) => {
    e.preventDefault()
    attempt(async () => {
      await account.sendReset(email.trim())
      setWait(60)
      setCode('')
      setPassword('')
      go('reset')
    })
  }

  const reset = (e) => {
    e.preventDefault()
    attempt(async () => {
      await account.verify(email.trim(), code, 'recovery')
      await account.setPassword(password)
      go('welcome')
    })
  }

  const tabs = (view === 'signin' || view === 'signup') && (
    <div className="auth__tabs" role="tablist" aria-label="Account">
      <button role="tab" aria-selected={view === 'signin'} onClick={() => go('signin')} id="auth-title">
        Sign in
      </button>
      {ACCOUNTS.open && (
        <button role="tab" aria-selected={view === 'signup'} onClick={() => go('signup')}>
          Create account
        </button>
      )}
    </div>
  )

  return (
    <div className="auth" role="dialog" aria-modal="true" aria-labelledby="auth-title">
      <section className="auth__wall" aria-hidden="true">
        <img className="auth__room" src="img/room.webp" alt="" draggable="false" />
        <div className="auth__print">
          {offer > 0 && ACCOUNTS.open ? (
            <>
              {ACCOUNTS.wall.note && <p className="auth__printNote">{ACCOUNTS.wall.note}</p>}
              {ACCOUNTS.wall.big && <p className="auth__printBig">{ACCOUNTS.wall.big}</p>}
              {ACCOUNTS.wall.line && <p className="auth__printLine">{ACCOUNTS.wall.line}</p>}
            </>
          ) : (
            <p className="auth__printBig auth__printBig--tag">{CONTACT.tagline || 'A class above.'}</p>
          )}
        </div>
      </section>

      <aside className="auth__panel" ref={panel}>
        <div className="auth__top">
          <img className="auth__logo" src="img/logo-velen.svg" alt="VELEN" />
          <button className="auth__close" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {tabs}

        {view === 'signin' && (
          <form className="auth__form" onSubmit={signIn}>
            <Field label="Email">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </Field>
            <Password value={password} onChange={setPassword} autoComplete="current-password" />
            {error && <p className="auth__error" role="alert">{error}</p>}
            <button className="auth__submit" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
            <button type="button" className="auth__link" onClick={() => go('forgot')}>
              Forgot your password?
            </button>
          </form>
        )}

        {view === 'signup' && (
          <form className="auth__form" onSubmit={signUp}>
            <div className="auth__pair">
              <Field label="First name">
                <input value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" maxLength={60} required />
              </Field>
              <Field label="Last name">
                <input value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" maxLength={60} required />
              </Field>
            </div>
            <Field label="Email">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </Field>
            <Field label="Mobile number" hint="For delivery calls and WhatsApp.">
              <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" maxLength={20} required />
            </Field>
            <GenderChoice value={gender} onChange={setGender} />
            <Password value={password} onChange={setPassword} autoComplete="new-password" hint="At least 8 characters." />
            {error && <p className="auth__error" role="alert">{error}</p>}
            <button className="auth__submit" disabled={busy}>{busy ? 'Creating…' : 'Create account'}</button>
            <p className="auth__fine">We’ll email you a 6-digit code to confirm the address.</p>
          </form>
        )}

        {view === 'code' && (
          <div className="auth__form">
            <h2 className="auth__title" id="auth-title">Check your email</h2>
            <p className="auth__text">
              We sent a 6-digit code to <strong>{email.trim()}</strong>. Type it here.
            </p>
            <input
              className="auth__code"
              value={code}
              onChange={(e) => onCode(e.target.value)}
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="6-digit code"
              maxLength={6}
              disabled={busy}
            />
            {error ? <p className="auth__error" role="alert">{error}</p> : info && <p className="auth__info" role="status">{info}</p>}
            <button className="auth__submit" disabled={busy || code.length < 6} onClick={() => confirm(code)}>
              {busy ? 'Checking…' : 'Confirm'}
            </button>
            <div className="auth__row">
              <button type="button" className="auth__link" onClick={resend} disabled={busy || wait > 0}>
                {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
              </button>
              <button type="button" className="auth__link" onClick={() => go('signup')}>
                Change email
              </button>
            </div>
            <p className="auth__fine">Can’t see it? Look in Spam or Promotions. The code works for 10 minutes.</p>
          </div>
        )}

        {view === 'forgot' && (
          <form className="auth__form" onSubmit={sendReset}>
            <h2 className="auth__title" id="auth-title">Reset your password</h2>
            <p className="auth__text">Type the email on your account. We’ll send a 6-digit code to choose a new password.</p>
            <Field label="Email">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
            </Field>
            {error && <p className="auth__error" role="alert">{error}</p>}
            <button className="auth__submit" disabled={busy}>{busy ? 'Sending…' : 'Send the code'}</button>
            <button type="button" className="auth__link" onClick={() => go('signin')}>
              Back to sign in
            </button>
          </form>
        )}

        {view === 'reset' && (
          <form className="auth__form" onSubmit={reset}>
            <h2 className="auth__title" id="auth-title">New password</h2>
            <p className="auth__text">
              If <strong>{email.trim()}</strong> has an account, a code is on its way. Type it with your new password.
            </p>
            <input
              className="auth__code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              aria-label="6-digit code"
              maxLength={6}
              required
            />
            <Password value={password} onChange={setPassword} autoComplete="new-password" label="New password" hint="At least 8 characters." />
            {error && <p className="auth__error" role="alert">{error}</p>}
            <button className="auth__submit" disabled={busy || code.length < 6}>{busy ? 'Saving…' : 'Save and sign in'}</button>
            <button type="button" className="auth__link" onClick={sendReset} disabled={busy || wait > 0}>
              {wait > 0 ? `Send a new code in ${wait}s` : 'Send a new code'}
            </button>
          </form>
        )}

        {view === 'welcome' && (
          <div className="auth__form auth__welcome">
            <Avatar gender={profile?.gender} size={72} />
            <h2 className="auth__title" id="auth-title">
              {profile?.first_name ? `Welcome, ${profile.first_name}.` : 'You’re signed in.'}
            </h2>
            <p className="auth__text">
              {ACCOUNTS.offer > 0
                ? `${ACCOUNTS.offer}% off your first order is ready. You’ll see it in the cart.`
                : 'Your details are filled in at checkout, and your orders are saved to your account.'}
            </p>
            <button className="auth__submit" onClick={onClose}>
              Continue shopping
            </button>
            <a className="auth__link" href="#/account" onClick={onClose}>
              Your account
            </a>
          </div>
        )}
      </aside>
    </div>
  )
}

// ---------- The account page (#/account) ----------
// Laid out like the help page: a quiet bar, a short list on the left, big titles on the right.
const STATUS = { new: 'Received', confirmed: 'Confirmed', shipped: 'On its way', delivered: 'Delivered', refused: 'Refused at the door', cancelled: 'Cancelled' }
const dateOf = (iso) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function AccountPage({ onAuth }) {
  const { ready, user, profile, offer } = useAccount()
  if (!ready) return <section className="help account" aria-busy="true" />
  if (!user)
    return (
      <section className="help account">
        <div className="shop__bar help__bar">
          <span>Account</span>
          <span />
        </div>
        <div className="account__out">
          <h1 className="help__title">Your account</h1>
          <p className="help__text">Sign in to see your orders and keep your details for checkout. Ordering without an account works too.</p>
          <div className="account__buttons">
            <button className="account__save" onClick={() => onAuth('signin')}>
              Sign in
            </button>
            {ACCOUNTS.open && (
              <button className="account__ghost" onClick={() => onAuth('signup')}>
                Create account
              </button>
            )}
          </div>
        </div>
      </section>
    )
  return <AccountIn key={user.id} profile={profile} email={profile?.email || user.email} offer={offer} />
}

function AccountIn({ profile, email, offer }) {
  const [first, setFirst] = useState(profile?.first_name || '')
  const [last, setLast] = useState(profile?.last_name || '')
  const [phone, setPhone] = useState(profile?.phone || '')
  const [gender, setGender] = useState(profile?.gender || '')
  const [saved, setSaved] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [password, setPassword] = useState('')
  const [pwNote, setPwNote] = useState('')
  const [pwError, setPwError] = useState('')
  const [orders, setOrders] = useState(null)

  useEffect(() => {
    account.orders().then(setOrders).catch(() => setOrders([]))
  }, [])

  const changed =
    first !== (profile?.first_name || '') || last !== (profile?.last_name || '') || phone !== (profile?.phone || '') || gender !== (profile?.gender || '')

  const save = async (e) => {
    e.preventDefault()
    setSaved('')
    setError('')
    if (!looksLikePhone(phone)) return setError('Type your mobile number with its 11 digits, like 010 1234 5678.')
    setBusy(true)
    try {
      await account.saveProfile({ firstName: first.trim(), lastName: last.trim(), phone: phone.trim(), gender })
      setSaved('Saved.')
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  const savePassword = async (e) => {
    e.preventDefault()
    setPwNote('')
    setPwError('')
    setBusy(true)
    try {
      await account.setPassword(password)
      setPassword('')
      setPwNote('Your password is changed.')
    } catch (err) {
      setPwError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="help account">
      <div className="shop__bar help__bar">
        <span>Account</span>
        <span>{email}</span>
      </div>
      <div className="help__body">
        <nav className="help__nav account__side" aria-label="Account">
          <div className="account__who">
            <Avatar gender={profile?.gender} size={88} />
            <div className="account__whoText">
              <p className="account__name">{fullName(profile) || 'Your account'}</p>
              <p className="account__email">{email}</p>
            </div>
          </div>
          <a href="#/account" onClick={(e) => (e.preventDefault(), document.getElementById('account-profile')?.scrollIntoView({ block: 'start' }))}>
            Profile
          </a>
          <a href="#/account" onClick={(e) => (e.preventDefault(), document.getElementById('account-orders')?.scrollIntoView({ block: 'start' }))}>
            Orders
          </a>
          <a href="#/account" onClick={(e) => (e.preventDefault(), document.getElementById('account-password')?.scrollIntoView({ block: 'start' }))}>
            Password
          </a>
          <button className="account__signout" onClick={() => account.signOut().then(() => (window.location.hash = href.home))}>
            Sign out
          </button>
        </nav>

        <div className="help__content">
          <article className="help__part" id="account-profile">
            <h1 className="help__title">Profile</h1>
            {offer > 0 && (
              <p className="account__offer">
                <strong>{offer}% off your first order</strong> is waiting. It comes off in the cart when you check out signed in.
              </p>
            )}
            <form className="account__form" onSubmit={save}>
              <div className="account__pair">
                <label className="account__field">
                  <span>First name</span>
                  <input value={first} onChange={(e) => setFirst(e.target.value)} autoComplete="given-name" maxLength={60} required />
                </label>
                <label className="account__field">
                  <span>Last name</span>
                  <input value={last} onChange={(e) => setLast(e.target.value)} autoComplete="family-name" maxLength={60} required />
                </label>
              </div>
              <label className="account__field">
                <span>Mobile number</span>
                <input type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" maxLength={20} required />
              </label>
              <div className="account__field account__field--static">
                <span>Email</span>
                <p>{email}</p>
              </div>
              <GenderChoice value={gender} onChange={setGender} light />
              {error && <p className="account__error" role="alert">{error}</p>}
              {saved && !changed && <p className="account__done" role="status">{saved}</p>}
              <button className="account__save" disabled={busy || !changed}>Save changes</button>
            </form>
          </article>

          <article className="help__part" id="account-orders">
            <h2 className="help__title">Orders</h2>
            {orders === null ? (
              <p className="help__text account__muted">Loading your orders…</p>
            ) : orders.length === 0 ? (
              <p className="help__text">No orders yet. Orders you place while signed in show up here.</p>
            ) : (
              <dl className="help__list account__orders">
                {orders.map((o) => (
                  <div key={o.number}>
                    <dt>
                      Order {o.number}
                      <span>{dateOf(o.created_at)}</span>
                    </dt>
                    <dd>
                      <span className="account__items">{(o.items || []).map((i) => `${i.name}${i.size ? `, size ${i.size}` : ''}${i.qty > 1 ? ` x${i.qty}` : ''}`).join('; ')}</span>
                      <span className="account__orderFoot">
                        <span>{STATUS[o.status] || o.status}</span>
                        <span>EGP {egp(Number(o.total))}</span>
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </article>

          <article className="help__part" id="account-password">
            <h2 className="help__title">Password</h2>
            <form className="account__form" onSubmit={savePassword}>
              <label className="account__field">
                <span>New password</span>
                <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" minLength={8} required />
                <small>At least 8 characters.</small>
              </label>
              {pwError && <p className="account__error" role="alert">{pwError}</p>}
              {pwNote && <p className="account__done" role="status">{pwNote}</p>}
              <button className="account__save" disabled={busy || password.length < 8}>Change password</button>
            </form>
          </article>
        </div>
      </div>
    </section>
  )
}
