import { useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Eye, Mail, MapPin, Phone, Search, ShieldCheck, Target } from 'lucide-react'
import heroInsuranceImg from '../assets/hero-insurance.jpg'
import api, { getErrorMessage } from '../services/api'
import { usePublicConfig } from '../context/ConfigContext'
import { usePageTitle } from '../hooks/usePageTitle'
import { EmptyState, ErrorMessage, PageHero, SuccessMessage } from '../components/Feedback'
import './CompanyPages.css'

const FAQS = [
  {
    category: 'General',
    items: [
      ['What is CHALAN SEVA.org?', 'CHALAN SEVA.org is an Indian automotive technology platform designed to help vehicle owners, fleet operators, and business partners verify vehicle compliance, check traffic challans, and access RTO services in one unified place.'],
      ['Is CHALAN SEVA.org a government website?', 'No. CHALAN SEVA.org is a partnership firm operating as an independent private technology platform. We are not affiliated with Parivahan, VAHAN, Sarathi, state traffic police, Virtual Court, or Lok Adalat.'],
      ['Which states are supported?', 'Vehicle registration lookups, RTO directories, and e-Challan discovery workflows cover Pan-India states and union territories wherever authorized providers are configured.'],
    ],
  },
  {
    category: 'Check Challan',
    items: [
      ['How do I check my traffic challan?', 'Enter your vehicle registration number, driving licence number, or challan number on the Check Challan page, confirm user consent, and view authorized provider results.'],
      ['Which vehicle details can I verify?', 'Depending on authorized provider availability, you can check vehicle class, maker/model, fuel type, registration date, RTO authority, RC validity, insurance validity, PUC validity, and fitness validity.'],
    ],
  },
  {
    category: 'Payment',
    items: [
      ['How are challan payments handled?', 'Official government challan amounts can be settled directly via authorized Parivahan or Virtual Court portals. CHALAN SEVA.org professional assistance and service orders use server-verified Razorpay or Cashfree checkouts.'],
      ['Are service fees refundable?', 'Service fee refunds follow our Refund Policy. Government penalties paid directly to state authorities cannot be refunded by CHALAN SEVA.org.'],
    ],
  },
  {
    category: 'Legal Assistance',
    items: [
      ['What legal assistance services do you offer?', 'We provide guided assistance for understanding traffic notices, preparing contestation documentation, Virtual Court orientation, and Lok Adalat readiness.'],
      ['Do you guarantee challan cancellation?', 'No. Availability depends on jurisdiction, case eligibility, and applicable law. Official traffic authorities and courts determine final outcomes.'],
    ],
  },
  {
    category: 'Challan Contestation',
    items: [
      ['Can I contest an incorrect camera challan?', 'Yes. You can submit an assistance case from your customer dashboard with supporting photos or documents for structured contestation guidance.'],
    ],
  },
  {
    category: 'Virtual Court',
    items: [
      ['How does Virtual Court assistance work?', 'We help you organize required challan notices, vehicle documents, and procedural steps for eligible Virtual Court matters.'],
    ],
  },
  {
    category: 'Lok Adalat',
    items: [
      ['When can I use Lok Adalat support?', 'Eligible pending traffic citations scheduled for Lok Adalat sessions can be prepared in advance with document checklists through our support desk.'],
    ],
  },
  {
    category: 'Account & Privacy',
    items: [
      ['Is my personal data safe?', 'Yes. CHALAN SEVA.org displays only legally permitted fields returned by authorized APIs and protects account data using bcrypt hashing, HTTP-only JWT cookies, and role-based access control.'],
      ['Who can join the Agent Partner Portal?', 'RTO consultants, dealerships, fleet managers, and legal support desks can register for an Agent Partner account. Admin approval is required before partner operations unlock.'],
    ],
  },
]

const POLICIES = {
  'privacy-policy': {
    title: 'Privacy Policy',
    intro: 'This Privacy Policy describes how CHALAN SEVA.org (a partnership firm) collects, processes, masks, and protects user, vehicle, and transaction data.',
    sections: [
      ['Information We Collect', ['Account details (name, email, mobile number, city/state), saved vehicle registration numbers, consent logs, uploaded case documents, and server-verified payment references.']],
      ['Authorized Data Handling', ['Vehicle and challan lookups require explicit consent and query only authorized third-party or government APIs. Sensitive personal fields are masked by default.']],
      ['Security & Retention', ['Passwords are hashed with bcrypt, sessions use HTTP-only JWT cookies and refresh rotation, and documents are stored privately outside web root or via authenticated Cloudinary storage.']],
    ],
  },
  terms: {
    title: 'Terms & Conditions',
    intro: 'By accessing CHALAN SEVA.org (operated by a partnership firm), you agree to use the platform lawfully and in accordance with Indian Motor Vehicles regulations.',
    sections: [
      ['Independent Partnership Firm', ['CHALAN SEVA.org (challanseva.org) is a partnership firm operating as an independent private automotive services platform and not an agent of any government authority.']],
      ['Authorized Usage', ['Users may only verify vehicles they own or are legally authorized to inspect. Automated scraping or unauthorized data redistribution is prohibited.']],
      ['No Guaranteed Outcomes', ['Assistance requests and legal consultations do not guarantee challan cancellation, waiver, or reduction.']],
    ],
  },
  'refund-policy': {
    title: 'Refund Policy',
    intro: 'This policy governs cancellations and refunds for platform service fees collected by CHALAN SEVA.org, a partnership firm.',
    sections: [
      ['Government Challan Fines', ['Challan penalties remitted directly to government portals or Virtual Courts are governed by state authorities and are non-refundable through CHALAN SEVA.org.']],
      ['Service Fee Refunds', ['Customers may submit a refund request for captured service orders before processing begins. Approved refunds are processed via Razorpay or Cashfree back to the original payment method.']],
    ],
  },
  disclaimer: {
    title: 'Disclaimer',
    intro: 'Please read this disclaimer before relying on data or services on CHALAN SEVA.org (a partnership firm).',
    sections: [
      ['Non-Government Status', ['CHALAN SEVA.org is a partnership firm operating as an independent private platform and is not affiliated with MoRTH, Parivahan, NIC, or any traffic police department.']],
      ['Data Accuracy', ['Displayed compliance fields reflect responses from authorized API providers at the timestamp retrieved. Official government records remain final.']],
    ],
  },
  'cookie-policy': {
    title: 'Cookie Policy',
    intro: 'CHALAN SEVA.org (a partnership firm) uses essential strictly necessary HTTP-only cookies for authentication and security.',
    sections: [
      ['Session & Refresh Cookies', ['We set HTTP-only access and refresh cookies to authenticate protected portals securely. We do not sell cookie data for third-party ad tracking.']],
    ],
  },
  'service-delivery-policy': {
    title: 'Service Delivery Policy',
    intro: 'CHALAN SEVA.org (a partnership firm) delivers digital vehicle reports, compliance verification, and assisted case workflows.',
    sections: [
      ['Digital Delivery', ['Automated verifications display immediately upon provider response. Assisted cases and receipts are delivered directly in your online dashboard and registered email/SMS channels.']],
    ],
  },
}

export function AboutPage() {
  usePageTitle('About Us')
  return (
    <>
      <PageHero
        eyebrow="About CHALAN SEVA.org"
        title="Modernizing Vehicle Compliance & Challan Clarity Across India"
        subtitle="CHALAN SEVA.org unites vehicle RC checks, challan discovery, RTO intelligence, and secure service workflows inside one unified platform."
        breadcrumbs={['About Us']}
      />
      <section className="cs-container cs-section cs-about-grid">
        <div className="cs-about-prose">
          <h2>Built for clarity, compliance, and trust</h2>
          <p>
            Managing vehicle records in India often means hopping between fragmented portals for RC status, e-Challans, road tax receipts, PUC validity, insurance dates, and RTO offices. CHALAN SEVA.org brings these workflows into one fast, transparent automotive fintech platform.
          </p>
          <p>
            We operate strictly as a partnership firm and an independent private platform. Every vehicle, tax receipt, or challan query requires user consent and routes through modular, server-protected API adapters—ensuring zero unauthorized data scraping and zero fabricated records.
          </p>
          <div className="cs-about-showcase-card" aria-hidden="true">
            <img src={heroInsuranceImg} alt="Car and motorcycle protected by CHALAN SEVA.org shield" className="cs-about-showcase-img" />
            <div className="cs-about-showcase-meta">
              <strong>Cars, Motorcycles &amp; Commercial Fleets</strong>
              <span>Consent-protected workflows across all 12 service adapters</span>
            </div>
          </div>
        </div>

        <div className="cs-about-cards">
          <article className="cs-panel">
            <span className="cs-catalog-icon"><Target size={20} /></span>
            <h3>Our Mission</h3>
            <p>Empower every Indian vehicle owner and fleet business with instant compliance visibility and transparent challan resolution workflows.</p>
          </article>
          <article className="cs-panel">
            <span className="cs-catalog-icon"><Eye size={20} /></span>
            <h3>Our Vision</h3>
            <p>Become India&apos;s most trusted digital automotive services infrastructure across web, mobile, and partner agencies.</p>
          </article>
          <article className="cs-panel">
            <span className="cs-catalog-icon"><ShieldCheck size={20} /></span>
            <h3>Our Values</h3>
            <p>Transparency · Reliability · User-First · Legal Compliance — strict API scoping, masked personal records, signed payment verification, and full audit trails.</p>
          </article>
          <div className="cs-action-row">
            <Link to="/check-challan" className="cs-btn cs-btn-primary">
              Check Your Challan <ArrowRight size={15} />
            </Link>
            <Link to="/services" className="cs-btn cs-btn-secondary">
              Explore Services
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}

export function FaqPage() {
  usePageTitle('FAQs')
  const [activeCategory, setActiveCategory] = useState(FAQS[0].category)
  const [query, setQuery] = useState('')
  const [openIdx, setOpenIdx] = useState(0)
  const selected = FAQS.find((f) => f.category === activeCategory) || FAQS[0]
  const qLower = query.trim().toLowerCase()
  const visibleItems = qLower
    ? FAQS.flatMap((g) => g.items).filter(([q, a]) => q.toLowerCase().includes(qLower) || a.toLowerCase().includes(qLower))
    : selected.items

  return (
    <>
      <PageHero
        eyebrow="Help Center"
        title="Frequently Asked Questions"
        subtitle="Find answers to common questions about traffic challans, payments, legal assistance, and vehicle compliance."
        breadcrumbs={['FAQs']}
      />
      <section className="cs-container cs-section">
        <div className="cs-faq-search-bar">
          <Search size={18} />
          <input
            type="search"
            className="cs-faq-search-input"
            placeholder="Search questions (e.g. challan, payment, Lok Adalat, privacy)…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setOpenIdx(0)
            }}
            aria-label="Search FAQs"
          />
        </div>

        <div className="cs-faq-page-grid">
          <aside className="cs-faq-cats" aria-label="FAQ categories">
            {FAQS.map((group) => (
              <button
                key={group.category}
                type="button"
                className={!qLower && activeCategory === group.category ? 'active' : ''}
                onClick={() => {
                  setQuery('')
                  setActiveCategory(group.category)
                  setOpenIdx(0)
                }}
              >
                {group.category}
              </button>
            ))}
          </aside>

          <div className="cs-faq-stack">
            {visibleItems.length ? visibleItems.map(([q, a], idx) => (
              <article className="cs-faq-card" key={q}>
                <button
                  type="button"
                  className="cs-faq-trigger"
                  aria-expanded={openIdx === idx}
                  onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
                >
                  <span>{q}</span>
                  <span aria-hidden="true">{openIdx === idx ? '−' : '+'}</span>
                </button>
                {openIdx === idx && <p className="cs-faq-answer">{a}</p>}
              </article>
            )) : (
              <div className="cs-panel">
                <p className="cs-muted-text">No matching FAQ questions found for &ldquo;{query}&rdquo;.</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  )
}

export function ContactPage() {
  usePageTitle('Contact Us')
  const { supportEmail, supportPhone, whatsappNumber } = usePublicConfig()
  const [form, setForm] = useState({ name: '', mobile: '', email: '', subject: '', vehicleNumber: '', challanNumber: '', message: '' })
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const fileRef = useRef(null)

  const update = (key) => (e) => setForm((cur) => ({ ...cur, [key]: e.target.value }))

  async function submit(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (form.name.trim().length < 2) return setError('Enter your full name.')
    if (!/^\+?[0-9\s()-]{10,20}$/.test(form.mobile.trim())) return setError('Enter a valid mobile number.')
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return setError('Enter a valid email address.')
    if (form.message.trim().length < 10) return setError('Tell us how we can help (at least 10 characters).')
    if (file && file.size > 10 * 1024 * 1024) return setError('File must be smaller than 10 MB.')

    setBusy(true)
    try {
      const body = new FormData()
      Object.entries(form).forEach(([k, v]) => body.append(k, v))
      if (file) body.append('file', file)
      const { data } = await api.post('/contact', body, { headers: { 'Content-Type': 'multipart/form-data' } })
      setSuccess(`${data.message} Reference ID: ${data.id}`)
      setForm({ name: '', mobile: '', email: '', subject: '', vehicleNumber: '', challanNumber: '', message: '' })
      setFile(null)
      if (fileRef.current) fileRef.current.value = ''
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <PageHero
        eyebrow="Customer Support"
        title="Contact CHALAN SEVA.org"
        subtitle="Have a question about vehicle details, challan resolution, payments, or partner onboarding? Reach out to our team."
        breadcrumbs={['Contact Us']}
      />
      <section className="cs-container cs-section cs-contact-grid">
        <aside className="cs-contact-aside">
          <h2>Support Channels</h2>
          {supportPhone && (
            <a href={`tel:${supportPhone}`} className="cs-card cs-contact-tile">
              <Phone size={18} />
              <div><strong>Phone</strong><span>{supportPhone}</span></div>
            </a>
          )}
          {supportEmail && (
            <a href={`mailto:${supportEmail}`} className="cs-card cs-contact-tile">
              <Mail size={18} />
              <div><strong>Email</strong><span>{supportEmail}</span></div>
            </a>
          )}
          <div className="cs-card cs-contact-tile">
            <MapPin size={18} />
            <div><strong>Coverage</strong><span>Pan-India Vehicle &amp; RTO Support</span></div>
          </div>
          {whatsappNumber && (
            <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer" className="cs-btn cs-btn-emerald cs-btn-full">
              Chat on WhatsApp
            </a>
          )}
          <div className="cs-notice cs-notice-info">
            <ShieldCheck size={16} />
            <span>Registered users can also track support tickets directly inside the Customer Dashboard.</span>
          </div>
        </aside>

        <form className="cs-panel cs-form-stack" onSubmit={submit} noValidate>
          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="c-name">Full Name</label>
              <input id="c-name" className="cs-input" value={form.name} onChange={update('name')} placeholder="Your name" maxLength={100} />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="c-mobile">Mobile Number</label>
              <input id="c-mobile" className="cs-input" value={form.mobile} onChange={update('mobile')} placeholder="10-digit mobile" maxLength={20} />
            </div>
          </div>

          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="c-email">Email <span className="cs-optional">(optional)</span></label>
              <input id="c-email" className="cs-input" type="email" value={form.email} onChange={update('email')} placeholder="you@example.com" />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="c-subj">Subject</label>
              <select id="c-subj" className="cs-select" value={form.subject} onChange={update('subject')}>
                <option value="">Select subject</option>
                {['Vehicle Info', 'Challan Check', 'Payment / Refund', 'Legal Assistance', 'Agent Partner', 'Other'].map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="c-veh">Vehicle Number <span className="cs-optional">(optional)</span></label>
              <input id="c-veh" className="cs-input cs-mono" value={form.vehicleNumber} onChange={update('vehicleNumber')} placeholder="MH12AB1234" />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="c-chal">Challan Number <span className="cs-optional">(optional)</span></label>
              <input id="c-chal" className="cs-input cs-mono" value={form.challanNumber} onChange={update('challanNumber')} placeholder="Challan reference" />
            </div>
          </div>

          <div className="cs-field">
            <label className="cs-field-label" htmlFor="c-msg">Message</label>
            <textarea id="c-msg" className="cs-textarea" value={form.message} onChange={update('message')} placeholder="Describe how our team can help" maxLength={3000} />
          </div>

          <div className="cs-field">
            <label className="cs-field-label" htmlFor="c-file">Supporting Document <span className="cs-optional">(optional PDF/JPG/PNG up to 10 MB)</span></label>
            <input ref={fileRef} id="c-file" className="cs-input" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] || null)} />
          </div>

          {error && <ErrorMessage message={error} />}
          {success && <SuccessMessage>{success}</SuccessMessage>}

          <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>
            {busy ? 'Submitting…' : 'Send Enquiry'}
          </button>
        </form>
      </section>
    </>
  )
}

export function LegalPolicyPage() {
  const slug = useLocation().pathname.replace(/^\//, '')
  const doc = POLICIES[slug]
  usePageTitle(doc?.title || 'Legal Policy')

  if (!doc) {
    return (
      <section className="cs-container cs-section">
        <EmptyState
          title="Policy not found"
          body="Return home or review available policy links in the footer."
          action={<Link to="/" className="cs-btn cs-btn-primary">Back to Home</Link>}
        />
      </section>
    )
  }

  return (
    <>
      <PageHero eyebrow="Platform Policies" title={doc.title} subtitle="Effective 2026 · CHALAN SEVA.org" breadcrumbs={[doc.title]} />
      <section className="cs-container cs-section cs-policy-wrap">
        <div className="cs-panel cs-policy-card">
          <p className="cs-policy-intro">{doc.intro}</p>
          {doc.sections.map(([title, points]) => (
            <article key={title} className="cs-policy-block">
              <h2>{title}</h2>
              <ul>
                {points.map((pt) => <li key={pt}>{pt}</li>)}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

export function NotFoundPage() {
  usePageTitle('Page Not Found')
  return (
    <section className="cs-container cs-section">
      <EmptyState
        title="Page not found"
        body="The requested page does not exist or has been moved."
        action={<Link to="/" className="cs-btn cs-btn-primary">Return Home</Link>}
      />
    </section>
  )
}

