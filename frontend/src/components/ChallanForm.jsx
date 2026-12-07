import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { CarFront, CreditCard, IdCard, LoaderCircle, LockKeyhole, Search, ShieldCheck, Zap } from 'lucide-react'
import { useVehicleSession } from '../context/VehicleSessionContext'
import api, { getErrorMessage } from '../services/api'
import { INDIAN_STATES } from '../utils/constants'
import { normalizeRegNo } from '../utils/formatters'
import { ErrorMessage } from './Feedback'
import './ChallanForm.css'

const MODES = [
  { key: 'vehicle', label: 'Vehicle No.', field: 'Vehicle Registration Number', placeholder: 'e.g. MH12AB1234', icon: CarFront },
  { key: 'challan', label: 'Challan No.', field: 'e-Challan Number', placeholder: 'Enter challan number', icon: CreditCard },
  { key: 'licence', label: 'Driving Licence', field: 'Driving Licence Number', placeholder: 'Enter DL number', icon: IdCard },
]

export default function ChallanForm({ compact = false }) {
  const navigate = useNavigate()
  const location = useLocation()
  const { activeRegistrationNumber, setActiveVehicle } = useVehicleSession()
  const [mode, setMode] = useState('vehicle')
  const [query, setQuery] = useState(location.state?.prefill || activeRegistrationNumber || '')
  const [state, setState] = useState('')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const current = MODES.find((item) => item.key === mode) || MODES[0]

  async function submit(event) {
    event.preventDefault()
    setError('')
    const normalizedQuery = normalizeRegNo(query)
    const normalizedPhone = mobile.replace(/[\s()-]/g, '')
    if (!/^[A-Za-z0-9-]{5,30}$/.test(query.trim())) {
      return setError('Enter a valid number using at least 5 letters or digits.')
    }
    if (!/^\+?[0-9]{10,15}$/.test(normalizedPhone)) {
      return setError('Enter a valid 10-digit mobile number.')
    }
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return setError('Enter a valid email address.')
    }
    if (mode === 'vehicle') {
      setActiveVehicle(normalizedQuery)
    }

    setBusy(true)
    try {
      const { data } = await api.post('/challans/search', {
        searchType: mode,
        query: normalizedQuery,
        state,
        mobile: normalizedPhone,
        email: email.trim() || undefined,
      })
      navigate('/challan-details', { state: { result: data, query: normalizedQuery, searchType: mode } })
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Authorized challan lookup could not be completed right now.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className={`cs-search-card${compact ? ' cs-search-card-compact' : ''}`}>
      {!compact && (
        <div className="cs-search-card-top">
          <span className="cs-search-icon-tile">
            <ShieldCheck size={20} />
          </span>
          <div>
            <strong>Authorized Traffic Challan Search</strong>
            <p>Query pending or paid traffic violations across supported Indian jurisdictions.</p>
          </div>
        </div>
      )}

      <div className="cs-search-tabs" role="tablist" aria-label="Search challans by">
        {MODES.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            className={`cs-search-tab${mode === key ? ' active' : ''}`}
            onClick={() => {
              setMode(key)
              setError('')
            }}
          >
            <Icon size={15} />
            <span>{label}</span>
          </button>
        ))}
      </div>

      <form onSubmit={submit} className="cs-form-stack" noValidate>
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="challan-query">
            {current.field}
          </label>
          <input
            id="challan-query"
            className="cs-input cs-mono"
            value={query}
            onChange={(event) => setQuery(event.target.value.toUpperCase())}
            autoComplete="off"
            placeholder={current.placeholder}
            maxLength={30}
          />
        </div>

        <div className="cs-form-row">
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="challan-state">
              State / Jurisdiction
            </label>
            <select
              id="challan-state"
              className="cs-select"
              value={state}
              onChange={(event) => setState(event.target.value)}
            >
              <option value="">All / Select State</option>
              {INDIAN_STATES.map((name) => (
                <option key={name} value={name}>{name}</option>
              ))}
            </select>
          </div>

          <div className="cs-field">
            <label className="cs-field-label" htmlFor="challan-mobile">
              Mobile Number
            </label>
            <input
              id="challan-mobile"
              className="cs-input"
              inputMode="tel"
              autoComplete="tel"
              value={mobile}
              onChange={(event) => setMobile(event.target.value)}
              placeholder="10-digit mobile number"
              maxLength={20}
            />
          </div>
        </div>

        <div className="cs-field">
          <label className="cs-field-label" htmlFor="challan-email">
            Email <span className="cs-optional">(optional)</span>
          </label>
          <input
            id="challan-email"
            className="cs-input"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            maxLength={254}
          />
        </div>

        {error && <ErrorMessage message={error} />}

        <button className="cs-btn cs-btn-primary cs-btn-full" type="submit" disabled={busy}>
          {busy ? <LoaderCircle className="cs-spin" size={18} /> : <Search size={18} />}
          <span>{busy ? 'Checking Authorized Source…' : 'Check Traffic Challan'}</span>
        </button>
      </form>

      {!compact && (
        <>
          <div className="cs-search-trust-row">
            <span><LockKeyhole size={14} /> Encrypted Request</span>
            <span><ShieldCheck size={14} /> Authorized Provider Only</span>
            <span><Zap size={14} /> Zero Fake Records</span>
          </div>
          <p className="cs-search-footnote">
            CHALAN SEVA.org never generates simulated challans. If the configured government or partner API is offline or pending approval, an unavailable notice is shown clearly.
          </p>
        </>
      )}
    </div>
  )
}
