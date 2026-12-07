import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { CheckCircle2, Info, LoaderCircle, Search, ShieldCheck } from 'lucide-react'
import { useVehicleSession } from '../context/VehicleSessionContext'
import { getErrorMessage } from '../services/api'
import { INDIAN_STATES } from '../utils/constants'
import { normalizeRegNo } from '../utils/formatters'
import { ErrorMessage, StatusBadge } from './Feedback'
import './ServiceLookupCard.css'

export default function ServiceLookupCard({
  title,
  subtitle,
  identifierLabel = 'Vehicle Registration Number',
  identifierPlaceholder = 'e.g. MH12AB1234',
  identifierKey = 'registrationNumber',
  providerEnabled = false,
  extraFields = [],
  onLookup,
  resultFields = [],
  resultRootKey,
  complianceNote,
}) {
  const location = useLocation()
  const { activeRegistrationNumber, customerPhone, phoneOtpVerified, setActiveVehicle, setPhoneSession } = useVehicleSession()
  const isVehicleIdentifier = identifierKey === 'registrationNumber' || identifierKey === 'vehicleNumber'
  const [identifier, setIdentifier] = useState(
    location.state?.prefill || (isVehicleIdentifier ? activeRegistrationNumber : ''),
  )
  const [phone, setPhone] = useState(customerPhone || '')
  const [extras, setExtras] = useState({})
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState(null)

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setResult(null)
    const cleaned = normalizeRegNo(identifier)
    const cleanedPhone = phone.replace(/[\s()-]/g, '').trim()
    if (!/^[A-Z0-9]{5,30}$/.test(cleaned)) {
      return setError(`Enter a valid ${identifierLabel.toLowerCase()}.`)
    }
    if (cleanedPhone && !/^\+?[0-9]{10,15}$/.test(cleanedPhone)) {
      return setError('Enter a valid 10-digit mobile number for OTP.')
    }
    if (!consent) {
      return setError('Confirm consent to query authorized records.')
    }
    if (isVehicleIdentifier) {
      setActiveVehicle(cleaned)
    }
    if (cleanedPhone) {
      setPhoneSession(cleanedPhone, phoneOtpVerified)
    }

    setBusy(true)
    try {
      const payload = {
        [identifierKey]: cleaned,
        phone: cleanedPhone || undefined,
        otpVerified: phoneOtpVerified,
        consent: true,
        ...extras,
      }
      const response = await onLookup(payload)
      setResult(resultRootKey ? response[resultRootKey] : response)
    } catch (err) {
      setError(getErrorMessage(err, 'Authorized verification service is currently unavailable.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="cs-lookup-grid">
      <form className="cs-panel cs-form-stack" onSubmit={handleSubmit} noValidate>
        <div className="cs-lookup-head">
          <span className="cs-lookup-badge">
            <ShieldCheck size={16} />
            <span>{providerEnabled ? 'Provider Active' : 'Pending Provider Config'}</span>
          </span>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        <div className="cs-field">
          <label className="cs-field-label" htmlFor={`lookup-${identifierKey}`}>
            {identifierLabel}
          </label>
          <input
            id={`lookup-${identifierKey}`}
            className="cs-input cs-mono"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value.toUpperCase())}
            placeholder={identifierPlaceholder}
            maxLength={30}
          />
        </div>

        <div className="cs-field">
          <label className="cs-field-label" htmlFor={`lookup-phone-${identifierKey}`}>
            Mobile Number for OTP
          </label>
          <input
            id={`lookup-phone-${identifierKey}`}
            className="cs-input cs-mono"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98XXXXXXXX"
            maxLength={16}
          />
        </div>

        {extraFields.length > 0 && (
          <div className="cs-form-row">
            {extraFields.map((field) => (
              <div className="cs-field" key={field.name}>
                <label className="cs-field-label" htmlFor={`extra-${field.name}`}>
                  {field.label} {field.optional && <span className="cs-optional">(optional)</span>}
                </label>
                {field.type === 'state' ? (
                  <select
                    id={`extra-${field.name}`}
                    className="cs-select"
                    value={extras[field.name] || ''}
                    onChange={(e) => setExtras((prev) => ({ ...prev, [field.name]: e.target.value }))}
                  >
                    <option value="">Select state</option>
                    {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
                  </select>
                ) : (
                  <input
                    id={`extra-${field.name}`}
                    className="cs-input"
                    type={field.type || 'text'}
                    placeholder={field.placeholder || ''}
                    value={extras[field.name] || ''}
                    onChange={(e) => setExtras((prev) => ({ ...prev, [field.name]: e.target.value }))}
                    maxLength={field.maxLength || 60}
                  />
                )}
              </div>
            ))}
          </div>
        )}

        <label className="cs-consent">
          <input
            type="checkbox"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <span>
            I authorize CHALAN SEVA.org to query only legally permitted records from the configured authorized API provider for this request.
          </span>
        </label>

        {error && <ErrorMessage message={error} />}

        <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>
          {busy ? <LoaderCircle className="cs-spin" size={17} /> : <Search size={17} />}
          <span>{busy ? 'Fetching Authorized Records…' : 'Verify & Fetch Details'}</span>
        </button>

        {complianceNote && (
          <div className="cs-notice cs-notice-info">
            <Info size={16} />
            <span>{complianceNote}</span>
          </div>
        )}
      </form>

      <div className="cs-panel cs-lookup-result-panel">
        <div className="cs-lookup-result-head">
          <h3>Verification Result</h3>
          {result && <StatusBadge value={result.vehicleStatus || result.rcStatus || result.receiptStatus || result.status || result.dlStatus || result.tagStatus || 'verified'} />}
        </div>

        {!result ? (
          <div className="cs-lookup-placeholder">
            <CheckCircle2 size={26} />
            <strong>Ready for Authorized Query</strong>
            <p>
              Submit a valid registration or document identifier with consent to view live normalized fields returned by the connected provider.
            </p>
            {resultFields.length > 0 && (
              <div className="cs-lookup-schema-list" aria-label="Fields covered by this report">
                {resultFields.slice(0, 8).map(([label]) => (
                  <span key={label} className="cs-lookup-schema-chip">{label}</span>
                ))}
              </div>
            )}
            <Link to="/contact" className="cs-btn cs-btn-secondary cs-btn-sm">
              Need Assisted Verification?
            </Link>
          </div>
        ) : (
          <dl className="cs-detail-list">
            {resultFields.map(([label, key, formatter]) => {
              const rawVal = result[key]
              const display = formatter ? formatter(rawVal) : (rawVal || 'Not provided')
              return (
                <div className="cs-detail-row" key={key}>
                  <dt>{label}</dt>
                  <dd className="cs-mono">{display}</dd>
                </div>
              )
            })}
          </dl>
        )}
      </div>
    </div>
  )
}

