import { Link, useLocation } from 'react-router-dom'
import { AlertTriangle, ArrowRight, BookOpen, Building2, CheckCircle2, CreditCard, FileCheck2, Gavel, Landmark, Search, Scale, ShieldAlert, ShieldCheck } from 'lucide-react'
import ChallanForm from '../components/ChallanForm'
import heroChallanImg from '../assets/hero-challan.jpg'
import heroBikeImg from '../assets/hero-bike.jpg'
import heroInsuranceImg from '../assets/hero-insurance.jpg'
import heroSuvImg from '../assets/hero-suv.jpg'
import tileHistoryImg from '../assets/tile-history.jpg'
import tilePayImg from '../assets/tile-pay.jpg'
import { EmptyState, PageHero, StatusBadge } from '../components/Feedback'
import { usePageTitle } from '../hooks/usePageTitle'
import { formatDateTime } from '../utils/formatters'
import './ChallanPages.css'

const SERVICE_CATALOG = [
  { title: 'Challan Check', description: 'Look up traffic challan details linked to a vehicle, licence, or challan number.', to: '/check-challan', icon: Search, thumb: heroChallanImg },
  { title: 'Pay Challan & Guidance', description: 'Access official settlement portals or book guided challan resolution assistance.', to: '/pay-challan', icon: CreditCard, thumb: tilePayImg },
  { title: 'Legal Assistance', description: 'Professional guidance for understanding and responding to traffic challan matters.', to: '/legal-assistance', icon: Scale },
  { title: 'Vehicle RC Verification', description: 'Check RC status, validity, fuel type, and registration authority.', to: '/rc-information', icon: FileCheck2, thumb: heroSuvImg },
  { title: 'Insurance, PUC & Two-Wheeler Cover', description: 'Verify car & bike motor policy expiry, emission PUCC, and compliance.', to: '/insurance-information', icon: ShieldCheck, thumb: heroInsuranceImg },
  { title: 'Vehicle Tax Receipt (API Setu)', description: 'Verify road tax receipts through dedicated API Setu tax receipt verification.', to: '/vehicle-tax-verification', icon: ShieldCheck, thumb: tileHistoryImg },
  { title: 'Virtual Court & Lok Adalat Support', description: 'Understand procedures and prepare documentation for eligible court matters.', to: '/legal-assistance', icon: Gavel },
  { title: 'RTO & Driving Licence Services', description: 'Browse RTO codes and verify driving licence records for bikes & cars.', to: '/rto-information', icon: Landmark, thumb: heroBikeImg },
]

export function CheckChallanPage() {
  usePageTitle('Check Traffic Challan')
  return (
    <>
      <PageHero
        eyebrow="Traffic Challan Discovery"
        title="Check Traffic Challan Status Online"
        subtitle="Enter a vehicle registration number, challan number, or driving licence number to query authorized e-Challan providers."
        breadcrumbs={['Check Traffic Challan']}
      />
      <section className="cs-container cs-section cs-check-challan-grid">
        <div>
          <ChallanForm />
        </div>
        <aside className="cs-challan-aside">
          <div className="cs-panel cs-challan-guide-card">
            <div className="cs-guide-visual-box" aria-hidden="true">
              <img src={heroChallanImg} alt="Silver sedan beside red traffic signal" className="cs-guide-img" />
            </div>
            <h3>Supported Check Channels</h3>
            <ul className="cs-aside-list">
              <li>Vehicle Registration Number (Cars, SUVs, Bikes &amp; Commercial)</li>
              <li>Specific e-Challan Notice Number</li>
              <li>Driving Licence (DL) Reference</li>
            </ul>
            <div className="cs-status-pill-row">
              <StatusBadge value="pending" />
              <StatusBadge value="paid" />
              <StatusBadge value="processing" />
              <StatusBadge value="disputed" />
            </div>
          </div>
          <div className="cs-notice cs-notice-info">
            <ShieldCheck size={18} />
            <span>
              CHALAN SEVA.org queries only configured authorized providers. We never scrape government websites or return fake challan records.
            </span>
          </div>
        </aside>
      </section>
    </>
  )
}

export function ChallanDetailsPage() {
  usePageTitle('Challan Details')
  const location = useLocation()
  const data = location.state?.result

  if (!data) {
    return (
      <section className="cs-container cs-section cs-empty-wrapper">
        <EmptyState
          title="No challan lookup yet"
          body="Start by checking a vehicle or challan number. Live results appear here after an authorized query completes."
          action={<Link to="/check-challan" className="cs-btn cs-btn-primary">Check Traffic Challan</Link>}
        />
      </section>
    )
  }

  if (!data.records?.length) {
    return (
      <>
        <PageHero
          eyebrow="Challan Details"
          title="No pending or matching challans returned"
          subtitle="The configured authorized provider returned 0 matching records for this identifier."
          breadcrumbs={[{ label: 'Check Challan', to: '/check-challan' }, 'Results']}
        />
        <section className="cs-container cs-section cs-narrow-section">
          <div className="cs-panel cs-empty-result-panel">
            <p>
              For final verification, confirm directly on the official Parivahan e-Challan portal. Need help with an unlinked notice? Contact our support desk.
            </p>
            <div className="cs-action-row">
              <Link to="/check-challan" className="cs-btn cs-btn-primary">New Search</Link>
              <Link to="/contact" className="cs-btn cs-btn-secondary">Contact Support</Link>
            </div>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <PageHero
        eyebrow="Authorized Lookup Result"
        title="Challan Summary & Details"
        subtitle={`Query: ${data.query || location.state?.query || ''} · ${data.records.length} record${data.records.length === 1 ? '' : 's'} returned`}
        breadcrumbs={[{ label: 'Check Challan', to: '/check-challan' }, 'Challan Details']}
      />
      <section className="cs-container cs-section cs-challan-layout">
        <div className="cs-challan-list">
          {data.records.map((record) => (
            <article className="cs-panel cs-challan-card" key={record.challanNumber}>
              <div className="cs-challan-card-head">
                <div>
                  <span className="cs-challan-label">Challan Number</span>
                  <strong className="cs-mono">{record.challanNumber}</strong>
                </div>
                <StatusBadge value={record.status} />
              </div>

              <dl className="cs-detail-list">
                <div className="cs-detail-row"><dt>Vehicle Number</dt><dd className="cs-mono">{record.vehicleNumber}</dd></div>
                <div className="cs-detail-row"><dt>Challan Date &amp; Time</dt><dd>{formatDateTime(record.issuedAt)}</dd></div>
                <div className="cs-detail-row"><dt>Issuing Authority</dt><dd>{record.issuingAuthority || 'Not provided'}</dd></div>
                <div className="cs-detail-row"><dt>Location</dt><dd>{record.location || 'Not provided'}</dd></div>
                <div className="cs-detail-row"><dt>Violation</dt><dd>{record.violation || 'Not provided'}</dd></div>
                <div className="cs-detail-row"><dt>Applicable Section</dt><dd>{record.legalSection || 'Not provided'}</dd></div>
                <div className="cs-detail-row"><dt>Challan Amount</dt><dd className="cs-mono">₹{Number(record.amount).toLocaleString('en-IN')}</dd></div>
              </dl>

              <div className="cs-action-row">
                {record.officialPaymentUrl ? (
                  <a className="cs-btn cs-btn-primary" href={record.officialPaymentUrl} target="_blank" rel="noreferrer">
                    <span>Pay at Official Authority</span>
                    <ArrowRight size={15} />
                  </a>
                ) : (
                  <Link to="/pay-challan" className="cs-btn cs-btn-primary">
                    <span>Payment Options</span>
                    <ArrowRight size={15} />
                  </Link>
                )}
                {record.receiptUrl && (
                  <a className="cs-btn cs-btn-secondary" href={record.receiptUrl} target="_blank" rel="noreferrer">
                    Download Receipt
                  </a>
                )}
                <Link to="/legal-assistance" className="cs-btn cs-btn-secondary">
                  Dispute / Legal Help
                </Link>
              </div>
            </article>
          ))}
        </div>

        <aside className="cs-challan-aside">
          <div className="cs-panel">
            <h3>Important Settlement Notice</h3>
            <ul className="cs-aside-list">
              <li>Challan records come directly from the configured authorized provider.</li>
              <li>Official traffic penalties remain payable to the designated government authority.</li>
              <li>CHALAN SEVA.org service fees apply only if you request guided assistance or legal review.</li>
            </ul>
          </div>
          <div className="cs-panel cs-aside-navy">
            <h3>Wrong Challan or Court Summons?</h3>
            <p>Submit a trackable case in your account to request legal assistance or Lok Adalat guidance.</p>
            <Link to="/customer/cases/new" className="cs-btn cs-btn-white cs-btn-full">
              Open Assistance Request
            </Link>
          </div>
        </aside>
      </section>
    </>
  )
}

export function ServicesPage() {
  usePageTitle('All Vehicle & Challan Services')
  return (
    <>
      <PageHero
        eyebrow="Complete Platform Catalog"
        title="Vehicle, Challan & RTO Services"
        subtitle="Explore every verification module, official settlement guide, and legal compliance service available on CHALAN SEVA.org."
        breadcrumbs={['Services']}
      />
      <section className="cs-container cs-section">
        <div className="cs-services-catalog-grid">
          {SERVICE_CATALOG.map((item) => {
            const Icon = item.icon
            return (
              <Link to={item.to} className="cs-card cs-catalog-card" key={item.title}>
                {item.thumb ? (
                  <div className="cs-catalog-media-bay" aria-hidden="true">
                    <img src={item.thumb} alt="" className="cs-catalog-thumb" loading="lazy" />
                  </div>
                ) : (
                  <span className="cs-catalog-icon"><Icon size={20} /></span>
                )}
                <h3>{item.title}</h3>
                <p>{item.description}</p>
                <span className="cs-catalog-link">Open Service <ArrowRight size={14} /></span>
              </Link>
            )
          })}
        </div>
        <div className="cs-notice cs-notice-info cs-mt-lg">
          <CheckCircle2 size={18} />
          <span>Service availability depends on authorized provider configuration and jurisdiction coverage.</span>
        </div>
      </section>
    </>
  )
}

export function LegalAssistancePage() {
  usePageTitle('Legal Assistance')
  const items = [
    [ShieldAlert, 'Challan Contestation', 'Guidance on challenging erroneous camera challans or incorrect vehicle citations.'],
    [FileCheck2, 'Legal Notice Support', 'Assistance understanding traffic notices and preparing timely documentation.'],
    [BookOpen, 'Traffic Law Consultation', 'Clear explanation of Motor Vehicles Act provisions, penalties, and rights.'],
    [Gavel, 'Virtual Court Guidance', 'Step-by-step orientation on Virtual Court proceedings for eligible citations.'],
    [Landmark, 'Lok Adalat Assistance', 'Help organizing documents and preparing for scheduled Lok Adalat sessions.'],
    [Building2, 'Fleet Compliance Desk', 'Dedicated resolution workflows for logistics, taxi, and corporate fleets.'],
  ]

  return (
    <>
      <PageHero
        eyebrow="Legal & Contestation Desk"
        title="Legal Assistance for Traffic Challan Matters"
        subtitle="Submit an assistance request, upload supporting evidence securely, and track every stage from your customer dashboard."
        breadcrumbs={['Legal Assistance']}
      >
        <div className="cs-action-row cs-mt-md">
          <Link to="/customer/cases/new" className="cs-btn cs-btn-primary">
            Request Legal Assistance <ArrowRight size={16} />
          </Link>
          <Link to="/contact" className="cs-btn cs-btn-secondary">
            Ask Support Team
          </Link>
        </div>
      </PageHero>

      <section className="cs-container cs-section">
        <div className="cs-legal-grid">
          {items.map(([Icon, title, text]) => (
            <article className="cs-card cs-legal-card" key={title}>
              <span className="cs-catalog-icon"><Icon size={20} /></span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>

        <div className="cs-notice cs-notice-warning cs-mt-lg">
          <AlertTriangle size={18} />
          <span>
            Availability depends on jurisdiction, case eligibility, and applicable law. CHALAN SEVA.org does not guarantee challan cancellation, waiver, reduction, or settlement.
          </span>
        </div>
      </section>
    </>
  )
}

