import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import { LoaderCircle } from 'lucide-react'
import DashboardLayout from '../layouts/DashboardLayout'
import MainLayout from '../layouts/MainLayout'
import ProtectedRoute from './ProtectedRoute'
import HomePage from '../pages/HomePage'

const VehicleInfoPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.VehicleInfoPage })))
const UniversalVehicleDashboardPage = lazy(() => import('../pages/UniversalVehiclePages').then((m) => ({ default: m.UniversalVehicleDashboardPage })))
const VehicleReportPage = lazy(() => import('../pages/UniversalVehiclePages').then((m) => ({ default: m.VehicleReportPage })))
const RcInfoPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.RcInfoPage })))
const VehicleTaxPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.VehicleTaxPage })))
const InsuranceInfoPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.InsuranceInfoPage })))
const PucInfoPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.PucInfoPage })))
const FitnessCertificatePage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.FitnessCertificatePage })))
const DrivingLicencePage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.DrivingLicencePage })))
const RtoInfoPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.RtoInfoPage })))
const VehicleHistoryPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.VehicleHistoryPage })))
const FastagServicesPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.FastagServicesPage })))
const PayChallanPage = lazy(() => import('../pages/VehicleServicePages').then((m) => ({ default: m.PayChallanPage })))

const CheckChallanPage = lazy(() => import('../pages/ChallanPages').then((m) => ({ default: m.CheckChallanPage })))
const ChallanDetailsPage = lazy(() => import('../pages/ChallanPages').then((m) => ({ default: m.ChallanDetailsPage })))
const ServicesPage = lazy(() => import('../pages/ChallanPages').then((m) => ({ default: m.ServicesPage })))
const LegalAssistancePage = lazy(() => import('../pages/ChallanPages').then((m) => ({ default: m.LegalAssistancePage })))

const AboutPage = lazy(() => import('../pages/CompanyPages').then((m) => ({ default: m.AboutPage })))
const ContactPage = lazy(() => import('../pages/CompanyPages').then((m) => ({ default: m.ContactPage })))
const FaqPage = lazy(() => import('../pages/CompanyPages').then((m) => ({ default: m.FaqPage })))
const LegalPolicyPage = lazy(() => import('../pages/CompanyPages').then((m) => ({ default: m.LegalPolicyPage })))
const NotFoundPage = lazy(() => import('../pages/CompanyPages').then((m) => ({ default: m.NotFoundPage })))

const LoginPage = lazy(() => import('../pages/AuthPages').then((m) => ({ default: m.LoginPage })))
const RegisterPage = lazy(() => import('../pages/AuthPages').then((m) => ({ default: m.RegisterPage })))
const ForgotPasswordPage = lazy(() => import('../pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })))
const ResetPasswordPage = lazy(() => import('../pages/AuthPages').then((m) => ({ default: m.ResetPasswordPage })))
const AgentLoginPage = lazy(() => import('../pages/AuthPages').then((m) => ({ default: m.AgentLoginPage })))
const AgentRegisterPage = lazy(() => import('../pages/AuthPages').then((m) => ({ default: m.AgentRegisterPage })))
const AdminLoginPage = lazy(() => import('../pages/AuthPages').then((m) => ({ default: m.AdminLoginPage })))

const CustomerDashboardPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.CustomerDashboardPage })))
const VehiclesPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.VehiclesPage })))
const CustomerSearchHistoryPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.CustomerSearchHistoryPage })))
const CustomerChallansPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.CustomerChallansPage })))
const CustomerCasesPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.CustomerCasesPage })))
const NewCasePage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.NewCasePage })))
const CaseDetailPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.CaseDetailPage })))
const CustomerOrdersPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.CustomerOrdersPage })))
const CustomerPaymentsPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.CustomerPaymentsPage })))
const CustomerSupportTicketsPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.CustomerSupportTicketsPage })))
const NotificationsPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.NotificationsPage })))
const AccountPage = lazy(() => import('../pages/CustomerPortalPages').then((m) => ({ default: m.AccountPage })))

const AgentDashboardPage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentDashboardPage })))
const AgentSearchPage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentSearchPage })))
const AgentCustomersPage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentCustomersPage })))
const AgentOrdersPage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentOrdersPage })))
const AgentWalletPage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentWalletPage })))
const AgentCasesPage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentCasesPage })))
const AgentLeadsPage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentLeadsPage })))
const AgentReportsPage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentReportsPage })))
const AgentProfilePage = lazy(() => import('../pages/AgentPortalPages').then((m) => ({ default: m.AgentProfilePage })))

const AdminDashboardPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminDashboardPage })))
const AdminCustomersPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminCustomersPage })))
const AdminSearchesPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminSearchesPage })))
const AdminChallansPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminChallansPage })))
const AdminPaymentsPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminPaymentsPage })))
const AdminRefundsPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminRefundsPage })))
const AdminProvidersPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminProvidersPage })))
const AdminServicesPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminServicesPage })))
const AdminAgentsPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminAgentsPage })))
const AdminTicketsPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminTicketsPage })))
const AdminCasesPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminCasesPage })))
const AdminLeadsPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminLeadsPage })))
const AdminReportsPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminReportsPage })))
const AdminContentPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminContentPage })))
const AdminAuditPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminAuditPage })))
const AdminSettingsPage = lazy(() => import('../pages/AdminPortalPages').then((m) => ({ default: m.AdminSettingsPage })))

const POLICY_SLUGS = [
  'privacy-policy', 'terms', 'refund-policy',
  'disclaimer', 'cookie-policy', 'service-delivery-policy',
]

function RouteFallback() {
  return (
    <div className="cs-state-card" role="status">
      <LoaderCircle className="cs-spin" size={22} />
      <span>Loading view…</span>
    </div>
  )
}

function Public({ children }) {
  return <MainLayout>{children}</MainLayout>
}

function Workspace({ roles, children }) {
  return (
    <ProtectedRoute roles={roles}>
      <DashboardLayout role={roles[0]}>{children}</DashboardLayout>
    </ProtectedRoute>
  )
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        {/* 19 Required Customer Website Pages + Extras */}
        <Route path="/" element={<Public><HomePage /></Public>} />
        <Route path="/vehicle-lookup" element={<Public><UniversalVehicleDashboardPage /></Public>} />
        <Route path="/vehicle-dashboard" element={<Public><UniversalVehicleDashboardPage /></Public>} />
        <Route path="/vehicle-report" element={<Public><VehicleReportPage /></Public>} />
        <Route path="/vehicle-information" element={<Public><VehicleInfoPage /></Public>} />
        <Route path="/check-challan" element={<Public><CheckChallanPage /></Public>} />
        <Route path="/challan-details" element={<Public><ChallanDetailsPage /></Public>} />
        <Route path="/pay-challan" element={<Public><PayChallanPage /></Public>} />
        <Route path="/rc-information" element={<Public><RcInfoPage /></Public>} />
        <Route path="/vehicle-tax-verification" element={<Public><VehicleTaxPage /></Public>} />
        <Route path="/insurance-information" element={<Public><InsuranceInfoPage /></Public>} />
        <Route path="/puc-information" element={<Public><PucInfoPage /></Public>} />
        <Route path="/fitness-certificate" element={<Public><FitnessCertificatePage /></Public>} />
        <Route path="/driving-licence" element={<Public><DrivingLicencePage /></Public>} />
        <Route path="/rto-information" element={<Public><RtoInfoPage /></Public>} />
        <Route path="/vehicle-history" element={<Public><VehicleHistoryPage /></Public>} />
        <Route path="/fastag-services" element={<Public><FastagServicesPage /></Public>} />
        <Route path="/contact" element={<Public><ContactPage /></Public>} />
        <Route path="/about" element={<Public><AboutPage /></Public>} />
        <Route path="/faq" element={<Public><FaqPage /></Public>} />
        <Route path="/services" element={<Public><ServicesPage /></Public>} />
        <Route path="/legal-assistance" element={<Public><LegalAssistancePage /></Public>} />
        {POLICY_SLUGS.map((slug) => (
          <Route key={slug} path={`/${slug}`} element={<Public><LegalPolicyPage /></Public>} />
        ))}

        {/* Authentication Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/agent/login" element={<AgentLoginPage />} />
        <Route path="/agent/register" element={<AgentRegisterPage />} />
        <Route path="/admin" element={<AdminLoginPage />} />

        {/* Customer Portal */}
        <Route path="/customer" element={<Workspace roles={['customer']}><CustomerDashboardPage /></Workspace>} />
        <Route path="/customer/vehicles" element={<Workspace roles={['customer']}><VehiclesPage /></Workspace>} />
        <Route path="/customer/searches" element={<Workspace roles={['customer']}><CustomerSearchHistoryPage /></Workspace>} />
        <Route path="/customer/challans" element={<Workspace roles={['customer']}><CustomerChallansPage /></Workspace>} />
        <Route path="/customer/cases" element={<Workspace roles={['customer']}><CustomerCasesPage /></Workspace>} />
        <Route path="/customer/cases/new" element={<Workspace roles={['customer']}><NewCasePage /></Workspace>} />
        <Route path="/customer/cases/:id" element={<Workspace roles={['customer']}><CaseDetailPage /></Workspace>} />
        <Route path="/customer/orders" element={<Workspace roles={['customer']}><CustomerOrdersPage /></Workspace>} />
        <Route path="/customer/payments" element={<Workspace roles={['customer']}><CustomerPaymentsPage /></Workspace>} />
        <Route path="/customer/support" element={<Workspace roles={['customer']}><CustomerSupportTicketsPage /></Workspace>} />
        <Route path="/customer/notifications" element={<Workspace roles={['customer']}><NotificationsPage /></Workspace>} />
        <Route path="/customer/account" element={<Workspace roles={['customer']}><AccountPage /></Workspace>} />

        {/* Agent / Business Partner Portal */}
        <Route path="/agent" element={<Workspace roles={['agent']}><AgentDashboardPage /></Workspace>} />
        <Route path="/agent/search" element={<Workspace roles={['agent']}><AgentSearchPage /></Workspace>} />
        <Route path="/agent/customers" element={<Workspace roles={['agent']}><AgentCustomersPage /></Workspace>} />
        <Route path="/agent/orders" element={<Workspace roles={['agent']}><AgentOrdersPage /></Workspace>} />
        <Route path="/agent/wallet" element={<Workspace roles={['agent']}><AgentWalletPage /></Workspace>} />
        <Route path="/agent/cases" element={<Workspace roles={['agent']}><AgentCasesPage /></Workspace>} />
        <Route path="/agent/cases/:id" element={<Workspace roles={['agent']}><CaseDetailPage /></Workspace>} />
        <Route path="/agent/leads" element={<Workspace roles={['agent']}><AgentLeadsPage /></Workspace>} />
        <Route path="/agent/reports" element={<Workspace roles={['agent']}><AgentReportsPage /></Workspace>} />
        <Route path="/agent/notifications" element={<Workspace roles={['agent']}><NotificationsPage /></Workspace>} />
        <Route path="/agent/profile" element={<Workspace roles={['agent']}><AgentProfilePage /></Workspace>} />

        {/* Enterprise Admin Dashboard */}
        <Route path="/admin/dashboard" element={<Workspace roles={['admin', 'super_admin']}><AdminDashboardPage /></Workspace>} />
        <Route path="/admin/customers" element={<Workspace roles={['admin', 'super_admin']}><AdminCustomersPage /></Workspace>} />
        <Route path="/admin/searches" element={<Workspace roles={['admin', 'super_admin']}><AdminSearchesPage /></Workspace>} />
        <Route path="/admin/challans" element={<Workspace roles={['admin', 'super_admin']}><AdminChallansPage /></Workspace>} />
        <Route path="/admin/payments" element={<Workspace roles={['admin', 'super_admin']}><AdminPaymentsPage /></Workspace>} />
        <Route path="/admin/refunds" element={<Workspace roles={['admin', 'super_admin']}><AdminRefundsPage /></Workspace>} />
        <Route path="/admin/providers" element={<Workspace roles={['admin', 'super_admin']}><AdminProvidersPage /></Workspace>} />
        <Route path="/admin/services" element={<Workspace roles={['admin', 'super_admin']}><AdminServicesPage /></Workspace>} />
        <Route path="/admin/agents" element={<Workspace roles={['admin', 'super_admin']}><AdminAgentsPage /></Workspace>} />
        <Route path="/admin/tickets" element={<Workspace roles={['admin', 'super_admin']}><AdminTicketsPage /></Workspace>} />
        <Route path="/admin/cases" element={<Workspace roles={['admin', 'super_admin']}><AdminCasesPage /></Workspace>} />
        <Route path="/admin/cases/:id" element={<Workspace roles={['admin', 'super_admin']}><CaseDetailPage /></Workspace>} />
        <Route path="/admin/leads" element={<Workspace roles={['admin', 'super_admin']}><AdminLeadsPage /></Workspace>} />
        <Route path="/admin/reports" element={<Workspace roles={['admin', 'super_admin']}><AdminReportsPage /></Workspace>} />
        <Route path="/admin/content" element={<Workspace roles={['admin', 'super_admin']}><AdminContentPage /></Workspace>} />
        <Route path="/admin/audit" element={<Workspace roles={['admin', 'super_admin']}><AdminAuditPage /></Workspace>} />
        <Route path="/admin/settings" element={<Workspace roles={['admin', 'super_admin']}><AdminSettingsPage /></Workspace>} />
        <Route path="/admin/notifications" element={<Workspace roles={['admin', 'super_admin']}><NotificationsPage /></Workspace>} />

        <Route path="*" element={<Public><NotFoundPage /></Public>} />
      </Routes>
    </Suspense>
  )
}
