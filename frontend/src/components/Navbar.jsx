import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ChevronDown, LayoutDashboard, MapPin, Menu, Search, UserPlus, X } from 'lucide-react'
import BrandLogo from '../assets/BrandLogo'
import { useAuth } from '../context/AuthContext'
import './Navbar.css'

const NAV_GROUPS = [
  {
    label: 'Vehicle Information',
    to: '/vehicle-information',
    items: [
      { label: 'Universal Vehicle Dashboard', to: '/vehicle-lookup', desc: 'One number for RC, challans, insurance & tax' },
      { label: 'Vehicle Information', to: '/vehicle-information', desc: 'Registration, maker, model & validity' },
      { label: 'RC Information', to: '/rc-information', desc: 'RC status, authority & fitness dates' },
      { label: 'Insurance Information', to: '/insurance-information', desc: 'Verify motor policy validity' },
      { label: 'PUC Information', to: '/puc-information', desc: 'Pollution certificate validity' },
      { label: 'Vehicle History', to: '/vehicle-history', desc: 'Ownership, blacklist & service track' },
      { label: 'Compliance Report (PDF)', to: '/vehicle-report', desc: 'Downloadable permitted compliance summary' },
    ],
  },
  {
    label: 'Challan Services',
    to: '/check-challan',
    items: [
      { label: 'Check Traffic Challan', to: '/check-challan', desc: 'Search pending & paid e-Challans' },
      { label: 'Pay Challan', to: '/pay-challan', desc: 'Official portals & guided settlement' },
      { label: 'Legal Assistance', to: '/legal-assistance', desc: 'Contestation, Lok Adalat & Virtual Court' },
    ],
  },
  {
    label: 'RTO Services',
    to: '/vehicle-tax-verification',
    items: [
      { label: 'Vehicle Tax Verification', to: '/vehicle-tax-verification', desc: 'API Setu tax receipt verification' },
      { label: 'Fitness Certificate', to: '/fitness-certificate', desc: 'Commercial & private fitness validity' },
      { label: 'Driving Licence Services', to: '/driving-licence', desc: 'DL verification & licence assistance' },
    ],
  },
  {
    label: 'Other Services',
    to: '/fastag-services',
    items: [
      { label: 'FASTag Services', to: '/fastag-services', desc: 'NETC tag status & resolution' },
      { label: 'All Services', to: '/services', desc: 'Complete service catalog & pricing' },
      { label: 'About Us', to: '/about', desc: 'Our mission & platform transparency' },
      { label: 'FAQs', to: '/faq', desc: 'Answers to common vehicle & challan questions' },
    ],
  },
]

function roleDashboard(role) {
  if (role === 'agent') return '/agent'
  if (role === 'admin' || role === 'super_admin') return '/admin/dashboard'
  return '/customer'
}

export default function Navbar() {
  const { user } = useAuth()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState('')
  const closeTimerRef = useRef(null)

  const clearCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const openGroup = (label) => {
    clearCloseTimer()
    setOpenMenu(label)
  }

  const scheduleClose = () => {
    clearCloseTimer()
    closeTimerRef.current = setTimeout(() => {
      setOpenMenu('')
    }, 180)
  }

  useEffect(() => () => clearCloseTimer(), [])

  const closeAll = () => {
    clearCloseTimer()
    setMobileOpen(false)
    setOpenMenu('')
  }

  return (
    <>
      <header className="cs-navbar">
        <div className="cs-navbar-row">
          <Link to="/" className="cs-navbar-brand" onClick={closeAll} aria-label="CHALAN SEVA.org Home">
            <BrandLogo variant="dark" />
          </Link>

          <nav className="cs-desktop-nav" aria-label="Primary navigation">
            <NavLink
              to="/"
              end
              onClick={closeAll}
              className={({ isActive }) => `cs-nav-item${isActive ? ' active' : ''}`}
            >
              Home
            </NavLink>

            {NAV_GROUPS.map((group) => (
              <div
                key={group.label}
                className="cs-nav-dropdown-wrap"
                onMouseEnter={() => openGroup(group.label)}
                onMouseLeave={scheduleClose}
              >
                <button
                  type="button"
                  className={`cs-nav-item cs-nav-trigger${openMenu === group.label ? ' open' : ''}`}
                  aria-expanded={openMenu === group.label}
                  onClick={() => (openMenu === group.label ? closeAll() : openGroup(group.label))}
                >
                  <span>{group.label}</span>
                  <ChevronDown size={14} />
                </button>

                {openMenu === group.label && (
                  <div className="cs-nav-dropdown" role="menu">
                    {group.items.map((item) => (
                      <Link
                        key={item.to}
                        to={item.to}
                        className="cs-dropdown-link"
                        onClick={closeAll}
                        role="menuitem"
                      >
                        <strong>{item.label}</strong>
                        <span>{item.desc}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            <NavLink
              to="/contact"
              onClick={closeAll}
              className={({ isActive }) => `cs-nav-item${isActive ? ' active' : ''}`}
            >
              Contact
            </NavLink>
          </nav>

          <div className="cs-navbar-actions">
            <Link to="/check-challan" className="cs-icon-btn cs-nav-search-btn" title="Quick Challan Search" aria-label="Search Challan">
              <Search size={17} />
            </Link>
            <span className="cs-region-pill cs-hide-md" title="Pan-India Services">
              <MapPin size={14} />
              <span>India</span>
            </span>

            {user ? (
              <Link to={roleDashboard(user.role)} className="cs-btn cs-btn-navy cs-btn-sm">
                <LayoutDashboard size={15} />
                <span>Dashboard</span>
              </Link>
            ) : (
              <>
                <Link to="/login" className="cs-btn cs-btn-secondary cs-btn-sm cs-hide-xs">
                  Login
                </Link>
                <Link to="/register" className="cs-btn cs-btn-emerald cs-btn-sm">
                  <UserPlus size={15} />
                  <span>Register</span>
                </Link>
              </>
            )}

            <button
              type="button"
              className="cs-icon-btn cs-mobile-toggle"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((v) => !v)}
            >
              {mobileOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav className="cs-mobile-drawer" aria-label="Mobile navigation">
            <NavLink to="/" end onClick={closeAll} className="cs-mobile-link">
              Home
            </NavLink>
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="cs-mobile-group">
                <div className="cs-mobile-group-title">{group.label}</div>
                {group.items.map((item) => (
                  <Link key={item.to} to={item.to} onClick={closeAll} className="cs-mobile-sublink">
                    {item.label}
                  </Link>
                ))}
              </div>
            ))}
            <NavLink to="/contact" onClick={closeAll} className="cs-mobile-link">
              Contact Us
            </NavLink>
            <div className="cs-mobile-auth">
              {user ? (
                <Link to={roleDashboard(user.role)} onClick={closeAll} className="cs-btn cs-btn-primary cs-btn-full">
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={closeAll} className="cs-btn cs-btn-secondary cs-btn-full">
                    Login
                  </Link>
                  <Link to="/register" onClick={closeAll} className="cs-btn cs-btn-emerald cs-btn-full">
                    Register Free
                  </Link>
                </>
              )}
            </div>
          </nav>
        )}
      </header>
    </>
  )
}
