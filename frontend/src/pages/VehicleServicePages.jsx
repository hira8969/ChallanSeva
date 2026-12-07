import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Building2, CreditCard, ExternalLink, Info, LoaderCircle, Search, ShieldCheck } from 'lucide-react'
import heroBikeImg from '../assets/hero-bike.jpg'
import heroInsuranceImg from '../assets/hero-insurance.jpg'
import heroSuvImg from '../assets/hero-suv.jpg'
import tilePayImg from '../assets/tile-pay.jpg'
import { PageHero, EmptyState, ErrorMessage } from '../components/Feedback'
import ServiceLookupCard from '../components/ServiceLookupCard'
import { usePublicConfig } from '../context/ConfigContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { vehicleService } from '../services/vehicleService'
import { INDIAN_STATES } from '../utils/constants'
import { formatDate, normalizeRegNo } from '../utils/formatters'
import { getErrorMessage } from '../services/api'
import './VehicleServicePages.css'

export function VehicleInfoPage() {
  usePageTitle('Vehicle Information')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="Vehicle Information Module"
        title="Vehicle Registration & Validity Details"
        subtitle="Enter a vehicle registration number with user consent to retrieve permitted VAHAN registration, fuel, and compliance validity dates."
        breadcrumbs={['Vehicle Information']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Vehicle Information Lookup"
          subtitle="Displays only fields legally permitted by the connected authorized provider. Sensitive personal owner data is never exposed."
          providerEnabled={cfg.vehicleLookupEnabled}
          onLookup={vehicleService.lookupVehicleInfo}
          resultRootKey="vehicle"
          resultFields={[
            ['Registration Number', 'registrationNumber'],
            ['Vehicle Class', 'vehicleClass'],
            ['Manufacturer', 'manufacturer'],
            ['Model', 'model'],
            ['Fuel Type', 'fuelType'],
            ['Registration Date', 'registrationDate', formatDate],
            ['Registration Authority', 'registrationAuthority'],
            ['Registration Validity', 'registrationValidity', formatDate],
            ['Insurance Validity', 'insuranceValidity', formatDate],
            ['PUC Validity', 'pucValidity', formatDate],
            ['Fitness Validity', 'fitnessValidity', formatDate],
            ['Vehicle Status', 'vehicleStatus'],
          ]}
          complianceNote="Consent-gated request. CHALAN SEVA.org never stores or displays unmasked personal owner Aadhaar/PAN/address fields."
        />
      </section>
    </>
  )
}

export function RcInfoPage() {
  usePageTitle('RC Information')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="RC Verification"
        title="Registration Certificate (RC) Information"
        subtitle="Verify RC active status, emission norms, hypothecation flag, and registration authority from authorized RC data providers."
        breadcrumbs={[{ label: 'Vehicle Information', to: '/vehicle-information' }, 'RC Information']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Verify Vehicle RC Details"
          subtitle="Provide registration number and optional provider OTP if required by your configured data partner."
          providerEnabled={cfg.vehicleLookupEnabled}
          extraFields={[{ name: 'otp', label: 'Provider OTP', placeholder: 'If requested by provider', optional: true, maxLength: 10 }]}
          onLookup={vehicleService.lookupRcDetails}
          resultRootKey="rc"
          resultFields={[
            ['Registration Number', 'registrationNumber'],
            ['RC Status', 'rcStatus'],
            ['Vehicle Class', 'vehicleClass'],
            ['Maker & Model', 'model'],
            ['Body Type', 'bodyType'],
            ['Emission Norms', 'normsType'],
            ['Hypothecation', 'financerStatus'],
            ['Blacklist Status', 'blacklistStatus'],
            ['RTO Authority', 'registrationAuthority'],
            ['RC Valid Upto', 'registrationValidity', formatDate],
          ]}
          complianceNote="Personal owner details are masked automatically in compliance with Indian transport data regulations."
        />
      </section>
    </>
  )
}

export function VehicleTaxPage() {
  usePageTitle('Vehicle Tax Verification')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="API Setu Integration"
        title="Vehicle Tax Receipt Verification"
        subtitle="Dedicated road tax receipt verification powered strictly by the API Setu Vehicle Tax Receipt integration."
        breadcrumbs={['Vehicle Tax Verification']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Verify Vehicle Tax Receipt"
          subtitle="Use this dedicated module solely for verifying vehicle road tax receipts via API Setu."
          providerEnabled={cfg.apiSetuTaxEnabled}
          extraFields={[
            { name: 'receiptNumber', label: 'Tax Receipt Number', placeholder: 'Optional receipt reference', optional: true },
            { name: 'state', label: 'State', type: 'state', optional: true },
          ]}
          onLookup={vehicleService.verifyTaxReceipt}
          resultRootKey="taxReceipt"
          resultFields={[
            ['Purpose Scope', 'purpose'],
            ['Registration Number', 'registrationNumber'],
            ['Receipt Number', 'receiptNumber'],
            ['Tax Mode', 'taxMode'],
            ['Tax Amount', 'taxPaidAmount'],
            ['Payment Date', 'taxPaidDate', formatDate],
            ['Valid From', 'taxValidFrom', formatDate],
            ['Valid Upto', 'taxValidUpto', formatDate],
            ['RTO Name', 'rtoName'],
            ['Receipt Status', 'receiptStatus'],
          ]}
          complianceNote="Important: The API Setu Vehicle Tax Receipt endpoint is strictly restricted to tax receipt verification and is never used for challan lookup or payment."
        />
      </section>
    </>
  )
}

export function InsuranceInfoPage() {
  usePageTitle('Insurance Information')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="Motor & Two-Wheeler Insurance Check"
        title="Car & Bike Insurance Validity Check"
        subtitle="Verify third-party, own-damage, or comprehensive motor insurance coverage dates for four-wheelers and two-wheelers."
        breadcrumbs={['Insurance Information']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Check Motor Insurance Status"
          subtitle="Avoid Section 196 Motor Vehicles Act penalties by verifying car and bike policy expiry."
          providerEnabled={cfg.insuranceLookupEnabled}
          onLookup={vehicleService.lookupInsurance}
          resultRootKey="insurance"
          resultFields={[
            ['Registration Number', 'registrationNumber'],
            ['Insurer Name', 'insurerName'],
            ['Policy Number (Masked)', 'policyNumberMasked'],
            ['Policy Type', 'policyType'],
            ['Valid Upto', 'insuranceValidUpto', formatDate],
            ['Status', 'status'],
          ]}
        />
      </section>

      <section className="cs-section cs-section-tinted">
        <div className="cs-container">
          <div className="cs-section-head">
            <p className="cs-ins-kicker">Motor &amp; Bike Protection Guide</p>
            <h2>Coverage types &amp; why timely verification matters</h2>
            <p>Understand mandatory third-party cover, own-damage protection, and penalty safeguards for cars and two-wheelers.</p>
          </div>

          <div className="cs-ins-visual-grid">
            <article className="cs-ins-visual-card">
              <div className="cs-ins-img-bay cs-ins-bay-blue">
                <img src={heroBikeImg} alt="Motorcycle comprehensive check" loading="lazy" />
              </div>
              <div>
                <h3>Two-Wheeler Comprehensive</h3>
                <p>Protects both third-party legal liabilities and accidental/theft damage to your bike or scooter.</p>
              </div>
            </article>

            <article className="cs-ins-visual-card">
              <div className="cs-ins-img-bay cs-ins-bay-green">
                <img src={heroInsuranceImg} alt="Car and bike liability cover" loading="lazy" />
              </div>
              <div>
                <h3>Mandatory Third-Party Cover</h3>
                <p>Required under the Motor Vehicles Act to stay protected against third-party injury or property liability.</p>
              </div>
            </article>

            <article className="cs-ins-visual-card">
              <div className="cs-ins-img-bay cs-ins-bay-slate">
                <img src={heroSuvImg} alt="Car zero depreciation cover" loading="lazy" />
              </div>
              <div>
                <h3>Car &amp; SUV Zero-Dep Check</h3>
                <p>Track comprehensive renewal windows to keep your No Claim Bonus (NCB) and repair protection intact.</p>
              </div>
            </article>

            <article className="cs-ins-visual-card">
              <div className="cs-ins-img-bay cs-ins-bay-red">
                <img src={tilePayImg} alt="Avoid uninsured traffic challans" loading="lazy" />
              </div>
              <div>
                <h3>Avoid Heavy Traffic Fines</h3>
                <p>Driving without valid motor insurance attracts heavy traffic penalties under Section 196 upon camera or RTO checks.</p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </>
  )
}

export function PucInfoPage() {
  usePageTitle('PUC Information')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="Emission Compliance"
        title="PUC Certificate Verification"
        subtitle="Check Pollution Under Control (PUCC) certificate validity, testing center, and emission norms."
        breadcrumbs={['PUC Information']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Verify PUC Status"
          subtitle="Stay compliant with state emission standards and prevent challans for expired PUCC."
          providerEnabled={cfg.pucLookupEnabled}
          onLookup={vehicleService.lookupPuc}
          resultRootKey="puc"
          resultFields={[
            ['Registration Number', 'registrationNumber'],
            ['PUC Certificate No.', 'pucNumber'],
            ['Valid Upto', 'pucValidUpto', formatDate],
            ['Testing Center', 'testingCenter'],
            ['Emission Norms', 'emissionNorms'],
            ['Status', 'status'],
          ]}
        />
      </section>
    </>
  )
}

export function FitnessCertificatePage() {
  usePageTitle('Fitness Certificate')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="RTO Fitness Verification"
        title="Vehicle Fitness Certificate Status"
        subtitle="Verify fitness certificate validity dates for commercial transport and 15+ year private vehicles."
        breadcrumbs={['Fitness Certificate']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Check Fitness Validity"
          subtitle="Query authorized RTO fitness validity records before renewal or vehicle inspection."
          providerEnabled={cfg.fitnessLookupEnabled}
          onLookup={vehicleService.lookupFitness}
          resultRootKey="fitness"
          resultFields={[
            ['Registration Number', 'registrationNumber'],
            ['Fitness Status', 'fitnessStatus'],
            ['Fitness Valid Upto', 'fitnessValidUpto', formatDate],
            ['RTO Authority', 'rtoAuthority'],
            ['Vehicle Class', 'vehicleClass'],
          ]}
        />
      </section>
    </>
  )
}

export function DrivingLicencePage() {
  usePageTitle('Driving Licence Services')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="Sarathi / Licence Services"
        title="Driving Licence Verification & Assistance"
        subtitle="Verify driving licence validity, authorized vehicle classes, and issuing RTO authority."
        breadcrumbs={['Driving Licence Services']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Verify Driving Licence"
          subtitle="Enter your Driving Licence number and date of birth to verify licence status."
          identifierLabel="Driving Licence Number"
          identifierPlaceholder="e.g. DL0120180012345"
          identifierKey="licenceNumber"
          providerEnabled={cfg.dlLookupEnabled}
          extraFields={[{ name: 'dateOfBirth', label: 'Date of Birth', type: 'date', optional: true }]}
          onLookup={vehicleService.lookupDrivingLicence}
          resultRootKey="licence"
          resultFields={[
            ['Licence Number', 'licenceNumber'],
            ['DL Status', 'dlStatus'],
            ['Issuing RTO', 'issuingRto'],
            ['Issue Date', 'issueDate', formatDate],
            ['Valid Upto', 'validUpto', formatDate],
            ['Vehicle Classes', 'vehicleClasses', (val) => (Array.isArray(val) && val.length ? val.join(', ') : 'Not provided')],
          ]}
          complianceNote="Personal holder details remain protected and masked unless explicitly authorized."
        />
      </section>
    </>
  )
}

export function VehicleHistoryPage() {
  usePageTitle('Vehicle History')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="Pre-Owned Vehicle Check"
        title="Vehicle History & Compliance Report"
        subtitle="Review ownership transfers, hypothecation status, blacklist alerts, and authorized service records before buying or selling."
        breadcrumbs={['Vehicle History']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Fetch Vehicle History"
          subtitle="Powered strictly by authorized vehicle history and RC verification integrations."
          providerEnabled={cfg.vehicleLookupEnabled}
          onLookup={vehicleService.lookupVehicleHistory}
          resultRootKey="history"
          resultFields={[
            ['Registration Number', 'registrationNumber'],
            ['Ownership Transfers', 'ownershipTransferCount', (v) => (v !== null && v !== undefined ? String(v) : 'Not provided')],
            ['Hypothecation Status', 'hypothecationStatus'],
            ['Blacklist Events', 'blacklistEvents', (v) => (Array.isArray(v) && v.length ? v.join(', ') : 'None reported')],
            ['Service Records Count', 'serviceRecords', (v) => (Array.isArray(v) ? `${v.length} records` : '0 records')],
          ]}
        />
      </section>
    </>
  )
}

export function FastagServicesPage() {
  usePageTitle('FASTag Services')
  const cfg = usePublicConfig()

  return (
    <>
      <PageHero
        eyebrow="NETC FASTag"
        title="FASTag Status & Resolution Services"
        subtitle="Check FASTag active or blacklist status by vehicle registration or tag ID, and request FASTag support."
        breadcrumbs={['FASTag Services']}
      />
      <section className="cs-container cs-section">
        <ServiceLookupCard
          title="Check FASTag Status"
          subtitle="Verify issuer bank and tag status using your vehicle registration number."
          identifierLabel="Vehicle Number"
          identifierPlaceholder="e.g. MH12AB1234"
          identifierKey="vehicleNumber"
          providerEnabled={cfg.fastagLookupEnabled}
          extraFields={[{ name: 'tagId', label: 'Tag ID', placeholder: 'Optional FASTag ID', optional: true }]}
          onLookup={vehicleService.lookupFastag}
          resultRootKey="fastag"
          resultFields={[
            ['Vehicle Number', 'vehicleNumber'],
            ['Tag ID (Masked)', 'tagIdMasked'],
            ['Issuer Bank', 'issuerBank'],
            ['Tag Status', 'tagStatus'],
            ['Vehicle Class', 'vehicleClass'],
          ]}
        />
      </section>
    </>
  )
}

export function RtoInfoPage() {
  usePageTitle('RTO Information')
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState(() => (searchParams.get('query') || '').toUpperCase())
  const [state, setState] = useState(() => searchParams.get('state') || '')
  const [offices, setOffices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    vehicleService
      .searchRto({ query, state })
      .then((res) => { if (active) setOffices(res.offices || []) })
      .catch((err) => { if (active) setError(getErrorMessage(err)) })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [query, state])

  return (
    <>
      <PageHero
        eyebrow="Indian RTO Directory"
        title="RTO Office Codes & Jurisdiction Lookup"
        subtitle="Search Regional Transport Office codes (e.g. DL01, MH12, KA01, OD02), cities, and addresses across India."
        breadcrumbs={['RTO Information']}
      />
      <section className="cs-container cs-section">
        <div className="cs-panel cs-rto-filter-bar">
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="rto-query">Search RTO Code or City</label>
            <input
              id="rto-query"
              className="cs-input cs-mono"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g. MH12, Pune, DL01, Bengaluru"
            />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="rto-state">Filter by State</label>
            <select
              id="rto-state"
              className="cs-select"
              value={state}
              onChange={(e) => setState(e.target.value)}
            >
              <option value="">All States</option>
              {INDIAN_STATES.filter((s) => s !== 'Other').map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </div>
        </div>

        {error && <ErrorMessage message={error} />}
        {loading ? (
          <div className="cs-rto-loading"><LoaderCircle className="cs-spin" size={22} /> Loading RTO directory…</div>
        ) : offices.length === 0 ? (
          <EmptyState title="No matching RTO offices" body="Try searching with a 4-character RTO prefix like DL01, MH12, or KA01." />
        ) : (
          <div className="cs-rto-grid">
            {offices.map((office) => (
              <article className="cs-card cs-rto-card" key={office.code}>
                <div className="cs-rto-card-head">
                  <span className="cs-rto-code cs-mono">{office.code}</span>
                  <span className="cs-status-badge">{office.type}</span>
                </div>
                <h3>{office.city}</h3>
                <p className="cs-rto-state">{office.state}</p>
                <p className="cs-rto-addr"><Building2 size={14} /> {office.address}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

export function PayChallanPage() {
  usePageTitle('Pay Challan')
  const [challanNumber, setChallanNumber] = useState('')
  const [vehicleNumber, setVehicleNumber] = useState('')
  const [state, setState] = useState('')
  const [channel, setChannel] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function findOfficialChannel(e) {
    e.preventDefault()
    setError('')
    if (!challanNumber.trim()) return setError('Enter the challan number to look up official settlement paths.')
    setBusy(true)
    try {
      const data = await vehicleService.getChallanPaymentChannel({
        challanNumber: challanNumber.trim(),
        vehicleNumber: normalizeRegNo(vehicleNumber),
        state,
      })
      setChannel(data)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHero
        eyebrow="Challan Payment & Settlement"
        title="Pay Traffic Challan Safely"
        subtitle="Proceed to official Parivahan / Virtual Court settlement channels or request guided CHALAN SEVA.org resolution assistance."
        breadcrumbs={[{ label: 'Check Challan', to: '/check-challan' }, 'Pay Challan']}
      />
      <section className="cs-container cs-section cs-pay-grid">
        <form className="cs-panel cs-form-stack" onSubmit={findOfficialChannel} noValidate>
          <h2>1. Official Challan Settlement Route</h2>
          <p className="cs-muted-text">Enter your challan reference to access verified official Parivahan &amp; Virtual Court portals.</p>

          <div className="cs-field">
            <label className="cs-field-label" htmlFor="pay-challan-no">Challan Number</label>
            <input
              id="pay-challan-no"
              className="cs-input cs-mono"
              value={challanNumber}
              onChange={(e) => setChallanNumber(e.target.value)}
              placeholder="e.g. DL1234567890"
            />
          </div>

          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="pay-veh-no">Vehicle Number <span className="cs-optional">(optional)</span></label>
              <input
                id="pay-veh-no"
                className="cs-input cs-mono"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                placeholder="MH12AB1234"
              />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="pay-state">State</label>
              <select id="pay-state" className="cs-select" value={state} onChange={(e) => setState(e.target.value)}>
                <option value="">Select state</option>
                {INDIAN_STATES.map((st) => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>
          </div>

          {error && <ErrorMessage message={error} />}

          <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>
            {busy ? <LoaderCircle className="cs-spin" size={17} /> : <Search size={17} />}
            <span>Get Official Payment Channel</span>
          </button>

          {channel && (
            <div className="cs-channel-box">
              <div className="cs-notice cs-notice-info">
                <Info size={16} />
                <span>{channel.notice}</span>
              </div>
              <div className="cs-channel-links">
                <a href={channel.officialPortalUrl} target="_blank" rel="noreferrer" className="cs-btn cs-btn-navy">
                  <span>Parivahan eChallan Portal</span>
                  <ExternalLink size={15} />
                </a>
                <a href={channel.virtualCourtUrl} target="_blank" rel="noreferrer" className="cs-btn cs-btn-secondary">
                  <span>Official Virtual Court</span>
                  <ExternalLink size={15} />
                </a>
              </div>
            </div>
          )}
        </form>

        <div className="cs-panel cs-pay-assist-card">
          <span className="cs-eyebrow"><ShieldCheck size={14} /> Guided Service</span>
          <h2>2. Need Assisted Resolution or Contestation?</h2>
          <p>
            If your challan is stuck in Virtual Court, marked wrongly, or needs legal guidance/Lok Adalat scheduling, our customer dashboard lets you book transparent service assistance via verified Razorpay or Cashfree checkout.
          </p>
          <ul className="cs-pay-list">
            <li>Government challan fines and CHALAN SEVA.org assistance fees are billed strictly separately.</li>
            <li>Payments are verified server-side via gateway signatures and signed webhooks before receipts issue.</li>
            <li>Track every step in your Customer Dashboard.</li>
          </ul>
          <div className="cs-pay-actions">
            <Link to="/customer/payments" className="cs-btn cs-btn-primary">
              <CreditCard size={16} /> Open Service Checkout <ArrowRight size={15} />
            </Link>
            <Link to="/check-challan" className="cs-btn cs-btn-secondary">
              Check Challan First
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

