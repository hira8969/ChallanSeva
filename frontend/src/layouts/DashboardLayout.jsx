import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Activity, Bell, Briefcase, CarFront, ChartNoAxesCombined, ClipboardList,
  CreditCard, FileSearch, FileText, Globe, History, Layers, LayoutDashboard,
  LifeBuoy, LogOut, ReceiptText, RefreshCw, Search, Server, Settings,
  ShieldCheck, UserCheck, Users, Wallet, WalletCards,
} from 'lucide-react'
import BrandLogo from '../assets/BrandLogo'
import heroInsuranceImg from '../assets/hero-insurance.jpg'
import { useAuth } from '../context/AuthContext'
import './DashboardLayout.css'

const MENUS = {
  customer: [
    [LayoutDashboard, 'Overview', '/customer'],
    [CarFront, 'Saved Vehicles', '/customer/vehicles'],
    [History, 'Search History', '/customer/searches'],
    [ReceiptText, 'Challans', '/customer/challans'],
    [FileText, 'Assistance Cases', '/customer/cases'],
    [Layers, 'Service Orders', '/customer/orders'],
    [WalletCards, 'Payments & Receipts', '/customer/payments'],
    [LifeBuoy, 'Support Tickets', '/customer/support'],
    [Bell, 'Notifications', '/customer/notifications'],
    [Settings, 'Profile & Security', '/customer/account'],
  ],
  agent: [
    [LayoutDashboard, 'Partner Overview', '/agent'],
    [Search, 'Vehicle & Challan Lookup', '/agent/search'],
    [Users, 'Customers', '/agent/customers'],
    [Layers, 'Service Orders', '/agent/orders'],
    [Wallet, 'Wallet & Commissions', '/agent/wallet'],
    [ClipboardList, 'Assigned Cases', '/agent/cases'],
    [FileSearch, 'Assigned Enquiries', '/agent/leads'],
    [ChartNoAxesCombined, 'Reports', '/agent/reports'],
    [Bell, 'Notifications', '/agent/notifications'],
    [Briefcase, 'Partner Profile', '/agent/profile'],
  ],
  admin: [
    [LayoutDashboard, 'Dashboard Overview', '/admin/dashboard'],
    [Users, 'User Management', '/admin/customers'],
    [Search, 'Vehicle Searches', '/admin/searches'],
    [ReceiptText, 'Challan Management', '/admin/challans'],
    [CreditCard, 'Payment Management', '/admin/payments'],
    [RefreshCw, 'Refund Management', '/admin/refunds'],
    [Server, 'API Providers & Logs', '/admin/providers'],
    [Layers, 'Services & Pricing', '/admin/services'],
    [UserCheck, 'Agent Management', '/admin/agents'],
    [LifeBuoy, 'Support Tickets', '/admin/tickets'],
    [ClipboardList, 'Legal Cases', '/admin/cases'],
    [FileSearch, 'Enquiries / Leads', '/admin/leads'],
    [ChartNoAxesCombined, 'Reports & Analytics', '/admin/reports'],
    [Globe, 'Website Content', '/admin/content'],
    [Activity, 'Audit Logs', '/admin/audit'],
    [Settings, 'System Settings', '/admin/settings'],
    [Bell, 'Notifications', '/admin/notifications'],
  ],
}

export default function DashboardLayout({ role = 'customer', children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isAdmin = role === 'admin' || role === 'super_admin'
  const roleKey = isAdmin ? 'admin' : role
  const items = MENUS[roleKey] || MENUS.customer

  async function handleLogout() {
    await logout()
    navigate(roleKey === 'admin' ? '/admin' : roleKey === 'agent' ? '/agent/login' : '/login', { replace: true })
  }

  return (
    <div className="cs-portal-shell">
      <aside className="cs-portal-sidebar">
        <div className="cs-portal-brand-wrap">
          <Link to="/" className="cs-portal-brand">
            <BrandLogo variant="light" compact />
          </Link>
          <span className="cs-portal-badge">
            <ShieldCheck size={12} />
            <span>{roleKey === 'admin' ? 'Enterprise Admin' : roleKey === 'agent' ? 'Business Partner' : 'Customer Hub'}</span>
          </span>
        </div>

        <nav className="cs-portal-nav" aria-label={`${roleKey} workspace navigation`}>
          {items.map(([Icon, label, to]) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/customer' || to === '/agent' || to === '/admin/dashboard'}
              className={({ isActive }) => `cs-portal-link${isActive ? ' active' : ''}`}
            >
              <Icon size={17} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="cs-portal-sidebar-foot">
          <div className="cs-portal-user">
            <span className="cs-portal-avatar">{user?.name?.slice(0, 1).toUpperCase() || 'C'}</span>
            <div className="cs-portal-user-meta">
              <strong>{user?.name || 'Account'}</strong>
              <small>{user?.email || roleKey}</small>
            </div>
          </div>
          <button type="button" className="cs-portal-signout" onClick={handleLogout}>
            <LogOut size={16} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="cs-portal-main-wrap">
        <header className="cs-portal-topbar">
          <div>
            <span className="cs-portal-role-label">
              {roleKey === 'admin' ? 'CHALAN SEVA.org Enterprise Operations' : roleKey === 'agent' ? 'CHALAN SEVA.org Business Partner Portal' : 'CHALAN SEVA.org Account'}
            </span>
            <strong className="cs-portal-greeting">{user?.name}</strong>
          </div>
          <div className="cs-portal-top-actions">
            <Link to="/" className="cs-btn cs-btn-secondary cs-btn-sm">
              Public Site
            </Link>
            <Link
              to={roleKey === 'customer' ? '/customer/notifications' : `/${roleKey}/notifications`}
              className="cs-portal-bell"
              aria-label="Notifications"
            >
              <Bell size={18} />
            </Link>
          </div>
        </header>

        <main className="cs-portal-content">
          <div className="cs-portal-welcome-strip">
            <div>
              <span className="cs-portal-strip-tag">
                <span className="cs-brand-wordmark">
                  CHALAN <span className="cs-brand-se">SE</span><span className="cs-brand-va">VA</span><span className="cs-brand-org">.org</span>
                </span>{' '}· Pan-India Vehicle Intelligence
              </span>
              <p>Cars, Motorcycles &amp; Commercial Compliance Workspace</p>
            </div>
            <div className="cs-portal-strip-pod" aria-hidden="true">
              <img src={heroInsuranceImg} alt="" className="cs-portal-strip-img" />
            </div>
          </div>
          {children || <Outlet />}
        </main>
      </div>
    </div>
  )
}

