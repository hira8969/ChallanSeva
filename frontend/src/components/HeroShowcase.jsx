import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Check, CreditCard, ReceiptText, Search, ShieldCheck, Zap,
} from 'lucide-react'
import { HeroModeArtwork, HeroTelemetryBadge } from '../assets/HeroArtwork'
import { useVehicleSession } from '../context/VehicleSessionContext'
import { normalizeRegNo } from '../utils/formatters'
import './HeroShowcase.css'

const HERO_TABS = [
  {
    key: 'challan',
    label: 'Check Challan',
    icon: Search,
    headline: 'Discover & Track Traffic Challans Across India',
    bullets: [
      'Search pending and paid e-Challans via vehicle or challan number',
      'Review violation section, issuing authority & official payment links',
    ],
    artMode: 'challan',
    placeholder: 'DL 01 AB 1234',
    primaryPath: '/check-challan',
    primaryLabel: 'Check Challan',
    secondaryPath: '/pay-challan',
    secondaryLabel: 'Pay Challan',
    urgentCta: true,
    samplePlates: ['DL01AB1234', 'MH02CD4521', 'OD02AB1234'],
  },
  {
    key: 'pay',
    label: 'Pay Challan',
    icon: CreditCard,
    headline: 'Official Challan Settlement & Guided Legal Help',
    bullets: [
      'Direct access to Parivahan e-Challan & Virtual Court portals',
      'Separate assistance & contestation cases verified server-side',
    ],
    artMode: 'pay',
    placeholder: 'KA 01 MJ 2024',
    primaryPath: '/pay-challan',
    primaryLabel: 'Proceed to Pay Options',
    secondaryPath: '/legal-assistance',
    secondaryLabel: 'Legal Assistance',
    urgentCta: true,
    samplePlates: ['KA01MJ2024', 'UP16AB7788'],
  },
  {
    key: 'tax',
    label: 'Vehicle Tax',
    icon: ReceiptText,
    headline: 'Verify Road Tax Receipts via API Setu',
    bullets: [
      'Dedicated verification strictly for vehicle road tax receipts',
      'Check payment date, tax mode & validity with user consent',
    ],
    artMode: 'tax',
    placeholder: 'GJ 01 XY 4500',
    primaryPath: '/vehicle-tax-verification',
    primaryLabel: 'Verify Tax Receipt',
    secondaryPath: '/rto-information',
    secondaryLabel: 'RTO Directory',
    samplePlates: ['GJ01XY4500', 'MH14AB8899'],
  },
  {
    key: 'insurance',
    label: 'Insurance & PUC',
    icon: ShieldCheck,
    headline: 'Check Car & Bike Insurance, PUC & Fitness Dates',
    bullets: [
      'Avoid Section 196 & emission penalties for cars and motorcycles',
      'Save vehicles to your garage for centralized compliance',
    ],
    artMode: 'insurance',
    placeholder: 'TN 01 AB 3344',
    primaryPath: '/insurance-information',
    primaryLabel: 'Check Insurance',
    secondaryPath: '/puc-information',
    secondaryLabel: 'Verify PUC',
    samplePlates: ['TN01AB3344', 'HR26DK8337'],
  },
  {
    key: 'fastag',
    label: 'FASTag & DL',
    icon: Zap,
    headline: 'FASTag Status & Driving Licence Services',
    bullets: [
      'Check NETC FASTag active or blacklist tag status',
      'Verify driving licence classes & RTO office jurisdictions',
    ],
    artMode: 'fastag',
    placeholder: 'MH 12 AB 4820',
    primaryPath: '/fastag-services',
    primaryLabel: 'Check FASTag',
    secondaryPath: '/driving-licence',
    secondaryLabel: 'Driving Licence',
    samplePlates: ['MH12AB4820', 'DL0120180012345'],
  },
]

export default function HeroShowcase() {
  const navigate = useNavigate()
  const { activeRegistrationNumber, setActiveVehicle } = useVehicleSession()
  const [activeTabKey, setActiveTabKey] = useState('challan')
  const [plate, setPlate] = useState(activeRegistrationNumber || '')
  const [error, setError] = useState('')

  const activeTab = HERO_TABS.find((t) => t.key === activeTabKey) || HERO_TABS[0]

  function go(path) {
    const cleaned = normalizeRegNo(plate)
    if (!/^[A-Z0-9]{5,30}$/.test(cleaned)) {
      setError('Enter a valid vehicle registration or identifier (e.g. MH12AB1234).')
      return
    }
    setError('')
    setActiveVehicle(cleaned)
    navigate(path, { state: { prefill: cleaned } })
  }

  return (
    <section className="cs-hero-showcase">
      <div className="cs-container">
        <motion.div
          className="cs-hero-banner"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Subtle architectural horizon & Jitter radar sweep backdrop */}
          <div className="cs-hero-backdrop-layer" aria-hidden="true">
            <span className="cs-hero-horizon-line" />
            <span className="cs-hero-radar-sweep" />
          </div>

          <div className="cs-hero-banner-grid">
            <div className="cs-hero-copy-col">
              <div className="cs-hero-trust-line">
                <span><ShieldCheck size={15} /> Cars &amp; Bikes Supported</span>
                <span className="cs-dot-sep" aria-hidden="true" />
                <span>Pan-India RTO Network</span>
                <span className="cs-dot-sep" aria-hidden="true" />
                <span>Consent Protected</span>
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab.key}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                >
                  <h1>{activeTab.headline}</h1>
                  <ul className="cs-hero-checks">
                    {activeTab.bullets.map((b, idx) => (
                      <motion.li
                        key={b}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.28, delay: 0.05 + idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                      >
                        <Check size={16} />
                        <span>{b}</span>
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="cs-hero-art-col">
              <HeroTelemetryBadge mode={activeTab.artMode} />
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab.artMode}
                  className="cs-hero-art-motion"
                  initial={{ opacity: 0, x: 32, scale: 0.95 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: -22, scale: 0.96 }}
                  whileHover={{ scale: 1.025 }}
                  transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                >
                  <HeroModeArtwork mode={activeTab.artMode} />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        <motion.div
          className="cs-hero-dock"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="cs-dock-tabs" role="tablist" aria-label="Choose CHALAN SEVA.org check">
            {HERO_TABS.map((tab) => {
              const Icon = tab.icon
              const isSelected = tab.key === activeTabKey
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  className={`cs-dock-tab${isSelected ? ' active' : ''}`}
                  onClick={() => {
                    setActiveTabKey(tab.key)
                    setError('')
                  }}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="heroDockHighlight"
                      className="cs-dock-tab-bg"
                      transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    />
                  )}
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </button>
              )
            })}
          </div>

          <form
            className="cs-dock-form"
            onSubmit={(e) => {
              e.preventDefault()
              go(activeTab.primaryPath)
            }}
            noValidate
          >
            <div className="cs-dock-plate-bar">
              <div className="cs-dock-ind" aria-hidden="true">
                <span className="cs-dock-wheel" />
                <span>IND</span>
              </div>
              <input
                id="hero-dock-plate"
                name="registrationNumber"
                aria-label="Vehicle registration number"
                className="cs-dock-input cs-mono"
                type="text"
                value={plate}
                onChange={(e) => {
                  setPlate(e.target.value.toUpperCase())
                  if (error) setError('')
                }}
                placeholder={activeTab.placeholder}
                maxLength={25}
                autoComplete="off"
              />
              <div className="cs-dock-actions">
                <motion.button
                  type="button"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className="cs-btn cs-btn-secondary cs-dock-btn-sec"
                  onClick={() => go(activeTab.secondaryPath)}
                >
                  {activeTab.secondaryLabel}
                </motion.button>
                <motion.button
                  type="submit"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  className={`cs-btn ${activeTab.urgentCta ? 'cs-btn-urgent' : 'cs-btn-saffron'} cs-dock-btn-pri`}
                >
                  <Search size={16} />
                  <span>{activeTab.primaryLabel}</span>
                </motion.button>
              </div>
            </div>

            <div className="cs-dock-meta-row">
              <div className="cs-dock-samples">
                <span>Try sample:</span>
                {activeTab.samplePlates.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    className="cs-dock-sample-pill cs-mono"
                    onClick={() => {
                      setPlate(sample)
                      setError('')
                    }}
                  >
                    {sample}
                  </button>
                ))}
              </div>
              {error ? (
                <p className="cs-dock-error" role="alert">{error}</p>
              ) : (
                <p className="cs-dock-trust-note">
                  <ShieldCheck size={14} />
                  <span>Consent-gated · Authorized VAHAN &amp; e-Challan APIs</span>
                </p>
              )}
            </div>
          </form>
        </motion.div>
      </div>
    </section>
  )
}
