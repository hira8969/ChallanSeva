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
  { title: 'Check Challan', description: 'Instantly check your traffic challan status from authorized sources.', to: '/check-challan', cta: 'Check Now', icon: Search, thumb: heroChallanImg },
  { title: 'Pay Challan', description: 'Access official settlement portals or guided payment options.', to: '/pay-challan', cta: 'Pay Now', icon: CreditCard, thumb: tilePayImg },
  { title: 'Legal Assistance', description: 'Get expert help for challan disputes, notices, and legal queries.', to: '/legal-assistance', cta: 'Get Help', icon: Scale },
  { title: 'Challan Contestation', description: 'Assistance in contesting erroneous or unfair camera citations.', to: '/legal-assistance', cta: 'Learn More', icon: ShieldAlert },
  { title: 'Virtual Court Assistance', description: 'Step-by-step guidance for Virtual Court proceedings and filings.', to: '/legal-assistance', cta: 'Learn More', icon: Gavel },
  { title: 'Lok Adalat Support', description: 'Document preparation and guidance for eligible Lok Adalat settlements.', to: '/legal-assistance', cta: 'Learn More', icon: Landmark },
  { title: 'Traffic Rules Guidance', description: 'Understand Indian Motor Vehicles Act rules, penalties, and rights.', to: '/faq', cta: 'Read Guide', icon: BookOpen },
  { title: 'Corporate & Fleet Services', description: 'Bulk challan tracking and compliance desk for businesses and fleets.', to: '/agent/register', cta: 'Partner Desk', icon: Building2, thumb: heroSuvImg },
  { title: 'State-wise Information', description: 'Check vehicle compliance, tax, and challan records across Indian states.', to: '/vehicle-lookup', cta: 'Check Vehicle', icon: FileCheck2, thumb: heroBikeImg },
]

export function CheckChallanPage() {
  usePageTitle('Check Your Challan')
  return (
    <>
      <PageHero
        eyebrow="Traffic Challan Discovery"
        title="Check Your Challan"
        subtitle="Get instant details of your traffic challan from configured authorized sources using your Vehicle Number, Driving Licence, or Challan Number."
        breadcrumbs={['Check Challan']}
      />
      <section className="cs-container cs-section cs-check-challan-grid">
        <div>
          <ChallanForm />
          <div className="cs-challan-trust-bar">
            <span><ShieldCheck size={15} /> 100% Secure</span>
            <span><Landmark size={15} /> Authorized Data</span>
            <span><CheckCircle2 size={15} /> Instant Results</span>
          </div>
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

      <section className="cs-container cs-section cs-challan-extra">
        <div className="cs-section-head-center">
          <h2>Why Choose CHALAN SEVA.org?</h2>
          <p>Consent-gated lookups, transparent status reporting, and Pan-India coverage.</p>
        </div>
        <div className="cs-why-mini-grid">
          <div className="cs-card cs-why-mini-card">
            <span className="cs-catalog-icon"><Landmark size={18} /></span>
            <h3>Real-Time Authorized Data</h3>
            <p>Queries route directly through configured official and authorized API adapters.</p>
          </div>
          <div className="cs-card cs-why-mini-card">
            <span className="cs-catalog-icon"><ShieldCheck size={18} /></span>
            <h3>Secure &amp; Private</h3>
            <p>Explicit consent checks and automatic masking keep personal fields protected.</p>
          </div>
          <div className="cs-card cs-why-mini-card">
            <span className="cs-catalog-icon"><Search size={18} /></span>
            <h3>Instant Results</h3>
            <p>View normalized violation sections, fine amounts, and payment status in seconds.</p>
          </div>
          <div className="cs-card cs-why-mini-card">
            <span className="cs-catalog-icon"><Building2 size={18} /></span>
            <h3>Multi-State Support</h3>
            <p>Check e-Challans and RTO jurisdictions across Indian states and UTs.</p>
          </div>
        </div>

        <div className="cs-panel cs-steps-panel">
          <h3>How It Works</h3>
          <div className="cs-steps-3col">
            <div className="cs-step-item">
              <span className="cs-step-num">1</span>
              <div>
                <strong>Enter Details</strong>
                <p>Enter your vehicle number, driving licence, or challan number.</p>
              </div>
            </div>
            <div className="cs-step-item">
              <span className="cs-step-num">2</span>
              <div>
                <strong>View Challan</strong>
                <p>Inspect complete challan details, violation section, and status.</p>
              </div>
            </div>
            <div className="cs-step-item">
              <span className="cs-step-num">3</span>
              <div>
                <strong>Pay or Take Action</strong>
                <p>Proceed to official settlement portals or request legal assistance.</p>
              </div>
            </div>
          </div>
        </div>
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
                <span className="cs-catalog-link">{item.cta || 'Open Service'} <ArrowRight size={14} /></span>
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
    [Gavel, 'Court Representation', 'Guidance and preparation for traffic court matters in eligible jurisdictions.'],
    [BookOpen, 'Expert Consultation', 'Clear explanation of Motor Vehicles Act provisions, penalties, and rights.'],
  ]
  const supportStrip = [
    [Gavel, 'Virtual Court Guidance', 'Step-by-step orientation for online proceedings'],
    [Landmark, 'Lok Adalat Support', 'Document readiness for Lok Adalat sessions'],
    [CheckCircle2, 'Case Status Tracking', 'Real-time updates inside your dashboard'],
    [FileCheck2, 'Document Assistance', 'Secure PDF & photo evidence uploads'],
  ]

  return (
    <>
      <PageHero
        eyebrow="Legal & Contestation Desk"
        title="Legal Assistance for Traffic Challans"
        subtitle="Get expert guidance to contest unfair challans, prepare court documents, and track every case from your dashboard."
        breadcrumbs={['Legal Assistance']}
      />

      <section className="cs-container cs-section">
        <div className="cs-legal-split">
          <div className="cs-legal-grid">
            {items.map(([Icon, title, text]) => (
              <article className="cs-card cs-legal-card" key={title}>
                <span className="cs-catalog-icon"><Icon size={20} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>

          <aside className="cs-panel cs-legal-cta-panel">
            <h3>Need Legal Help?</h3>
            <p>Submit a trackable case with your challan details and get structured guidance.</p>
            <ul className="cs-aside-list">
              <li>Experienced Legal Support Desk</li>
              <li>Pan-India Jurisdiction Guidance</li>
              <li>Online &amp; Virtual Court Orientation</li>
              <li>Transparent Process &amp; Fee Split</li>
            </ul>
            <div className="cs-action-row">
              <Link to="/customer/cases/new" className="cs-btn cs-btn-primary cs-btn-full">
                Consult Now <ArrowRight size={16} />
              </Link>
              <Link to="/contact" className="cs-btn cs-btn-secondary cs-btn-full">
                Ask Support Team
              </Link>
            </div>
          </aside>
        </div>

        <div className="cs-why-mini-grid cs-mt-lg">
          {supportStrip.map(([Icon, title, desc]) => (
            <div className="cs-card cs-why-mini-card" key={title}>
              <span className="cs-catalog-icon"><Icon size={18} /></span>
              <h3>{title}</h3>
              <p>{desc}</p>
            </div>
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

