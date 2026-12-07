import { Link, useLocation } from 'react-router-dom'
import { AlertCircle, CheckCircle2, LoaderCircle, SearchX, ShieldCheck } from 'lucide-react'
import heroChallanImg from '../assets/hero-challan.jpg'
import heroFastagImg from '../assets/hero-fastag.jpg'
import heroInsuranceImg from '../assets/hero-insurance.jpg'
import heroBikeImg from '../assets/hero-bike.jpg'
import heroSuvImg from '../assets/hero-suv.jpg'
import tileHistoryImg from '../assets/tile-history.jpg'
import tilePayImg from '../assets/tile-pay.jpg'
import { titleCase } from '../utils/formatters'
import './Feedback.css'

const BANNER_MEDIA = {
  challan: { src: heroChallanImg, alt: 'Sedan beside traffic signal', badge: 'Traffic e-Challan Radar' },
  pay: { src: tilePayImg, alt: 'Sedan with verified settlement shield', badge: 'Official Settlement Paths' },
  insurance: { src: heroInsuranceImg, alt: 'SUV and motorcycle under green compliance shield', badge: 'Cars & Two-Wheelers' },
  bike: { src: heroBikeImg, alt: 'Modern sport motorcycle profile', badge: 'Two-Wheeler & Sarathi Hub' },
  fastag: { src: heroFastagImg, alt: 'Car passing RFID automated toll gate', badge: 'NETC Toll Verification' },
  suv: { src: heroSuvImg, alt: 'Studio pearl-white SUV', badge: 'VAHAN & RTO Registry' },
  history: { src: tileHistoryImg, alt: 'Navy hatchback and compliance inspection report', badge: 'Authorized Vehicle Dossier' },
}

function pickBannerVariant(pathname, explicitVariant) {
  if (explicitVariant && BANNER_MEDIA[explicitVariant]) return explicitVariant
  const path = String(pathname || '').toLowerCase()
  if (path.includes('pay-challan')) return 'pay'
  if (path.includes('challan')) return 'challan'
  if (path.includes('insurance') || path.includes('puc') || path.includes('fitness') || path.includes('services') || path.includes('legal')) return 'insurance'
  if (path.includes('driving-licence')) return 'bike'
  if (path.includes('fastag')) return 'fastag'
  if (path.includes('vehicle-info') || path.includes('rc-info') || path.includes('rto-info')) return 'suv'
  return 'history'
}

export function LoadingState({ label = 'Loading…' }) {
  return (
    <div className="cs-state-card" role="status">
      <LoaderCircle className="cs-spin" size={24} />
      <span>{label}</span>
    </div>
  )
}

export function EmptyState({ title, body, action }) {
  return (
    <div className="cs-state-card cs-empty-state">
      <SearchX size={26} />
      <strong>{title}</strong>
      <p>{body}</p>
      {action}
    </div>
  )
}

export function ErrorMessage({ message, onRetry }) {
  return (
    <div className="cs-notice cs-notice-error" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
      {onRetry && (
        <button type="button" className="cs-text-action" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  )
}

export function SuccessMessage({ children }) {
  return (
    <div className="cs-notice cs-notice-success" role="status">
      <CheckCircle2 size={18} />
      <span>{children}</span>
    </div>
  )
}

export function StatusBadge({ value }) {
  const normalized = String(value || 'unknown').toLowerCase()
  return <span className={`cs-status-badge cs-status-${normalized}`}>{titleCase(normalized)}</span>
}

export function StatCard({ label, value, helper, icon: Icon, tone = 'navy' }) {
  return (
    <article className={`cs-stat-card cs-stat-tone-${tone}`}>
      <div className="cs-stat-top">
        <span>{label}</span>
        {Icon && (
          <span className="cs-stat-icon">
            <Icon size={18} />
          </span>
        )}
      </div>
      <strong className="cs-mono">{value ?? '—'}</strong>
      {helper && <small>{helper}</small>}
    </article>
  )
}

export function PageHero({ eyebrow, title, subtitle, breadcrumbs, variant, children }) {
  const location = useLocation()
  const resolvedKey = pickBannerVariant(location.pathname, variant)
  const media = BANNER_MEDIA[resolvedKey] || BANNER_MEDIA.suv

  return (
    <section className="cs-page-header">
      <div className="cs-container cs-page-header-grid">
        <div className="cs-page-header-copy">
          {breadcrumbs && <Breadcrumbs items={breadcrumbs} />}
          {eyebrow && <p className="cs-eyebrow cs-eyebrow-dark">{eyebrow}</p>}
          <h1>{title}</h1>
          {subtitle && <p className="cs-page-header-sub">{subtitle}</p>}
          {children}
        </div>

        <div className="cs-page-header-stage" aria-hidden="true">
          <div className="cs-page-showroom-pod">
            <span className="cs-pod-tag">
              <ShieldCheck size={13} />
              <span>{media.badge}</span>
            </span>
            <img
              src={media.src}
              alt={media.alt}
              className="cs-page-hero-img"
              loading="eager"
              decoding="async"
            />
          </div>
        </div>
      </div>
    </section>
  )
}

export function Breadcrumbs({ items }) {
  return (
    <nav className="cs-breadcrumbs" aria-label="Breadcrumb">
      <Link to="/">Home</Link>
      {items.map((item, idx) => (
        <span key={`${item.label || item}-${idx}`}>
          {' / '}
          {item.to ? <Link to={item.to}>{item.label}</Link> : <span>{item}</span>}
        </span>
      ))}
    </nav>
  )
}
