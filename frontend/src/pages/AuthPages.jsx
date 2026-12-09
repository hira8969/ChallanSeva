import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowLeft, Briefcase, CheckCircle2, KeyRound, LockKeyhole, Smartphone } from 'lucide-react'
import BrandLogo from '../assets/BrandLogo'
import heroBikeImg from '../assets/hero-bike.jpg'
import heroSuvImg from '../assets/hero-suv.jpg'
import { ErrorMessage, SuccessMessage } from '../components/Feedback'
import { useAuth } from '../context/AuthContext'
import { usePageTitle } from '../hooks/usePageTitle'
import api, { getErrorMessage } from '../services/api'
import { INDIAN_STATES } from '../utils/constants'
import './AuthPages.css'

function roleHome(role) {
  if (role === 'agent') return '/agent'
  if (role === 'admin' || role === 'super_admin') return '/admin/dashboard'
  return '/customer'
}

function AuthShell({ eyebrow, title, subtitle, children }) {
  return (
    <section className="cs-auth-page">
      <div className="cs-auth-split">
        <aside className="cs-auth-showcase">
          <div className="cs-auth-showcase-head">
            <Link to="/" className="cs-auth-back">
              <ArrowLeft size={15} /> Back to CHALAN SEVA.org
            </Link>
            <Link to="/" aria-label="CHALAN SEVA.org Home">
              <BrandLogo variant="light" />
            </Link>
          </div>

          <div className="cs-auth-showcase-copy">
            <h2>One Unified Portal for Every Car &amp; Bike in India</h2>
            <p>
              Verify RC records, track pending traffic challans, check API Setu road tax, and manage assistance cases in one secure workspace.
            </p>
            <ul className="cs-auth-showcase-list">
              <li><CheckCircle2 size={15} /> Authorized VAHAN, Sarathi &amp; e-Challan Adapters</li>
              <li><CheckCircle2 size={15} /> Server-Verified Razorpay &amp; Cashfree Receipts</li>
              <li><CheckCircle2 size={15} /> Saved Vehicle Garage &amp; Agent Partner Portals</li>
            </ul>
          </div>

          <div className="cs-auth-vehicle-stage" aria-hidden="true">
            <img src={heroSuvImg} alt="Compact SUV studio visual" className="cs-auth-car-img" />
            <img src={heroBikeImg} alt="Sport motorcycle studio visual" className="cs-auth-bike-img" />
          </div>
        </aside>

        <div className="cs-auth-card-wrap">
          <div className="cs-auth-card">
            <p className="cs-eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            <p className="cs-auth-sub">{subtitle}</p>
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}

function safeNextPath(raw) {
  if (typeof raw !== 'string') return ''
  const trimmed = raw.trim()
  if (!trimmed.startsWith('/') || trimmed.startsWith('//') || trimmed.startsWith('/\\')) return ''
  return trimmed
}

export function LoginPage() {
  usePageTitle('Sign In')
  const { user, login, verifyOtpLogin } = useAuth()
  const navigate = useNavigate()
  const next = safeNextPath(new URLSearchParams(useLocation().search).get('next'))
  const [mode, setMode] = useState('password')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  useEffect(() => {
    if (user) navigate(next || roleHome(user.role), { replace: true })
  }, [user, next, navigate])

  async function handlePasswordLogin(e) {
    e.preventDefault()
    setError('')
    const val = identifier.trim()
    if (!val || !password) return setError('Enter your email or mobile number and password.')
    setBusy(true)
    try {
      const payload = val.includes('@') ? { email: val.toLowerCase(), password } : { phone: val, password }
      const signedIn = await login(payload)
      navigate(next || roleHome(signedIn.role), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function requestOtp() {
    setError('')
    setInfo('')
    if (!/^\+?[0-9\s()-]{10,20}$/.test(phone.trim())) return setError('Enter a valid 10-digit mobile number.')
    setBusy(true)
    try {
      const { data } = await api.post('/auth/otp/request', { phone: phone.trim(), purpose: 'login' })
      setOtpSent(true)
      setInfo(data.message || 'OTP dispatched to your mobile.')
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleOtpLogin(e) {
    e.preventDefault()
    setError('')
    if (!/^[0-9]{6}$/.test(otp.trim())) return setError('Enter the 6-digit OTP code.')
    setBusy(true)
    try {
      const data = await verifyOtpLogin({ phone: phone.trim(), otp: otp.trim(), purpose: 'login' })
      if (data.user) navigate(next || roleHome(data.user.role), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Customer & Partner Access"
      title="Sign in to CHALAN SEVA.org"
      subtitle="Access saved vehicles, search history, challan cases, and receipts."
    >
      <div className="cs-auth-tabs" role="tablist">
        <button
          type="button"
          className={mode === 'password' ? 'active' : ''}
          onClick={() => { setMode('password'); setError('') }}
        >
          <LockKeyhole size={14} /> Password
        </button>
        <button
          type="button"
          className={mode === 'otp' ? 'active' : ''}
          onClick={() => { setMode('otp'); setError('') }}
        >
          <Smartphone size={14} /> Mobile OTP
        </button>
      </div>

      {mode === 'password' ? (
        <form className="cs-form-stack" onSubmit={handlePasswordLogin} noValidate>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="login-id">Email or Mobile Number</label>
            <input
              id="login-id"
              className="cs-input"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder="you@example.com or 9876543210"
            />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="login-pw">Password</label>
            <input
              id="login-pw"
              className="cs-input"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          <div className="cs-auth-links-inline">
            <Link to="/forgot-password">Forgot password?</Link>
          </div>
          {error && <ErrorMessage message={error} />}
          <button type="submit" className="cs-btn cs-btn-primary cs-btn-full" disabled={busy}>
            {busy ? 'Signing in…' : 'Sign In'}
          </button>
        </form>
      ) : (
        <form className="cs-form-stack" onSubmit={handleOtpLogin} noValidate>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="otp-phone">Registered Mobile Number</label>
            <input
              id="otp-phone"
              className="cs-input"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="10-digit mobile number"
            />
          </div>
          {!otpSent ? (
            <button type="button" className="cs-btn cs-btn-secondary cs-btn-full" onClick={requestOtp} disabled={busy}>
              {busy ? 'Requesting OTP…' : 'Send 6-Digit OTP'}
            </button>
          ) : (
            <>
              <div className="cs-field">
                <label className="cs-field-label" htmlFor="otp-code">6-Digit Verification Code</label>
                <input
                  id="otp-code"
                  className="cs-input cs-mono"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  maxLength={6}
                  placeholder="123456"
                />
              </div>
              <button type="submit" className="cs-btn cs-btn-primary cs-btn-full" disabled={busy}>
                {busy ? 'Verifying…' : 'Verify & Sign In'}
              </button>
            </>
          )}
          {info && <SuccessMessage>{info}</SuccessMessage>}
          {error && <ErrorMessage message={error} />}
        </form>
      )}

      <p className="cs-auth-switch">
        New to CHALAN SEVA.org? <Link to={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Create Account</Link>
      </p>
      <div className="cs-auth-portal-links">
        <Link to="/agent/login">Business / Agent Portal</Link>
        <Link to="/admin">Enterprise Admin</Link>
      </div>
    </AuthShell>
  )
}

export function RegisterPage() {
  usePageTitle('Create Account')
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const next = safeNextPath(new URLSearchParams(useLocation().search).get('next'))
  const [form, setForm] = useState({ name: '', email: '', phone: '', city: '', state: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user) navigate(next || roleHome(user.role), { replace: true })
  }, [user, next, navigate])

  const change = (k) => (e) => setForm((cur) => ({ ...cur, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (form.name.trim().length < 2) return setError('Enter your full name.')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter a valid email address.')
    if (!/^\+?[0-9\s()-]{10,20}$/.test(form.phone.trim())) return setError('Enter a valid mobile number.')
    if (form.password.length < 10 || !/[a-z]/.test(form.password) || !/[A-Z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      return setError('Use a password with at least 10 characters, upper & lowercase letters, and a number.')
    }
    setBusy(true)
    try {
      const created = await register({
        ...form,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
      })
      navigate(next || roleHome(created.role), { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Create Account"
      title="Join CHALAN SEVA.org"
      subtitle="Save vehicles, monitor pending challans, and download verified receipts."
    >
      <form className="cs-form-stack" onSubmit={submit} noValidate>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="reg-name">Full Name</label>
          <input id="reg-name" className="cs-input" value={form.name} onChange={change('name')} maxLength={100} />
        </div>
        <div className="cs-form-row">
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="reg-email">Email</label>
            <input id="reg-email" className="cs-input" type="email" value={form.email} onChange={change('email')} />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="reg-phone">Mobile Number</label>
            <input id="reg-phone" className="cs-input" type="tel" value={form.phone} onChange={change('phone')} placeholder="10-digit mobile" />
          </div>
        </div>
        <div className="cs-form-row">
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="reg-city">City <span className="cs-optional">(optional)</span></label>
            <input id="reg-city" className="cs-input" value={form.city} onChange={change('city')} />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="reg-state">State <span className="cs-optional">(optional)</span></label>
            <select id="reg-state" className="cs-select" value={form.state} onChange={change('state')}>
              <option value="">Select state</option>
              {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
        </div>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="reg-pw">Password <span className="cs-optional">(10+ characters)</span></label>
          <input id="reg-pw" className="cs-input" type="password" value={form.password} onChange={change('password')} />
        </div>
        {error && <ErrorMessage message={error} />}
        <button type="submit" className="cs-btn cs-btn-primary cs-btn-full" disabled={busy}>
          {busy ? 'Creating Account…' : 'Create Account'}
        </button>
      </form>
      <p className="cs-auth-switch">Already have an account? <Link to="/login">Sign In</Link></p>
    </AuthShell>
  )
}

export function ForgotPasswordPage() {
  usePageTitle('Forgot Password')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Enter a valid email address.')
    setBusy(true)
    try {
      const { data } = await api.post('/auth/forgot-password', { email: email.trim().toLowerCase() })
      setSuccess(data.message)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell eyebrow="Account Recovery" title="Reset your password" subtitle="Enter your registered email to receive a password reset link.">
      <form className="cs-form-stack" onSubmit={submit} noValidate>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="fp-email">Registered Email</label>
          <input id="fp-email" className="cs-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        {error && <ErrorMessage message={error} />}
        {success && <SuccessMessage>{success}</SuccessMessage>}
        <button type="submit" className="cs-btn cs-btn-primary cs-btn-full" disabled={busy}>
          {busy ? 'Sending…' : 'Request Password Reset'}
        </button>
      </form>
      <p className="cs-auth-switch"><Link to="/login">Return to Sign In</Link></p>
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  usePageTitle('Set New Password')
  const [params] = useSearchParams()
  const [token, setToken] = useState(params.get('token') || '')
  const [newPassword, setNewPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (newPassword.length < 10) return setError('Use a password with at least 10 characters.')
    setBusy(true)
    try {
      const { data } = await api.post('/auth/reset-password', { token: token.trim(), newPassword })
      setSuccess(data.message)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell eyebrow="Security" title="Create a new password" subtitle="Set a strong password of at least 10 characters.">
      <form className="cs-form-stack" onSubmit={submit} noValidate>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="rp-token">Reset Token</label>
          <input id="rp-token" className="cs-input cs-mono" value={token} onChange={(e) => setToken(e.target.value)} />
        </div>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="rp-pw">New Password</label>
          <input id="rp-pw" className="cs-input" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
        </div>
        {error && <ErrorMessage message={error} />}
        {success && <SuccessMessage>{success}</SuccessMessage>}
        <button type="submit" className="cs-btn cs-btn-primary cs-btn-full" disabled={busy}>
          <KeyRound size={15} /> Update Password
        </button>
      </form>
      <p className="cs-auth-switch"><Link to="/login">Sign In Now</Link></p>
    </AuthShell>
  )
}

export function AgentRegisterPage() {
  usePageTitle('Agent & Business Partner Registration')
  const navigate = useNavigate()
  const { registerAgent } = useAuth()
  const [form, setForm] = useState({
    name: '', email: '', phone: '', password: '',
    businessName: '', businessType: 'rto_consultant',
    gstNumber: '', city: '', state: '', address: '',
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const change = (k) => (e) => setForm((c) => ({ ...c, [k]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (form.name.trim().length < 2 || form.businessName.trim().length < 2) return setError('Enter contact name and business name.')
    if (form.password.length < 10) return setError('Password must be at least 10 characters.')
    setBusy(true)
    try {
      await registerAgent(form)
      navigate('/agent', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Business Partner Network"
      title="Register as CHALAN SEVA.org Partner"
      subtitle="Onboard your RTO consultancy, dealership, or fleet agency. Admin approval activates live partner operations."
    >
      <form className="cs-form-stack" onSubmit={submit} noValidate>
        <div className="cs-form-row">
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="ag-name">Contact Name</label>
            <input id="ag-name" className="cs-input" value={form.name} onChange={change('name')} />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="ag-biz">Business / Agency Name</label>
            <input id="ag-biz" className="cs-input" value={form.businessName} onChange={change('businessName')} />
          </div>
        </div>
        <div className="cs-form-row">
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="ag-type">Business Type</label>
            <select id="ag-type" className="cs-select" value={form.businessType} onChange={change('businessType')}>
              <option value="rto_consultant">RTO Consultant</option>
              <option value="fleet_agency">Fleet / Logistics Agency</option>
              <option value="dealership">Vehicle Dealership</option>
              <option value="legal_partner">Legal Partner</option>
              <option value="individual">Individual Agent</option>
            </select>
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="ag-gst">GSTIN <span className="cs-optional">(optional)</span></label>
            <input id="ag-gst" className="cs-input cs-mono" value={form.gstNumber} onChange={change('gstNumber')} />
          </div>
        </div>
        <div className="cs-form-row">
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="ag-email">Business Email</label>
            <input id="ag-email" className="cs-input" type="email" value={form.email} onChange={change('email')} />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="ag-phone">Mobile Number</label>
            <input id="ag-phone" className="cs-input" value={form.phone} onChange={change('phone')} />
          </div>
        </div>
        <div className="cs-form-row">
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="ag-city">City</label>
            <input id="ag-city" className="cs-input" value={form.city} onChange={change('city')} />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="ag-state">State</label>
            <select id="ag-state" className="cs-select" value={form.state} onChange={change('state')}>
              <option value="">Select state</option>
              {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
            </select>
          </div>
        </div>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="ag-pw">Password <span className="cs-optional">(10+ characters)</span></label>
          <input id="ag-pw" className="cs-input" type="password" value={form.password} onChange={change('password')} />
        </div>
        {error && <ErrorMessage message={error} />}
        <button type="submit" className="cs-btn cs-btn-primary cs-btn-full" disabled={busy}>
          <Briefcase size={16} /> {busy ? 'Submitting Application…' : 'Submit Partner Application'}
        </button>
      </form>
      <p className="cs-auth-switch">Already an approved partner? <Link to="/agent/login">Partner Sign In</Link></p>
    </AuthShell>
  )
}

export function AgentLoginPage() {
  usePageTitle('Agent Partner Sign In')
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user?.role === 'agent') navigate('/agent', { replace: true })
  }, [user, navigate])

  async function submit(e) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const signedIn = await login({ email: email.trim().toLowerCase(), password })
      if (signedIn.role !== 'agent') {
        await logout()
        return setError('This account is not registered as a Business Partner / Agent.')
      }
      navigate('/agent', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell eyebrow="Partner Portal" title="Business Partner Sign In" subtitle="Manage isolated customer rosters, service orders, and commissions.">
      <form className="cs-form-stack" onSubmit={submit} noValidate>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="agl-email">Business Email</label>
          <input id="agl-email" className="cs-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="agl-pw">Password</label>
          <input id="agl-pw" className="cs-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <ErrorMessage message={error} />}
        <button type="submit" className="cs-btn cs-btn-primary cs-btn-full" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign In to Partner Desk'}
        </button>
      </form>
      <p className="cs-auth-switch">Want to onboard your business? <Link to="/agent/register">Apply as Partner</Link></p>
    </AuthShell>
  )
}

export function AdminLoginPage() {
  usePageTitle('Enterprise Admin Sign In')
  const { user, login, logout } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (user && ['admin', 'super_admin'].includes(user.role)) navigate('/admin/dashboard', { replace: true })
  }, [user, navigate])

  async function submit(e) {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) return setError('Enter administrator email and password.')
    setBusy(true)
    try {
      const signedIn = await login({ email: email.trim().toLowerCase(), password })
      if (!['admin', 'super_admin'].includes(signedIn.role)) {
        await logout()
        return setError('This account does not have Enterprise Admin permissions.')
      }
      navigate('/admin/dashboard', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthShell eyebrow="Restricted Operations" title="Enterprise Admin Portal" subtitle="Sign in to monitor searches, providers, payments, refunds, agents, and audit logs.">
      <form className="cs-form-stack" onSubmit={submit} noValidate>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="adm-email">Administrator Email</label>
          <input id="adm-email" className="cs-input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="adm-pw">Password</label>
          <input id="adm-pw" className="cs-input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {error && <ErrorMessage message={error} />}
        <button type="submit" className="cs-btn cs-btn-navy cs-btn-full" disabled={busy}>
          {busy ? 'Authenticating…' : 'Sign In to Admin Dashboard'}
        </button>
      </form>
      <p className="cs-auth-switch"><Link to="/login">Customer Sign In</Link></p>
    </AuthShell>
  )
}

