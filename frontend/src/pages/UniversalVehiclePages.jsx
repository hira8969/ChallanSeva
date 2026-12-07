import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ArrowRight,
  Download,
  ExternalLink,
  FileText,
  History,
  LoaderCircle,
  Printer,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react'
import { EmptyState, ErrorMessage, PageHero } from '../components/Feedback'
import { useAuth } from '../context/AuthContext'
import { usePublicConfig } from '../context/ConfigContext'
import { useVehicleSession } from '../context/VehicleSessionContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { getErrorMessage } from '../services/api'
import {
  clearFirebaseRecaptcha,
  confirmFirebasePhoneOtp,
  isFirebasePhoneAuthConfigured,
  sendFirebasePhoneOtp,
} from '../services/firebasePhoneAuth'
import { vehicleService } from '../services/vehicleService'
import { formatDate, normalizeRegNo, rupees } from '../utils/formatters'
import { validateIndianPlate } from '../utils/indianPlate'
import './UniversalVehiclePages.css'

const MODULE_ROUTE_MAP = {
  vehicle_details: '/rc-information',
  pending_challans: '/check-challan',
  paid_challans: '/check-challan',
  insurance: '/insurance-information',
  puc: '/puc-information',
  fitness: '/fitness-certificate',
  tax: '/vehicle-tax-verification',
  owner_information: '/rc-information',
}

const SAMPLE_PLATES = ['OD02AB1234', 'MH12AB1234', 'DL01CA9988', '22BH1234AA']

function getStatusClass(status) {
  switch (status) {
    case 'Verified':
      return 'cs-uv-status-verified'
    case 'Expired':
    case 'Verification Failed':
      return 'cs-uv-status-expired'
    case 'Pending':
    case 'Approval Required':
      return 'cs-uv-status-pending'
    default:
      return 'cs-uv-status-neutral'
  }
}

function renderCardDataPreview(card) {
  if (!card?.data) return null
  if (card.moduleKey === 'vehicle_details') {
    return (
      <div className="cs-uv-kv-mini">
        <div><span>Manufacturer</span><strong>{card.data.manufacturer || '—'}</strong></div>
        <div><span>Model / Class</span><strong>{card.data.model || card.data.vehicleClass || '—'}</strong></div>
        <div><span>Fuel Type</span><strong>{card.data.fuelType || '—'}</strong></div>
        <div><span>RTO Authority</span><strong>{card.data.registrationAuthority || '—'}</strong></div>
        <div><span>Status</span><strong>{card.data.vehicleStatus || '—'}</strong></div>
      </div>
    )
  }
  if (card.moduleKey === 'pending_challans' || card.moduleKey === 'paid_challans') {
    return (
      <div className="cs-uv-kv-mini">
        <div><span>Records</span><strong>{card.data.count ?? 0}</strong></div>
        {card.data.totalAmount !== undefined && (
          <div><span>Total Fine</span><strong>{rupees(card.data.totalAmount)}</strong></div>
        )}
      </div>
    )
  }
  if (card.moduleKey === 'insurance') {
    return (
      <div className="cs-uv-kv-mini">
        <div><span>Insurer</span><strong>{card.data.insurerName || '—'}</strong></div>
        <div><span>Valid Upto</span><strong>{formatDate(card.data.insuranceValidUpto)}</strong></div>
      </div>
    )
  }
  if (card.moduleKey === 'puc') {
    return (
      <div className="cs-uv-kv-mini">
        <div><span>PUC Number</span><strong>{card.data.pucNumber || '—'}</strong></div>
        <div><span>Valid Upto</span><strong>{formatDate(card.data.pucValidUpto)}</strong></div>
      </div>
    )
  }
  if (card.moduleKey === 'fitness') {
    return (
      <div className="cs-uv-kv-mini">
        <div><span>Fitness Upto</span><strong>{formatDate(card.data.fitnessValidUpto)}</strong></div>
        <div><span>RTO</span><strong>{card.data.rtoAuthority || '—'}</strong></div>
      </div>
    )
  }
  if (card.moduleKey === 'tax') {
    return (
      <div className="cs-uv-kv-mini">
        <div><span>Tax Mode</span><strong>{card.data.taxMode || '—'}</strong></div>
        <div><span>Valid Upto</span><strong>{formatDate(card.data.taxValidUpto)}</strong></div>
      </div>
    )
  }
  if (card.moduleKey === 'owner_information') {
    return (
      <div className="cs-uv-kv-mini">
        <div><span>Financer</span><strong>{card.data.financerStatus || 'Not Provided'}</strong></div>
        <div><span>Blacklist</span><strong>{card.data.blacklistStatus || 'Not Reported'}</strong></div>
      </div>
    )
  }
  return null
}

export function UniversalVehicleDashboardPage() {
  usePageTitle('Universal Vehicle Dashboard')
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const { user } = useAuth()
  const cfg = usePublicConfig()
  const {
    activeRegistrationNumber,
    recentPlates,
    customerPhone,
    phoneOtpVerified,
    dashboardData,
    setActiveVehicle,
    setPhoneSession,
    setDashboardData,
  } = useVehicleSession()

  const initialReg = normalizeRegNo(
    searchParams.get('reg') || location.state?.prefill || activeRegistrationNumber || '',
  )

  const [plateInput, setPlateInput] = useState(initialReg)
  const [phoneInput, setPhoneInput] = useState(customerPhone || '')
  const [otpInput, setOtpInput] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [otpBusy, setOtpBusy] = useState(false)
  const [otpNote, setOtpNote] = useState('')
  const [stepPrompt, setStepPrompt] = useState(false)
  const firebaseConfirmationRef = useRef(null)
  const firebaseOtpEnabled = isFirebasePhoneAuthConfigured()
  const [consent, setConsent] = useState(true)
  const [loading, setLoading] = useState(false)
  const [retryingKey, setRetryingKey] = useState('')
  const [error, setError] = useState('')
  const [historyList, setHistoryList] = useState([])
  const [challanFilter, setChallanFilter] = useState('pending')

  const livePlateMeta = useMemo(
    () => (plateInput ? validateIndianPlate(plateInput) : null),
    [plateInput],
  )

  const runLookup = useCallback(async (targetReg) => {
    const check = validateIndianPlate(targetReg)
    if (!check.valid) {
      setError(check.message)
      return
    }
    const cleanPhone = phoneInput.replace(/[\s()-]/g, '').trim()
    if (cleanPhone && !/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      setError('Enter a valid 10-digit mobile number for OTP.')
      return
    }
    if (!consent) {
      setError('Confirm user consent before querying authorized vehicle services.')
      return
    }
    if (cleanPhone) {
      setPhoneSession(cleanPhone, phoneOtpVerified)
    }
    setError('')
    setLoading(true)
    try {
      const payload = await vehicleService.lookupUniversalVehicle({
        registrationNumber: check.normalized,
        phone: cleanPhone || undefined,
        otpVerified: phoneOtpVerified,
        consent: true,
      })
      setActiveVehicle(check.normalized, payload)
      setSearchParams({ reg: check.normalized }, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to run Universal Vehicle Lookup right now.'))
    } finally {
      setLoading(false)
    }
  }, [consent, phoneInput, phoneOtpVerified, setActiveVehicle, setPhoneSession, setSearchParams])

  async function handleSendOtp() {
    const check = validateIndianPlate(plateInput)
    if (!check.valid) return setError(check.message)
    const cleanPhone = phoneInput.replace(/[\s()-]/g, '').trim()
    if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      return setError('Enter a valid 10-digit mobile number for OTP.')
    }
    setError('')
    setOtpNote('')
    setOtpBusy(true)
    try {
      if (firebaseOtpEnabled) {
        firebaseConfirmationRef.current = await sendFirebasePhoneOtp(cleanPhone, 'cs-firebase-recaptcha')
        setPhoneSession(cleanPhone, false)
        setOtpSent(true)
        setOtpNote('OTP sent via Firebase SMS to your mobile number.')
      } else {
        await vehicleService.requestLookupOtp({
          registrationNumber: check.normalized,
          phone: cleanPhone,
        })
        setPhoneSession(cleanPhone, false)
        setOtpSent(true)
        setOtpNote('OTP sent to your mobile number.')
      }
    } catch (err) {
      clearFirebaseRecaptcha()
      setPhoneSession(cleanPhone, false)
      setOtpNote(getErrorMessage(err, 'SMS OTP gateway not configured yet — mobile number recorded with consent.'))
    } finally {
      setOtpBusy(false)
    }
  }

  async function handleVerifyOtp() {
    const check = validateIndianPlate(plateInput)
    if (!check.valid) return setError(check.message)
    const cleanPhone = phoneInput.replace(/[\s()-]/g, '').trim()
    if (!/^[0-9]{6}$/.test(otpInput.trim())) {
      return setError('Enter the 6-digit OTP code.')
    }
    setError('')
    setOtpBusy(true)
    try {
      if (firebaseOtpEnabled && firebaseConfirmationRef.current) {
        const { idToken } = await confirmFirebasePhoneOtp(firebaseConfirmationRef.current, otpInput.trim())
        await vehicleService.verifyFirebaseLookupOtp({
          registrationNumber: check.normalized,
          phone: cleanPhone,
          idToken,
        })
      } else {
        await vehicleService.verifyLookupOtp({
          registrationNumber: check.normalized,
          phone: cleanPhone,
          otp: otpInput.trim(),
        })
      }
      setPhoneSession(cleanPhone, true)
      setStepPrompt(false)
      setOtpNote('Mobile number OTP verified. Loading vehicle & owner details…')
      await runLookup(check.normalized)
    } catch (err) {
      setError(getErrorMessage(err, 'OTP verification failed.'))
    } finally {
      setOtpBusy(false)
    }
  }

  useEffect(() => {
    if (!initialReg || (dashboardData && dashboardData.registrationNumber === initialReg)) return undefined
    let active = true
    Promise.resolve().then(() => {
      if (active) runLookup(initialReg)
    })
    return () => {
      active = false
    }
  }, [initialReg, dashboardData, runLookup])

  useEffect(() => {
    if (!user) return
    vehicleService.getSearchHistory()
      .then((res) => setHistoryList((res?.searches || []).slice(0, 6)))
      .catch(() => {})
  }, [user, dashboardData])

  async function handleSubmit(event) {
    event.preventDefault()
    if (firebaseOtpEnabled && !phoneOtpVerified) {
      const check = validateIndianPlate(plateInput)
      if (!check.valid) return setError(check.message)
      if (!consent) return setError('Confirm user consent before querying authorized vehicle services.')
      setError('')
      setStepPrompt(true)
      setOtpNote('Step 2: Enter your mobile number and verify OTP to view vehicle & owner details.')
      return
    }
    setStepPrompt(false)
    await runLookup(plateInput)
  }

  async function handleRetryModule(moduleKey) {
    const reg = dashboardData?.registrationNumber || normalizeRegNo(plateInput)
    if (!reg) return
    setRetryingKey(moduleKey)
    setError('')
    try {
      if (moduleKey === 'vehicle_details' || moduleKey === 'owner_information') {
        await runLookup(reg)
        return
      }
      const actionMap = {
        pending_challans: vehicleService.checkVehicleChallans,
        paid_challans: vehicleService.checkVehicleChallans,
        insurance: vehicleService.checkVehicleInsurance,
        puc: vehicleService.checkVehiclePuc,
        fitness: vehicleService.checkVehicleFitness,
        tax: vehicleService.checkVehicleTax,
      }
      const fn = actionMap[moduleKey]
      if (!fn) return
      const response = await fn(reg, { consent: true })
      const updatedModule = response?.module
      if (updatedModule && dashboardData) {
        setDashboardData((prev) => {
          if (!prev) return prev
          const nextCards = (prev.cards || []).map((card) => {
            if (card.moduleKey === moduleKey) return { ...card, ...updatedModule, moduleKey }
            return card
          })
          return { ...prev, cards: nextCards }
        })
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Module retry failed.'))
    } finally {
      setRetryingKey('')
    }
  }

  const challanRecords = dashboardData?.modules?.challans?.data?.records || []
  const filteredChallans = challanRecords.filter((item) => {
    if (challanFilter === 'all') return true
    if (challanFilter === 'pending') return ['pending', 'under_process', 'processing', 'unknown'].includes(item.status)
    if (challanFilter === 'paid') return ['paid', 'disposed'].includes(item.status)
    return item.status === 'disputed'
  })

  return (
    <>
      <PageHero
        eyebrow="Universal Vehicle Intelligence"
        title="One Vehicle Number. Every Authorized Service."
        subtitle="Enter your vehicle registration number once to inspect RC validity, traffic challans, insurance, PUC, fitness, road tax, and compliance reports in one dashboard."
        breadcrumbs={['Universal Vehicle Dashboard']}
      />

      <section className="cs-container cs-section">
        <form className="cs-uv-search-shell" onSubmit={handleSubmit} noValidate>
          <div className="cs-uv-search-head">
            <h2>Universal Vehicle Search</h2>
            {livePlateMeta?.valid && (
              <span className="cs-uv-plate-badge">
                <ShieldCheck size={14} />
                <span>{livePlateMeta.stateName} · RTO {livePlateMeta.rtoCode}</span>
              </span>
            )}
          </div>

          <div className="cs-uv-plate-bar">
            <div className="cs-uv-ind" aria-hidden="true">
              <span className="cs-uv-ind-circle" />
              <span>IND</span>
            </div>
            <input
              id="uv-plate-input"
              name="registrationNumber"
              className="cs-uv-input cs-mono"
              value={plateInput}
              onChange={(e) => setPlateInput(e.target.value.toUpperCase())}
              placeholder="e.g. OD02AB1234"
              maxLength={18}
              aria-label="Vehicle Registration Number"
            />
            <button type="submit" className="cs-btn cs-btn-saffron" disabled={loading}>
              {loading ? <LoaderCircle className="cs-spin" size={16} /> : <Search size={16} />}
              <span>{loading ? 'Checking…' : 'Search Vehicle'}</span>
            </button>
          </div>

          <div className="cs-uv-otp-row">
            <input
              id="uv-phone-input"
              name="phone"
              type="tel"
              className="cs-uv-otp-input cs-mono"
              value={phoneInput}
              onChange={(e) => {
                setPhoneInput(e.target.value)
                if (phoneOtpVerified) setPhoneSession(e.target.value, false)
              }}
              placeholder="Mobile Number for OTP (e.g. 9876543210)"
              maxLength={16}
              aria-label="Mobile Number for OTP"
            />
            <button
              type="button"
              className="cs-btn cs-btn-emerald cs-btn-sm"
              onClick={handleSendOtp}
              disabled={otpBusy}
            >
              {otpBusy ? 'Sending…' : (firebaseOtpEnabled || cfg.otpEnabled ? 'Send OTP' : 'Verify / Save Mobile')}
            </button>
            <div id="cs-firebase-recaptcha" />

            {otpSent && (
              <>
                <input
                  id="uv-otp-code"
                  name="otp"
                  type="text"
                  className="cs-uv-otp-input cs-mono"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="6-digit OTP"
                  maxLength={6}
                  aria-label="Enter 6-digit OTP"
                />
                <button
                  type="button"
                  className="cs-btn cs-btn-saffron cs-btn-sm"
                  onClick={handleVerifyOtp}
                  disabled={otpBusy}
                >
                  Verify OTP
                </button>
              </>
            )}
          </div>

          {(otpNote || stepPrompt) && (
            <p className={phoneOtpVerified ? 'cs-uv-otp-ok' : 'cs-uv-otp-note'}>{otpNote}</p>
          )}

          <div className="cs-uv-meta-row">
            <label className="cs-uv-consent" htmlFor="uv-consent-checkbox">
              <input
                id="uv-consent-checkbox"
                name="consent"
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>I confirm consent to query authorized VAHAN, e-Challan & API Setu services.</span>
            </label>

            <div className="cs-uv-samples">
              <span>Sample plates:</span>
              {SAMPLE_PLATES.map((sample) => (
                <button
                  type="button"
                  key={sample}
                  className="cs-uv-chip cs-mono"
                  onClick={() => {
                    setPlateInput(sample)
                    runLookup(sample)
                  }}
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </form>

        {error && <ErrorMessage message={error} />}

        {(recentPlates.length > 0 || historyList.length > 0) && (
          <div className="cs-uv-history-strip">
            <History size={16} />
            <strong>{user ? 'Recent & Saved Searches:' : 'Session Vehicles:'}</strong>
            {Array.from(new Set([
              ...recentPlates,
              ...historyList.map((item) => item.query),
            ])).slice(0, 8).map((plate) => (
              <button
                type="button"
                key={plate}
                className="cs-pill cs-mono"
                onClick={() => {
                  setPlateInput(plate)
                  runLookup(plate)
                }}
              >
                {plate}
              </button>
            ))}
          </div>
        )}

        {loading && (
          <div className="cs-uv-cards-grid" aria-label="Loading vehicle modules">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div className="cs-uv-skeleton" key={idx} />
            ))}
          </div>
        )}

        {!loading && dashboardData && (
          <>
            <div className="cs-uv-summary-bar">
              <div className="cs-uv-summary-title">
                <span className="cs-uv-plate-tag cs-mono">{dashboardData.registrationNumber}</span>
                <div>
                  <strong>{dashboardData.plateInfo?.stateName || 'India'}</strong>
                  <div className="cs-helper">
                    RTO {dashboardData.plateInfo?.rtoCode || '—'} · Last checked {formatDate(dashboardData.summary?.generatedAt)}
                    {(dashboardData.customerPhone || customerPhone) && (
                      <> · Mobile: <span className="cs-mono">{dashboardData.customerPhone || customerPhone}</span> ({(dashboardData.otpVerified || phoneOtpVerified) ? 'OTP Verified' : 'Recorded'})</>
                    )}
                  </div>
                </div>
              </div>

              <div className="cs-uv-summary-actions">
                <Link
                  to={`/vehicle-report?reg=${encodeURIComponent(dashboardData.registrationNumber)}`}
                  className="cs-btn cs-btn-secondary cs-btn-sm"
                >
                  <FileText size={15} />
                  <span>View Report</span>
                </Link>
                <a
                  href={vehicleService.getVehicleReportPdfUrl(dashboardData.registrationNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cs-btn cs-btn-emerald cs-btn-sm"
                >
                  <Download size={15} />
                  <span>Download PDF Report</span>
                </a>
              </div>
            </div>

            <div className="cs-uv-quick-links">
              <span>Jump with {dashboardData.registrationNumber}:</span>
              <Link to="/rc-information" className="cs-uv-quick-link">RC Verification <ArrowRight size={13} /></Link>
              <Link to="/check-challan" className="cs-uv-quick-link">Challan Intelligence <ArrowRight size={13} /></Link>
              <Link to="/insurance-information" className="cs-uv-quick-link">Insurance <ArrowRight size={13} /></Link>
              <Link to="/puc-information" className="cs-uv-quick-link">PUC <ArrowRight size={13} /></Link>
              <Link to="/fitness-certificate" className="cs-uv-quick-link">Fitness <ArrowRight size={13} /></Link>
              <Link to="/vehicle-tax-verification" className="cs-uv-quick-link">Road Tax <ArrowRight size={13} /></Link>
              <Link to="/fastag-services" className="cs-uv-quick-link">FASTag <ArrowRight size={13} /></Link>
            </div>

            <div className="cs-uv-cards-grid">
              {(dashboardData.cards || []).map((card, idx) => (
                <motion.article
                  className="cs-uv-card"
                  key={card.moduleKey}
                  initial={{ opacity: 0, y: 16, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.34, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="cs-uv-card-top">
                    <div className="cs-uv-card-head">
                      <h3>{card.title}</h3>
                      <span className={`cs-uv-status-pill ${getStatusClass(card.status)}`}>{card.status}</span>
                    </div>
                    <p className="cs-uv-card-msg">{card.message}</p>
                    {renderCardDataPreview(card)}
                  </div>

                  <div className="cs-uv-card-foot">
                    <div className="cs-uv-card-meta">
                      <span>Source: <strong>{card.dataSource || 'Not Connected'}</strong></span>
                      <span>Checked: {formatDate(card.lastCheckedAt)}</span>
                    </div>
                    <div className="cs-uv-card-actions">
                      <Link
                        to={MODULE_ROUTE_MAP[card.moduleKey] || '/vehicle-information'}
                        state={{ prefill: dashboardData.registrationNumber }}
                        className="cs-btn cs-btn-ghost cs-btn-sm"
                      >
                        <span>View Details</span>
                        <ArrowRight size={13} />
                      </Link>
                      <button
                        type="button"
                        className="cs-btn cs-btn-secondary cs-btn-sm"
                        onClick={() => handleRetryModule(card.moduleKey)}
                        disabled={retryingKey === card.moduleKey}
                      >
                        {retryingKey === card.moduleKey ? <LoaderCircle className="cs-spin" size={13} /> : <RefreshCw size={13} />}
                        <span>Retry</span>
                      </button>
                    </div>
                  </div>
                </motion.article>
              ))}
            </div>

            <div className="cs-uv-challan-panel">
              <div className="cs-uv-challan-head">
                <div>
                  <h3>Challan Intelligence ({dashboardData.registrationNumber})</h3>
                  <p className="cs-helper">
                    Authorized e-Challan status, violation breakdown, and official settlement links.
                  </p>
                </div>
                <div className="cs-uv-tabs">
                  {['pending', 'paid', 'disputed', 'all'].map((tab) => (
                    <button
                      type="button"
                      key={tab}
                      className={`cs-uv-tab-btn${challanFilter === tab ? ' active' : ''}`}
                      onClick={() => setChallanFilter(tab)}
                    >
                      {tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              {filteredChallans.length === 0 ? (
                <div className="cs-notice">
                  <p>
                    {dashboardData.modules?.challans?.status === 'Not Connected'
                      ? 'No authorized e-Challan API is connected yet. Check and pay official challans directly on the Government of India Parivahan portal.'
                      : 'No challan records in this filter from the connected provider.'}
                  </p>
                  <a
                    href={dashboardData.officialEchallanPortal || 'https://echallan.parivahan.gov.in/'}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cs-btn cs-btn-secondary cs-btn-sm"
                  >
                    <span>Open Official Parivahan e-Challan</span>
                    <ExternalLink size={14} />
                  </a>
                </div>
              ) : (
                <div className="cs-table-wrap">
                  <table className="cs-table">
                    <thead>
                      <tr>
                        <th>Challan No.</th>
                        <th>Date</th>
                        <th>Violation</th>
                        <th>Authority</th>
                        <th>Fine</th>
                        <th>Status</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredChallans.map((row) => (
                        <tr key={row.challanNumber}>
                          <td className="cs-mono">{row.challanNumber}</td>
                          <td>{formatDate(row.issuedAt)}</td>
                          <td>{row.violation || 'Traffic Offence'}</td>
                          <td>{row.issuingAuthority || 'Traffic Police'}</td>
                          <td>{rupees(row.amount)}</td>
                          <td>{row.status}</td>
                          <td>
                            {row.officialPaymentUrl ? (
                              <a href={row.officialPaymentUrl} target="_blank" rel="noopener noreferrer" className="cs-btn cs-btn-primary cs-btn-sm">
                                Pay Official
                              </a>
                            ) : (
                              <Link to="/pay-challan" className="cs-btn cs-btn-ghost cs-btn-sm">Options</Link>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}

        {!loading && !dashboardData && (
          <EmptyState
            title="Enter a vehicle registration number above"
            description="Enter a registration number such as OD02AB1234 once to populate all 8 compliance modules and carry it across every CHALAN SEVA.org service."
          />
        )}
      </section>
    </>
  )
}

export function VehicleReportPage() {
  usePageTitle('Vehicle Compliance Report')
  const [searchParams] = useSearchParams()
  const { activeRegistrationNumber } = useVehicleSession()
  const reg = normalizeRegNo(searchParams.get('reg') || activeRegistrationNumber || '')

  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!reg) return undefined
    let active = true
    Promise.resolve().then(() => {
      if (!active) return
      setLoading(true)
      setError('')
      vehicleService.getVehicleReport(reg)
        .then((res) => { if (active) setReport(res?.report || null) })
        .catch((err) => { if (active) setError(getErrorMessage(err, 'Could not load vehicle report.')) })
        .finally(() => { if (active) setLoading(false) })
    })
    return () => {
      active = false
    }
  }, [reg])

  return (
    <>
      <PageHero
        eyebrow="Permitted Vehicle Report"
        title="Vehicle Compliance & Verification Report"
        subtitle="Downloadable compliance summary containing strictly permitted verification fields and provider status timestamps."
        breadcrumbs={[
          { label: 'Universal Dashboard', to: '/vehicle-lookup' },
          'Compliance Report',
        ]}
      />

      <section className="cs-container cs-section">
        {!reg && (
          <EmptyState
            title="No active vehicle selected"
            description="Search a vehicle registration number in the Universal Vehicle Dashboard first to generate its compliance report."
            action={<Link to="/vehicle-lookup" className="cs-btn cs-btn-primary">Open Universal Search</Link>}
          />
        )}

        {loading && (
          <div className="cs-state-card" role="status">
            <LoaderCircle className="cs-spin" size={22} />
            <span>Generating compliance report…</span>
          </div>
        )}

        {error && <ErrorMessage message={error} />}

        {report && (
          <div className="cs-uv-report-card">
            <div className="cs-uv-summary-bar">
              <div>
                <span className="cs-uv-plate-tag cs-mono">{report.registrationNumber}</span>
                <p className="cs-helper">
                  Report ID: {report.reportId} · Generated {formatDate(report.generatedAt)}
                </p>
              </div>
              <div className="cs-uv-summary-actions">
                <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => window.print()}>
                  <Printer size={15} />
                  <span>Print</span>
                </button>
                <a
                  href={vehicleService.getVehicleReportPdfUrl(report.registrationNumber)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cs-btn cs-btn-emerald cs-btn-sm"
                >
                  <Download size={15} />
                  <span>Download PDF Report</span>
                </a>
              </div>
            </div>

            <div className="cs-uv-report-grid">
              <div className="cs-panel">
                <h3>Permitted Registration Summary</h3>
                <dl className="cs-uv-report-list">
                  <div><dt>Registration Number</dt><dd className="cs-mono">{report.registrationNumber}</dd></div>
                  <div><dt>State / RTO</dt><dd>{report.plateInfo?.stateName} ({report.plateInfo?.rtoCode})</dd></div>
                  {report.permittedVehicleFields?.statusNote ? (
                    <div><dt>Provider Status</dt><dd>{report.permittedVehicleFields.statusNote}</dd></div>
                  ) : (
                    <>
                      <div><dt>Manufacturer / Model</dt><dd>{report.permittedVehicleFields.manufacturer} {report.permittedVehicleFields.model}</dd></div>
                      <div><dt>Vehicle Class / Fuel</dt><dd>{report.permittedVehicleFields.vehicleClass} · {report.permittedVehicleFields.fuelType}</dd></div>
                      <div><dt>Fitness Valid Upto</dt><dd>{formatDate(report.permittedVehicleFields.fitnessValidity)}</dd></div>
                      <div><dt>Insurance Valid Upto</dt><dd>{formatDate(report.permittedVehicleFields.insuranceValidity)}</dd></div>
                    </>
                  )}
                </dl>
              </div>

              <div className="cs-panel">
                <h3>Module Verification Statuses</h3>
                <dl className="cs-uv-report-list">
                  {(report.moduleStatuses || []).map((mod) => (
                    <div key={mod.moduleKey}>
                      <dt>{mod.title}</dt>
                      <dd>
                        <span className={`cs-uv-status-pill ${getStatusClass(mod.status)}`}>{mod.status}</span>
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>

            <div className="cs-notice">
              <p>{report.complianceNote}</p>
            </div>
          </div>
        )}
      </section>
    </>
  )
}
