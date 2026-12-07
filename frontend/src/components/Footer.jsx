import { Link } from 'react-router-dom'
import BrandLogo from '../assets/BrandLogo'
import { usePublicConfig } from '../context/ConfigContext'
import { POLICY_LINKS } from '../utils/constants'
import './Footer.css'

export default function Footer() {
  const { supportEmail, supportPhone, whatsappNumber } = usePublicConfig()

  return (
    <footer className="cs-footer">
      <div className="cs-container cs-footer-grid">
        <div className="cs-footer-brand">
          <Link to="/" className="cs-footer-logo-link">
            <BrandLogo variant="light" />
          </Link>
          <p className="cs-footer-tagline">Your Vehicle. Your Information. One Platform.</p>
          <p className="cs-footer-desc">
            India&apos;s unified vehicle compliance, e-Challan discovery, RC verification, and RTO support platform.
          </p>
        </div>

        <div>
          <h3>Vehicle &amp; Challan</h3>
          <ul>
            <li><Link to="/vehicle-information">Vehicle Information</Link></li>
            <li><Link to="/rc-information">RC Information</Link></li>
            <li><Link to="/check-challan">Check Traffic Challan</Link></li>
            <li><Link to="/pay-challan">Pay Challan</Link></li>
            <li><Link to="/vehicle-history">Vehicle History</Link></li>
            <li><Link to="/insurance-information">Insurance Information</Link></li>
          </ul>
        </div>

        <div>
          <h3>RTO &amp; Compliance</h3>
          <ul>
            <li><Link to="/rto-information">RTO Information</Link></li>
            <li><Link to="/vehicle-tax-verification">Vehicle Tax Verification</Link></li>
            <li><Link to="/puc-information">PUC Information</Link></li>
            <li><Link to="/fitness-certificate">Fitness Certificate</Link></li>
            <li><Link to="/driving-licence">Driving Licence Services</Link></li>
            <li><Link to="/fastag-services">FASTag Services</Link></li>
          </ul>
        </div>

        <div>
          <h3>Portals &amp; Company</h3>
          <ul>
            <li><Link to="/admin">Admin Portal</Link></li>
            <li><Link to="/agent/login">Agent Portal</Link></li>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/faq">FAQs</Link></li>
            <li><Link to="/contact">Contact Us</Link></li>
            <li><Link to="/legal-assistance">Legal Assistance</Link></li>
          </ul>
        </div>

        <div>
          <h3>Support &amp; Legal</h3>
          <ul>
            {supportEmail && <li><a href={`mailto:${supportEmail}`}>{supportEmail}</a></li>}
            {supportPhone && <li><a href={`tel:${supportPhone}`}>{supportPhone}</a></li>}
            {whatsappNumber && (
              <li>
                <a href={`https://wa.me/${whatsappNumber}`} target="_blank" rel="noreferrer">
                  WhatsApp Support
                </a>
              </li>
            )}
            {!supportEmail && !supportPhone && (
              <li><Link to="/contact">Support Desk · Pan-India</Link></li>
            )}
            {POLICY_LINKS.slice(0, 4).map(([label, to]) => (
              <li key={to}><Link to={to}>{label}</Link></li>
            ))}
          </ul>
        </div>
      </div>

      <div className="cs-container cs-footer-bottom">
        <p className="cs-footer-legal-note">
          CHALAN SEVA.org (challanseva.org) is a partnership firm operating as an independent private automotive technology platform. We are not affiliated with any government authority, police department, transport authority (Parivahan / VAHAN / Sarathi), Virtual Court, or Lok Adalat. Authorized API integrations are invoked only with valid configuration and user consent. Official authorities determine final RC and challan status.
        </p>
        <div className="cs-footer-bottom-row">
          <span>
            © {new Date().getFullYear()}{' '}
            <span className="cs-brand-wordmark">
              CHALAN <span className="cs-brand-se">SE</span><span className="cs-brand-va">VA</span><span className="cs-brand-org">.org</span>
            </span>. All rights reserved.
          </span>
          <nav aria-label="Legal policies">
            {POLICY_LINKS.map(([label, to]) => (
              <Link key={to} to={to}>{label}</Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  )
}

