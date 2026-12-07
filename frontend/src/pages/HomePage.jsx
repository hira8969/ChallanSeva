import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowRight, ArrowUpRight, Building2, Check, ClipboardCheck,
  CreditCard, FileBadge2, Headphones, History, IdCard, Leaf,
  LockKeyhole, Minus, ReceiptText, Scale, SearchCheck, ShieldCheck,
  Sparkles, Tag, Zap,
} from 'lucide-react'
import { ServiceTileArtwork } from '../assets/HeroArtwork'
import heroBikeImg from '../assets/hero-bike.jpg'
import heroChallanImg from '../assets/hero-challan.jpg'
import heroFastagImg from '../assets/hero-fastag.jpg'
import heroInsuranceImg from '../assets/hero-insurance.jpg'
import heroSuvImg from '../assets/hero-suv.jpg'
import tileHistoryImg from '../assets/tile-history.jpg'
import tilePayImg from '../assets/tile-pay.jpg'
import HeroShowcase from '../components/HeroShowcase'
import { usePageTitle } from '../hooks/usePageTitle'
import './HomePage.css'

const VISUAL_QUICK_ROW = [
  { title: 'Check Challan', kind: 'challan', to: '/check-challan' },
  { title: 'Car & SUV RC', kind: 'rc', to: '/rc-information' },
  { title: 'Bike & Two-Wheeler', kind: 'bike', to: '/vehicle-information' },
  { title: 'Insurance & PUC', kind: 'insurance', to: '/insurance-information' },
  { title: 'Vehicle History', kind: 'history', to: '/vehicle-history' },
  { title: 'Pay Challan', kind: 'pay', to: '/pay-challan' },
]

const CAPABILITY_TICKER = [
  'Authorized VAHAN & RC Sync',
  'Cars, SUVs & Motorcycles Covered',
  'e-Challan Discovery Across Indian RTOs',
  'Direct Parivahan & Virtual Court Links',
  'Dedicated API Setu Tax Receipt Checks',
  'Insurance, PUCC & Commercial Fitness',
  'NETC FASTag Active & Blacklist Status',
  'Consent-Gated PII Protection',
  'Server-Verified Razorpay & Cashfree Checkouts',
]

const ALL_SERVICES = [
  { title: 'Vehicle RC Search', cat: 'vehicle', desc: 'Registration status, vehicle class, fuel norms, and registering authority details.', to: '/rc-information', icon: FileBadge2, thumb: heroSuvImg, tag: 'RC Info', tone: 'blue' },
  { title: 'Check Challan', cat: 'challan', desc: 'Search pending & paid traffic e-Challans via registration, DL, or challan no.', to: '/check-challan', icon: SearchCheck, thumb: heroChallanImg, tag: 'e-Challan', tone: 'red' },
  { title: 'Pay Challan', cat: 'challan', desc: 'Direct Parivahan / Virtual Court settlement links & guided legal support.', to: '/pay-challan', icon: CreditCard, thumb: tilePayImg, tag: 'Settlement', tone: 'blue' },
  { title: 'Insurance Check', cat: 'vehicle', desc: 'Verify third-party or comprehensive car and bike insurance expiry dates.', to: '/insurance-information', icon: ShieldCheck, thumb: heroInsuranceImg, tag: 'Car & Bike Policy', tone: 'green' },
  { title: 'PUC Verification', cat: 'vehicle', desc: 'Check Pollution Under Control (PUCC) validity dates & authorized testing center.', to: '/puc-information', icon: Leaf, thumb: heroBikeImg, tag: 'Emission', tone: 'green' },
  { title: 'Vehicle Tax', cat: 'rto', desc: 'Dedicated road tax receipt verification powered strictly by API Setu.', to: '/vehicle-tax-verification', icon: ReceiptText, tag: 'API Setu', tone: 'navy' },
  { title: 'Fitness Certificate', cat: 'rto', desc: 'Check commercial or 15-year vehicle fitness validity dates before renewal.', to: '/fitness-certificate', icon: ClipboardCheck, tag: 'Fitness', tone: 'amber' },
  { title: 'Driving Licence', cat: 'rto', desc: 'Verify Sarathi DL validity, authorized vehicle classes, and RTO office details.', to: '/driving-licence', icon: IdCard, thumb: heroBikeImg, tag: 'Sarathi', tone: 'blue' },
  { title: 'RTO Information', cat: 'rto', desc: 'Explore Indian RTO office codes, physical addresses, and state jurisdictions.', to: '/rto-information', icon: Building2, tag: 'Directory', tone: 'navy' },
  { title: 'Vehicle History', cat: 'vehicle', desc: 'Pre-owned ownership transfers, hypothecation flag & blacklist checks.', to: '/vehicle-history', icon: History, thumb: tileHistoryImg, tag: 'Pre-Owned', tone: 'amber' },
  { title: 'FASTag Services', cat: 'rto', desc: 'Check NETC FASTag active or blacklist tag status & issuer bank details.', to: '/fastag-services', icon: Zap, thumb: heroFastagImg, tag: 'NETC', tone: 'blue' },
  { title: 'Legal Assistance', cat: 'challan', desc: 'Contestation preparation, Lok Adalat guidance & Virtual Court case desk.', to: '/legal-assistance', icon: Scale, tag: 'Advisory', tone: 'navy' },
]

const REPORT_DOSSIER_TABS = {
  rc: {
    label: 'RC & Specs',
    badge: 'VAHAN / RC Schema',
    rows: [
      ['Vehicle Class & Maker', 'LMV · 2W / SUV / Sedan'],
      ['Fuel & Emission Norms', 'Petrol / BS-VI'],
      ['Registration Validity', 'Active · 15-Year Term'],
      ['Hypothecation Check', 'Financer Status Flag'],
      ['Blacklist / NOC Flag', 'RTO Compliance Alert'],
      ['Registering Authority', 'City RTO Jurisdiction'],
    ],
  },
  challan: {
    label: 'Challan Record',
    badge: 'e-Challan Schema',
    rows: [
      ['Supported Identifiers', 'Reg No · DL · Challan No'],
      ['Challan Statuses', 'Pending · Paid · Disputed'],
      ['Violation Details', 'Section & Description'],
      ['Fine Breakdown', 'Government Fine Separated'],
      ['Issuing Authority', 'State Traffic / Court'],
      ['Settlement Route', 'Parivahan · Virtual Court'],
    ],
  },
  tax: {
    label: 'Tax & Validity',
    badge: 'API Setu & Compliance',
    rows: [
      ['Road Tax Verification', 'Dedicated API Setu Scope'],
      ['Tax Payment Mode', 'Quarterly / Lifetime Mode'],
      ['Insurance Expiry', 'Third-Party & OD Validity'],
      ['PUC Certificate', 'PUCC Centre & Expiry'],
      ['Fitness Validity', 'Commercial / 15+ Yr Check'],
      ['NETC FASTag Status', 'Active · Blacklist · Wallet'],
    ],
  },
}

const COMPARISON_ROWS = [
  ['Single IND plate hub across cars, bikes, RC & challans', false, true],
  ['Explicit user consent gate & automatic PII masking', false, true],
  ['Honest fail-closed provider status (zero fake data)', false, true],
  ['Official Parivahan & Virtual Court settlement separation', false, true],
  ['API Setu Vehicle Tax Receipt strictly isolated module', false, true],
  ['Dedicated Business Partner portal with client rosters', false, true],
]

const HOW_IT_WORKS = [
  { step: '01', title: 'Enter vehicle identifier', text: 'Provide a registration number, driving licence, or challan ID in our IND command bar.' },
  { step: '02', title: 'Confirm consent', text: 'Review terms and supply state or provider OTP details only where required.' },
  { step: '03', title: 'Query authorized adapters', text: 'Our gateway calls configured VAHAN, API Setu, or e-Challan adapters securely.' },
  { step: '04', title: 'Inspect & settle cleanly', text: 'View permitted fields, download receipts, or proceed to official settlement portals.' },
]

const WHY_CHOOSE = [
  { icon: Sparkles, title: 'Purpose-built UX', text: 'Streamlined verification flows tailored for Indian car/bike owners and fleet teams.' },
  { icon: LockKeyhole, title: 'Server-verified payments', text: 'Signature and webhook verification via Razorpay and Cashfree with digital receipts.' },
  { icon: ShieldCheck, title: 'Authorized API integrations', text: 'Strictly modular API adapters with consent logging—never scraping portals.' },
  { icon: Zap, title: 'Fast normalized checks', text: 'Low-latency response normalization, saved vehicle garage, and lookup history.' },
  { icon: Tag, title: 'Transparent fee split', text: 'Official challan amounts and platform assistance fees are always itemized separately.' },
  { icon: Headphones, title: 'Dedicated support desk', text: 'Structured support tickets, dispute case tracking, and multi-agent partner tooling.' },
]

const HOME_FAQS = [
  ['How does CHALAN SEVA.org fetch vehicle and challan details?', 'When you submit a registration, DL, or challan number with consent, our central API integration layer routes the query to configured authorized providers (such as VAHAN, e-Challan, or API Setu for Tax Receipts).'],
  ['Can I pay traffic challans through CHALAN SEVA.org?', 'You can review pending challans, follow official Parivahan or Virtual Court settlement links directly, or purchase separate CHALAN SEVA.org assistance & legal review services via verified checkout.'],
  ['Is CHALAN SEVA.org affiliated with Parivahan, RTO, or Traffic Police?', 'No. CHALAN SEVA.org is a partnership firm operating as an independent private automotive technology platform. Official transport and police authorities determine final RC and challan status.'],
  ['What happens if a third-party or government API is unconfigured?', 'CHALAN SEVA.org never generates simulated RC or challan records. If a provider is awaiting authorization or temporarily unavailable, the UI displays an honest status notice and support options.'],
]

export default function HomePage() {
  usePageTitle('India’s Smart Vehicle Information & Challan Platform')
  const [category, setCategory] = useState('all')
  const [dossierTab, setDossierTab] = useState('rc')
  const [openFaq, setOpenFaq] = useState(0)

  const filteredServices = category === 'all'
    ? ALL_SERVICES
    : ALL_SERVICES.filter((s) => s.cat === category)

  const activeDossier = REPORT_DOSSIER_TABS[dossierTab] || REPORT_DOSSIER_TABS.rc

  return (
    <div className="cs-home">
      <HeroShowcase />

      {/* Section 2: Unified Studio-Visual Quick Access Strip */}
      <section className="cs-visual-strip-section">
        <div className="cs-container">
          <div className="cs-visual-quick-grid">
            {VISUAL_QUICK_ROW.map((item, idx) => (
              <motion.div
                key={item.to}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.24, delay: idx * 0.03 }}
                whileHover={{ y: -3 }}
              >
                <Link to={item.to} className="cs-visual-tile">
                  <ServiceTileArtwork kind={item.kind} />
                  <span>{item.title}</span>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Capability Marquee Strip */}
      <div className="cs-marquee-band" aria-label="Platform capabilities overview">
        <div className="cs-marquee-track">
          {[...CAPABILITY_TICKER, ...CAPABILITY_TICKER].map((label, idx) => (
            <span className="cs-marquee-item" key={`${label}-${idx}`}>
              <span className="cs-marquee-dot" aria-hidden="true" />
              {label}
            </span>
          ))}
        </div>
      </div>

      {/* Section 3: Asymmetric 12-Col Bento Showcase */}
      <section className="cs-section-compact">
        <div className="cs-container">
          <div className="cs-bento-head">
            <div>
              <p className="cs-kicker">Core Workflows</p>
              <h2>Everything for your car &amp; bike, under one roof</h2>
            </div>
            <p className="cs-bento-lead">
              Instant compliance lookups, official traffic challan paths, and multi-business partner tools.
            </p>
          </div>

          <div className="cs-bento-asymmetric">
            <motion.div
              className="cs-bento-span-7"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.28 }}
            >
              <Link to="/check-challan" className="cs-bento-tile cs-bento-featured-challan">
                <div className="cs-bento-split-copy">
                  <span className="cs-bento-chip cs-chip-red">e-Challan Radar</span>
                  <h3>Check &amp; Settle Traffic Challans</h3>
                  <p>
                    Inspect pending fines, traffic sections, and follow official Parivahan &amp; Virtual Court links.
                  </p>
                  <div className="cs-bento-status-row">
                    <span>Pending</span>
                    <span>Paid</span>
                    <span>Disputed</span>
                    <span>Court</span>
                  </div>
                  <span className="cs-bento-circle-btn">
                    <ArrowRight size={17} />
                  </span>
                </div>
                <div className="cs-bento-visual-wrap">
                  <img
                    src={heroChallanImg}
                    alt="Sedan beside traffic signal"
                    className="cs-bento-studio-img"
                    loading="lazy"
                  />
                </div>
              </Link>
            </motion.div>

            <motion.div
              className="cs-bento-span-5"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.28, delay: 0.05 }}
            >
              <Link to="/vehicle-history" className="cs-bento-tile cs-bento-featured-rc">
                <div className="cs-bento-split-copy">
                  <span className="cs-bento-chip cs-chip-blue">RC &amp; Specs</span>
                  <h3>RC &amp; Ownership History</h3>
                  <p>
                    Fuel norms, registration validity, hypothecation &amp; blacklist flags.
                  </p>
                  <span className="cs-bento-circle-btn">
                    <ArrowRight size={17} />
                  </span>
                </div>
                <div className="cs-bento-visual-wrap cs-bento-visual-compact">
                  <img
                    src={tileHistoryImg}
                    alt="Navy hatchback with inspection sheet"
                    className="cs-bento-studio-img"
                    loading="lazy"
                  />
                </div>
              </Link>
            </motion.div>

            <motion.div
              className="cs-bento-span-6"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.28, delay: 0.08 }}
            >
              <Link to="/insurance-information" className="cs-bento-tile cs-bento-compact cs-bento-mint">
                <div className="cs-bento-split-copy">
                  <span className="cs-bento-chip cs-chip-green">Compliance Trio</span>
                  <h3>Car &amp; Bike Insurance, PUC</h3>
                  <p>Policy expiry, emission PUCC &amp; commercial fitness dates.</p>
                  <span className="cs-bento-circle-btn">
                    <ArrowRight size={16} />
                  </span>
                </div>
                <div className="cs-bento-visual-wrap cs-bento-visual-sm">
                  <img
                    src={heroInsuranceImg}
                    alt="Car and bike protected by green shield"
                    className="cs-bento-studio-img"
                    loading="lazy"
                  />
                </div>
              </Link>
            </motion.div>

            <motion.div
              className="cs-bento-span-6"
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.28, delay: 0.12 }}
            >
              <Link to="/vehicle-tax-verification" className="cs-bento-tile cs-bento-compact cs-bento-sky">
                <div className="cs-bento-split-copy">
                  <span className="cs-bento-chip cs-chip-blue">API Setu &amp; Tolls</span>
                  <h3>Road Tax &amp; FASTag</h3>
                  <p>Dedicated road tax receipt checks &amp; NETC tag status.</p>
                  <span className="cs-bento-circle-btn">
                    <ArrowRight size={16} />
                  </span>
                </div>
                <div className="cs-bento-visual-wrap cs-bento-visual-sm">
                  <img
                    src={heroFastagImg}
                    alt="Navy hatchback approaching toll barrier"
                    className="cs-bento-studio-img"
                    loading="lazy"
                  />
                </div>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Section 4: Visual Editorial Left-Bay 12-Service Directory (CarInfo-Inspired Craft) */}
      <section className="cs-section cs-section-tinted">
        <div className="cs-container">
          <div className="cs-services-header">
            <div className="cs-section-head cs-no-margin">
              <p className="cs-kicker">Platform Directory</p>
              <h2>All 12 vehicle, challan &amp; RTO modules</h2>
              <p>Filter by capability or jump straight into any verification screen.</p>
            </div>
            <div className="cs-filter-pills" role="tablist" aria-label="Filter services">
              {[
                ['all', 'All Services (12)'],
                ['vehicle', 'Vehicle & RC'],
                ['challan', 'Challan & Legal'],
                ['rto', 'RTO & FASTag'],
              ].map(([key, label]) => {
                const isActive = category === key
                return (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    className={`cs-filter-pill${isActive ? ' active' : ''}`}
                    onClick={() => setCategory(key)}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="serviceFilterPill"
                        className="cs-filter-pill-bg"
                        transition={{ type: 'spring', stiffness: 450, damping: 34 }}
                      />
                    )}
                    <span className="cs-filter-label">{label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <motion.div layout className="cs-all12-grid">
            {filteredServices.map((svc) => {
              const Icon = svc.icon
              return (
                <motion.div
                  layout
                  key={svc.title}
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2 }}
                >
                  <Link to={svc.to} className={`cs-svc-card cs-svc-hover-${svc.tone}`}>
                    <div className={`cs-svc-visual-bay cs-bay-${svc.tone}`} aria-hidden="true">
                      {svc.thumb ? (
                        <img src={svc.thumb} alt="" className="cs-svc-thumb" loading="lazy" />
                      ) : (
                        <span className="cs-svc-medallion">
                          <Icon size={24} />
                        </span>
                      )}
                    </div>

                    <div className="cs-svc-card-body">
                      <div className="cs-svc-body-top">
                        <span className={`cs-svc-tag-pill cs-pill-${svc.tone}`}>{svc.tag}</span>
                        <span className="cs-svc-arrow-circle" aria-hidden="true">
                          <ArrowUpRight size={14} />
                        </span>
                      </div>
                      <h3>{svc.title}</h3>
                      <p>{svc.desc}</p>
                    </div>
                  </Link>
                </motion.div>
              )
            })}
          </motion.div>
        </div>
      </section>

      {/* Section 5: Interactive Verified Schema Dossier + Pan-India RTO Hubs */}
      <section className="cs-section">
        <div className="cs-container cs-preview-rto-grid">
          <motion.div
            className="cs-preview-card"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3 }}
          >
            <div className="cs-preview-head">
              <div>
                <p className="cs-kicker">Authorized Output Dossier</p>
                <h3>What a verified report covers</h3>
              </div>
              <div className="cs-dossier-tabs" role="tablist" aria-label="Select schema category">
                {Object.entries(REPORT_DOSSIER_TABS).map(([key, item]) => (
                  <button
                    key={key}
                    type="button"
                    role="tab"
                    aria-selected={dossierTab === key}
                    className={`cs-dossier-tab${dossierTab === key ? ' active' : ''}`}
                    onClick={() => setDossierTab(key)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={dossierTab}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.18 }}
                className="cs-dossier-body"
              >
                <div className="cs-dossier-bar">
                  <span className="cs-status-badge cs-status-active">{activeDossier.badge}</span>
                  <span className="cs-dossier-privacy">Masked Personal Owner PII · Consent Logged</span>
                </div>
                <div className="cs-preview-fields">
                  {activeDossier.rows.map(([label, val]) => (
                    <div key={label}>
                      <span>{label}</span>
                      <strong>{val}</strong>
                    </div>
                  ))}
                </div>
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </section>

      {/* Section 6: Fleet & Multi-Vehicle Split Banner (Inspired by ChallanPay, Upgraded with Real Showroom Imagery) */}
      <section className="cs-fleet-band">
        <div className="cs-container">
          <motion.div
            className="cs-fleet-banner"
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.3 }}
          >
            <div className="cs-fleet-copy">
              <p className="cs-kicker">Fleets &amp; Multiple Vehicles</p>
              <h2>Checking challans or RC status for multiple cars &amp; bikes?</h2>
              <p>
                Run multi-vehicle checks from our Universal Vehicle Dashboard, track compliance dates, or contact our team for fleet workflows.
              </p>
              <div className="cs-fleet-actions">
                <Link to="/contact" className="cs-btn cs-btn-primary">
                  Request Fleet Support <ArrowRight size={16} />
                </Link>
                <Link to="/vehicle-lookup" className="cs-btn cs-btn-secondary">
                  Open Universal Dashboard
                </Link>
              </div>
            </div>
            <div className="cs-fleet-visual" aria-hidden="true">
              <div className="cs-fleet-pod">
                <img src={heroSuvImg} alt="Fleet SUV" className="cs-fleet-car" loading="lazy" />
                <img src={heroBikeImg} alt="Fleet Motorcycle" className="cs-fleet-bike" loading="lazy" />
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Section 7: Connected Process Rail */}
      <section className="cs-section cs-section-tinted">
        <div className="cs-container">
          <div className="cs-section-head">
            <p className="cs-kicker">How It Works</p>
            <h2>Four transparent steps from search to resolution</h2>
            <p>Built around consent, authorized API integrations, and full status visibility.</p>
          </div>

          <div className="cs-process-rail">
            {HOW_IT_WORKS.map((item) => (
              <article className="cs-process-step" key={item.step}>
                <div className="cs-process-marker">
                  <span className="cs-step-pill cs-mono">{item.step}</span>
                </div>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8: Platform Architecture Comparison Table */}
      <section className="cs-section">
        <div className="cs-container">
          <div className="cs-section-head">
            <p className="cs-kicker">Platform Standard</p>
            <h2>CHALAN SEVA.org vs fragmented manual checking</h2>
            <p>Designed to keep vehicle owners informed with honest API scoping and clear payment boundaries.</p>
          </div>

          <div className="cs-compare-card">
            <table className="cs-compare-table">
              <thead>
                <tr>
                  <th>Platform Capability</th>
                  <th>Fragmented Searching</th>
                  <th className="cs-compare-brand">CHALAN SEVA.org</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON_ROWS.map(([label, legacyVal, csVal]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td>
                      <span className={legacyVal ? 'cs-compare-yes' : 'cs-compare-no'} aria-label={legacyVal ? 'Included' : 'Not available'}>
                        {legacyVal ? <Check size={15} /> : <Minus size={15} />}
                      </span>
                    </td>
                    <td className="cs-compare-brand-cell">
                      <span className="cs-compare-yes" aria-label={csVal ? 'Included' : 'No'}>
                        <Check size={15} />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Section 9: Architectural Split Guarantees Matrix */}
      <section className="cs-section cs-section-tinted">
        <div className="cs-container cs-guarantees-split">
          <div className="cs-guarantees-intro">
            <p className="cs-kicker">Why Choose CHALAN SEVA.org</p>
            <h2>Engineered as India’s trusted automotive fintech platform</h2>
            <p>
              Designed for individual owners, pre-owned buyers, fleet managers, and multi-business agency desks.
            </p>
            <div className="cs-metric-strip">
              <div>
                <strong className="cs-mono">12</strong>
                <span>API Service Adapters</span>
              </div>
              <div>
                <strong className="cs-mono">02</strong>
                <span>Verified Gateways</span>
              </div>
              <div>
                <strong className="cs-mono">03</strong>
                <span>Role Portals</span>
              </div>
            </div>
          </div>

          <div className="cs-guarantees-matrix">
            {WHY_CHOOSE.map((item) => {
              const Icon = item.icon
              return (
                <article className="cs-guarantee-cell" key={item.title}>
                  <span className="cs-why-icon">
                    <Icon size={18} />
                  </span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      {/* Section 10: FAQs Preview */}
      <section className="cs-section">
        <div className="cs-container cs-home-faq-layout">
          <div className="cs-section-head">
            <p className="cs-kicker">Frequently Asked Questions</p>
            <h2>Clear answers before you verify</h2>
            <p>Understand authorized data integrations, challan settlement rules, and platform policies.</p>
            <div className="cs-home-faq-actions">
              <Link to="/faq" className="cs-btn cs-btn-secondary">View All FAQs</Link>
              <Link to="/contact" className="cs-btn cs-btn-primary">Contact Support</Link>
            </div>
          </div>

          <div className="cs-faq-stack">
            {HOME_FAQS.map(([question, answer], idx) => (
              <article className="cs-faq-card" key={question}>
                <button
                  type="button"
                  className="cs-faq-trigger"
                  aria-expanded={openFaq === idx}
                  onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                >
                  <span>{question}</span>
                  <span aria-hidden="true">{openFaq === idx ? '−' : '+'}</span>
                </button>
                <AnimatePresence initial={false}>
                  {openFaq === idx && (
                    <motion.p
                      className="cs-faq-answer"
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2 }}
                    >
                      {answer}
                    </motion.p>
                  )}
                </AnimatePresence>
              </article>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
