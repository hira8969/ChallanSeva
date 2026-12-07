import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity, ArrowDownToLine, ArrowUpRight, CreditCard, Layers, RefreshCw, Search, Server, Settings, ShieldCheck,
  UserCheck, Users, WalletCards,
} from 'lucide-react'
import { ErrorMessage, LoadingState, StatCard, StatusBadge, SuccessMessage } from '../components/Feedback'
import { useApiResource } from '../hooks/useApiResource'
import { usePageTitle } from '../hooks/usePageTitle'
import api, { getErrorMessage } from '../services/api'
import { formatDate, formatDateTime, money, rupees, titleCase } from '../utils/formatters'
import { DataTable, PortalHeading, PortalPanel } from './CustomerPortalPages'

const ADMIN_QUICK_ACTIONS = [
  { label: 'User Management', desc: 'Customers & super-admin access', to: '/admin/customers', icon: Users },
  { label: 'Vehicle Searches', desc: 'Live plate lookups & PDF reports', to: '/admin/searches', icon: Search },
  { label: 'API Providers & Logs', desc: 'VAHAN, e-Challan & SMS status', to: '/admin/providers', icon: Server },
  { label: 'Payments & Refunds', desc: 'Transactions, Razorpay & refunds', to: '/admin/payments', icon: CreditCard },
  { label: 'Services & Pricing', desc: 'Manage catalog & fee rules', to: '/admin/services', icon: Layers },
  { label: 'System Settings', desc: 'Platform configuration & alerts', to: '/admin/settings', icon: Settings },
]

export function AdminDashboardPage() {
  usePageTitle('Enterprise Admin Overview')
  const overview = useApiResource('/admin/overview', null)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [statusFilter, setStatusFilter] = useState('')
  const [caseSearch, setCaseSearch] = useState('')
  const [lastSyncedAt, setLastSyncedAt] = useState(() => new Date())
  const d = overview.data || {}
  const maxStatus = Math.max(...Object.values(d.casesByStatus || {}), 1)

  useEffect(() => {
    if (!overview.loading && overview.data) {
      setLastSyncedAt(new Date())
    }
  }, [overview.loading, overview.data])

  useEffect(() => {
    if (!autoRefresh) return undefined
    const timer = setInterval(() => {
      overview.refresh()
    }, 30000)
    return () => clearInterval(timer)
  }, [autoRefresh, overview.refresh])

  const filteredCases = (d.newestCases || []).filter((c) => {
    if (statusFilter && c.status !== statusFilter) return false
    if (caseSearch.trim()) {
      const q = caseSearch.trim().toLowerCase()
      return (
        String(c.caseNumber || '').toLowerCase().includes(q) ||
        String(c.subject || '').toLowerCase().includes(q)
      )
    }
    return true
  })

  return (
    <>
      <PortalHeading
        title="Enterprise Operations Dashboard"
        subtitle={`Platform-wide telemetry · Last synced ${lastSyncedAt.toLocaleTimeString()}`}
        action={
          <div className="cs-admin-head-actions">
            <button
              type="button"
              className="cs-btn cs-btn-secondary cs-btn-sm"
              onClick={() => overview.refresh()}
              disabled={overview.loading}
            >
              <RefreshCw size={14} className={overview.loading ? 'cs-spin' : ''} />
              <span>{overview.loading ? 'Refreshing…' : 'Refresh'}</span>
            </button>
            <button
              type="button"
              className={`cs-btn cs-btn-sm ${autoRefresh ? 'cs-btn-emerald' : 'cs-btn-secondary'}`}
              onClick={() => setAutoRefresh((v) => !v)}
            >
              <Activity size={14} />
              <span>{autoRefresh ? 'Live 30s: ON' : 'Auto-Refresh'}</span>
            </button>
            <Link to="/admin/reports" className="cs-btn cs-btn-primary cs-btn-sm">Analytics &amp; Exports</Link>
          </div>
        }
      />
      {overview.error && <ErrorMessage message={overview.error} onRetry={overview.refresh} />}

      {overview.loading && !overview.data ? <LoadingState label="Loading enterprise metrics…" /> : (
        <>
          <div className="cs-kpi-grid">
            <Link to="/admin/customers" className="cs-kpi-link">
              <StatCard label="Total Users" value={d.totalUsers ?? 0} helper={`${d.customers ?? 0} customers · ${d.agents ?? 0} agents`} icon={Users} />
            </Link>
            <Link to="/admin/searches" className="cs-kpi-link">
              <StatCard label="Total Searches" value={d.totalSearches ?? 0} helper="Click to inspect searches" icon={Search} />
            </Link>
            <Link to="/admin/payments" className="cs-kpi-link">
              <StatCard label="Total Transactions" value={d.totalTransactions ?? 0} helper={`${d.successfulPayments ?? 0} captured · ${d.failedPayments ?? 0} failed`} icon={CreditCard} tone="green" />
            </Link>
            <Link to="/admin/payments" className="cs-kpi-link">
              <StatCard label="Total Revenue" value={money(d.totalRevenuePaisa)} helper="View payment ledger" icon={WalletCards} tone="green" />
            </Link>
          </div>

          <div className="cs-kpi-grid">
            <Link to="/admin/refunds" className="cs-kpi-link">
              <StatCard label="Pending Refunds" value={d.pendingRefunds ?? 0} helper="Review refund queue" icon={RefreshCw} tone="amber" />
            </Link>
            <Link to="/admin/providers" className="cs-kpi-link">
              <StatCard label="API Usage" value={d.apiUsageCount ?? 0} helper="View provider logs" icon={Server} />
            </Link>
            <Link to="/admin/providers" className="cs-kpi-link">
              <StatCard label="API Success Rate" value={`${d.apiSuccessRate ?? 0}%`} helper="Check adapter health" icon={Activity} tone="green" />
            </Link>
            <Link to="/admin/agents" className="cs-kpi-link">
              <StatCard label="Pending Partners / Tickets" value={`${d.pendingAgents ?? 0} / ${d.openTickets ?? 0}`} helper="Pending agents · Open tickets" icon={UserCheck} tone="amber" />
            </Link>
          </div>
        </>
      )}

      <PortalPanel title="Quick Operations">
        <div className="cs-quick-action-grid cs-admin-quick-grid">
          {ADMIN_QUICK_ACTIONS.map((item) => {
            const Icon = item.icon
            return (
              <Link key={item.to} to={item.to} className="cs-quick-action-card">
                <span className="cs-quick-action-icon"><Icon size={18} /></span>
                <span className="cs-quick-action-body">
                  <strong>{item.label}</strong>
                  <span className="cs-muted-text">{item.desc}</span>
                </span>
                <ArrowUpRight size={15} className="cs-muted-text" />
              </Link>
            )
          })}
        </div>
      </PortalPanel>

      <div className="cs-portal-two-col">
        <PortalPanel
          title="Case Distribution"
          action={statusFilter ? (
            <button type="button" className="cs-text-link" onClick={() => setStatusFilter('')}>
              Clear filter ({titleCase(statusFilter)})
            </button>
          ) : <span className="cs-muted-text">Click a bar to filter cases</span>}
        >
          {Object.entries(d.casesByStatus || {}).length ? (
            <div className="cs-chart-list">
              {Object.entries(d.casesByStatus).map(([status, count]) => (
                <button
                  type="button"
                  className={`cs-chart-row cs-chart-row-btn${statusFilter === status ? ' active' : ''}`}
                  key={status}
                  onClick={() => setStatusFilter((prev) => (prev === status ? '' : status))}
                >
                  <span>{titleCase(status)}</span>
                  <progress className="cs-progress" value={Math.round((count / maxStatus) * 100)} max={100} />
                  <strong className="cs-mono">{count}</strong>
                </button>
              ))}
            </div>
          ) : <p className="cs-muted-text">No case activity recorded yet.</p>}
        </PortalPanel>

        <PortalPanel
          title="Recent Assistance Cases"
          action={
            <div className="cs-admin-case-tools">
              <input
                type="search"
                className="cs-input cs-input-sm"
                placeholder="Filter case # or subject…"
                value={caseSearch}
                onChange={(e) => setCaseSearch(e.target.value)}
                aria-label="Filter recent cases"
              />
              <Link to="/admin/cases" className="cs-text-link">All Cases</Link>
            </div>
          }
        >
          <DataTable
            columns={['Case No.', 'Subject', 'Status', 'Updated']}
            rows={filteredCases}
            renderRow={(c) => (
              <>
                <td><Link className="cs-text-link cs-mono" to={`/admin/cases/${c._id}`}>{c.caseNumber}</Link></td>
                <td>{c.subject}</td>
                <td><StatusBadge value={c.status} /></td>
                <td>{formatDate(c.updatedAt)}</td>
              </>
            )}
          />
        </PortalPanel>
      </div>
    </>
  )
}

export function AdminCustomersPage() {
  usePageTitle('User Management')
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const resource = useApiResource(`/admin/customers?limit=100${term ? `&search=${encodeURIComponent(term)}` : ''}${statusFilter ? `&status=${statusFilter}` : ''}`, 'customers')
  const [error, setError] = useState('')

  async function toggleActive(customer) {
    try { await api.patch(`/admin/customers/${customer._id}`, { isActive: !customer.isActive }); await resource.refresh() }
    catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="User Management" subtitle="Search customer accounts, review verification state, and manage access." />
      {error && <ErrorMessage message={error} />}
      <PortalPanel title="Customer Directory">
        <form className="cs-toolbar" onSubmit={(e) => { e.preventDefault(); setTerm(search.trim()) }}>
          <input className="cs-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, or phone" />
          <select className="cs-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All accounts</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
          <button type="submit" className="cs-btn cs-btn-secondary cs-btn-sm">Filter</button>
        </form>
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Customer', 'Mobile', 'City / State', 'Joined', 'Status', 'Action']}
            rows={resource.data || []}
            renderRow={(u) => (
              <>
                <td><strong>{u.name}</strong><small className="cs-cell-sub">{u.email}</small></td>
                <td>{u.phone}</td>
                <td>{[u.city, u.state].filter(Boolean).join(', ') || '—'}</td>
                <td>{formatDate(u.createdAt)}</td>
                <td><StatusBadge value={u.isActive ? 'active' : 'suspended'} /></td>
                <td>
                  <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => toggleActive(u)}>
                    {u.isActive ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminSearchesPage() {
  usePageTitle('Vehicle Search Management')
  const [serviceType, setServiceType] = useState('')
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [reportError, setReportError] = useState('')
  const resource = useApiResource(`/admin/searches?limit=100${serviceType ? `&serviceType=${serviceType}` : ''}${term ? `&search=${encodeURIComponent(term)}` : ''}`, 'searches')
  const reports = useApiResource(`/admin/vehicle-reports?limit=50${term ? `&search=${encodeURIComponent(term)}` : ''}`, 'reports')

  async function updateReportStatus(report, nextFields) {
    setReportError('')
    try {
      await api.patch(`/admin/vehicle-reports/${report._id}`, nextFields)
      await reports.refresh()
    } catch (err) {
      setReportError(getErrorMessage(err))
    }
  }

  return (
    <>
      <PortalHeading title="Vehicle Search & Client Tracking" subtitle="Inspect client phone numbers, OTP status, vehicle details, active challans, and insurance validity." />
      {reportError && <ErrorMessage message={reportError} />}
      <PortalPanel title="Vehicle Reports & Active Challan / Insurance Sync">
        <form className="cs-toolbar" onSubmit={(e) => { e.preventDefault(); setTerm(search.trim()) }}>
          <input className="cs-input cs-mono" value={search} onChange={(e) => setSearch(e.target.value.toUpperCase())} placeholder="Search plate, phone, or state" />
          <select className="cs-select" value={serviceType} onChange={(e) => setServiceType(e.target.value)}>
            <option value="">All services</option>
            {['vehicle_info', 'rc_info', 'challan', 'tax_receipt', 'insurance', 'puc', 'fitness', 'driving_licence', 'vehicle_history', 'fastag'].map((t) => (
              <option key={t} value={t}>{titleCase(t)}</option>
            ))}
          </select>
          <button type="submit" className="cs-btn cs-btn-secondary cs-btn-sm">Search</button>
        </form>
        {reports.loading ? <LoadingState /> : (
          <DataTable
            columns={['Client Phone', 'Vehicle No.', 'Vehicle Details', 'Active Challans', 'Insurance Status', 'Update Challan / Insurance']}
            rows={reports.data || []}
            emptyTitle="No vehicle lookups recorded yet"
            emptyBody="Client lookups with phone numbers, vehicle details, active challans, and insurance status appear here."
            renderRow={(r) => {
              const v = r.summary?.vehicle || {}
              const detailText = [v.manufacturer, v.model, v.fuelType, r.rtoCode || r.stateName].filter(Boolean).join(' · ') || 'Pending Provider'
              return (
                <>
                  <td className="cs-mono">
                    <strong>{r.phone || r.user?.phone || '—'}</strong>
                    <small className="cs-cell-sub">{r.otpVerified ? 'OTP Verified' : 'Consent Recorded'}</small>
                  </td>
                  <td className="cs-mono"><strong>{r.registrationNumber}</strong></td>
                  <td>{detailText}</td>
                  <td>
                    <span className="cs-mono">{r.activeChallanCount ?? 0} Active</span>
                    <small className="cs-cell-sub">{r.challanStatus || 'Not Connected'}</small>
                  </td>
                  <td>
                    <strong>{r.insuranceStatus || 'Not Connected'}</strong>
                    <small className="cs-cell-sub">{r.insuranceValidUpto ? `Valid upto ${formatDate(r.insuranceValidUpto)}` : 'Validity pending'}</small>
                  </td>
                  <td className="cs-table-actions">
                    <select
                      className="cs-select"
                      aria-label={`Challan status for ${r.registrationNumber}`}
                      value={r.challanStatus || 'Not Connected'}
                      onChange={(e) => updateReportStatus(r, { challanStatus: e.target.value })}
                    >
                      {['Verified', 'Pending', 'Not Connected', 'Service Unavailable'].map((st) => (
                        <option key={st} value={st}>Challan: {st}</option>
                      ))}
                    </select>
                    <select
                      className="cs-select"
                      aria-label={`Insurance status for ${r.registrationNumber}`}
                      value={r.insuranceStatus || 'Not Connected'}
                      onChange={(e) => updateReportStatus(r, { insuranceStatus: e.target.value })}
                    >
                      {['Verified', 'Expired', 'Pending', 'Not Connected'].map((st) => (
                        <option key={st} value={st}>Ins: {st}</option>
                      ))}
                    </select>
                  </td>
                </>
              )
            }}
          />
        )}
      </PortalPanel>

      <PortalPanel title="Detailed Search Audit Logs">
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Service', 'Vehicle / Plate', 'Client Phone', 'Vehicle Details', 'Active Challans', 'Insurance', 'Status', 'Date']}
            rows={resource.data || []}
            renderRow={(s) => (
              <>
                <td>{titleCase(s.serviceType)}</td>
                <td className="cs-mono"><strong>{s.query}</strong></td>
                <td className="cs-mono">{s.phone || s.user?.phone || '—'}{s.otpVerified ? ' ✓' : ''}</td>
                <td>{s.vehicleDetails?.manufacturer ? `${s.vehicleDetails.manufacturer} ${s.vehicleDetails.model || ''}` : (s.state || '—')}</td>
                <td className="cs-mono">{s.activeChallanCount ?? 0} ({s.challanStatus || '—'})</td>
                <td>{s.insuranceStatus || '—'}</td>
                <td><StatusBadge value={s.status} /></td>
                <td>{formatDateTime(s.createdAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminChallansPage() {
  usePageTitle('Challan Management')
  const [status, setStatus] = useState('')
  const resource = useApiResource(`/admin/challans?limit=100${status ? `&status=${status}` : ''}`, 'challans')
  const [error, setError] = useState('')

  async function updateChallan(id, nextStatus) {
    try { await api.patch(`/admin/challans/${id}`, { status: nextStatus }); await resource.refresh() }
    catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Challan Management" subtitle="Review stored challan records and manage dispute/processing tags." />
      {error && <ErrorMessage message={error} />}
      <PortalPanel title="Challan Records">
        <div className="cs-toolbar">
          <select className="cs-select" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {['pending', 'paid', 'processing', 'under_process', 'failed', 'disputed', 'disposed', 'unknown'].map((s) => (
              <option key={s} value={s}>{titleCase(s)}</option>
            ))}
          </select>
        </div>
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Challan No.', 'Vehicle', 'Amount', 'Status', 'Update Status']}
            rows={resource.data || []}
            renderRow={(c) => (
              <>
                <td className="cs-mono"><strong>{c.challanNumber}</strong></td>
                <td className="cs-mono">{c.vehicleNumber}</td>
                <td className="cs-mono">{money(c.amount * 100)}</td>
                <td><StatusBadge value={c.status} /></td>
                <td>
                  <select className="cs-select" value={c.status} onChange={(e) => updateChallan(c._id, e.target.value)}>
                    {['pending', 'paid', 'processing', 'under_process', 'failed', 'disputed', 'disposed', 'unknown'].map((s) => (
                      <option key={s} value={s}>{titleCase(s)}</option>
                    ))}
                  </select>
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminPaymentsPage() {
  usePageTitle('Payment Management')
  const resource = useApiResource('/admin/payments?limit=100', 'payments')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function refund(p) {
    if (!window.confirm(`Process full gateway refund of ${money(p.amountPaisa)} for ${p.receipt}?`)) return
    setBusy(p._id); setError(''); setSuccess('')
    try {
      const { data } = await api.post(`/admin/payments/${p._id}/refund`)
      setSuccess(`Refund ${data.refund.id} status: ${data.refund.status}.`)
      await resource.refresh()
    } catch (err) { setError(getErrorMessage(err)); await resource.refresh() } finally { setBusy('') }
  }

  return (
    <>
      <PortalHeading title="Payment Management" subtitle="Gateway-verified transactions across Razorpay and Cashfree." />
      {error && <ErrorMessage message={error} />}
      {success && <SuccessMessage>{success}</SuccessMessage>}
      <PortalPanel title="Transactions">
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Customer', 'Receipt', 'Service', 'Gateway', 'Amount', 'Status', 'Action']}
            rows={resource.data || []}
            renderRow={(p) => (
              <>
                <td><strong>{p.user?.name || '—'}</strong><small className="cs-cell-sub">{p.user?.email}</small></td>
                <td className="cs-mono">{p.receipt}</td>
                <td>{titleCase(p.serviceKey)}</td>
                <td>{String(p.gateway || 'razorpay').toUpperCase()}</td>
                <td className="cs-mono">{money(p.amountPaisa)}</td>
                <td><StatusBadge value={p.status} /></td>
                <td>
                  {['captured', 'refund_pending'].includes(p.status) ? (
                    <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" disabled={Boolean(busy)} onClick={() => refund(p)}>
                      {busy === p._id ? 'Working…' : 'Full Refund'}
                    </button>
                  ) : p.refundId || '—'}
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminRefundsPage() {
  usePageTitle('Refund Management')
  const refunds = useApiResource('/admin/refunds', 'refunds')
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function decide(id, action) {
    setBusy(id); setError(''); setSuccess('')
    try {
      await api.patch(`/admin/refunds/${id}`, { action })
      setSuccess(`Refund request ${action === 'approve' ? 'sent to gateway' : 'rejected'}.`)
      await refunds.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy('') }
  }

  return (
    <>
      <PortalHeading title="Refund Management" subtitle="Review customer refund requests and trigger idempotent gateway refunds." />
      {error && <ErrorMessage message={error} />}
      {success && <SuccessMessage>{success}</SuccessMessage>}
      <PortalPanel title="Refund Queue">
        {refunds.loading ? <LoadingState /> : (
          <DataTable
            columns={['Refund No.', 'Customer', 'Payment Receipt', 'Amount', 'Reason', 'Status', 'Decision']}
            rows={refunds.data || []}
            renderRow={(r) => (
              <>
                <td className="cs-mono"><strong>{r.refundNumber}</strong></td>
                <td>{r.user?.name || '—'}</td>
                <td className="cs-mono">{r.payment?.receipt || '—'}</td>
                <td className="cs-mono">{money(r.amountPaisa)}</td>
                <td>{r.reason}</td>
                <td><StatusBadge value={r.status} /></td>
                <td className="cs-table-actions">
                  {r.status === 'requested' ? (
                    <>
                      <button type="button" className="cs-btn cs-btn-primary cs-btn-sm" disabled={Boolean(busy)} onClick={() => decide(r._id, 'approve')}>Approve</button>
                      <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" disabled={Boolean(busy)} onClick={() => decide(r._id, 'reject')}>Reject</button>
                    </>
                  ) : '—'}
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminProvidersPage() {
  usePageTitle('API Provider Management')
  const providers = useApiResource('/admin/providers', 'providers')
  const logs = useApiResource('/admin/api-logs?limit=50', 'logs')
  const [error, setError] = useState('')

  async function toggleProvider(code, patch) {
    try { await api.patch(`/admin/providers/${code}`, patch); await providers.refresh() }
    catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="API Provider Management & Telemetry" subtitle="Configure API Setu, VAHAN, e-Challan, Insurance, PUC, Fitness, and FASTag adapters." />
      {error && <ErrorMessage message={error} />}
      <PortalPanel title="Configured Integration Adapters">
        {providers.loading ? <LoadingState /> : (
          <DataTable
            columns={['Provider', 'Category', 'Timeout / Retries', 'Authorized', 'Enabled', 'Action']}
            rows={providers.data || []}
            renderRow={(p) => (
              <>
                <td><strong>{p.name}</strong><small className="cs-cell-sub cs-mono">{p.code}</small></td>
                <td>{titleCase(p.category)}</td>
                <td className="cs-mono">{p.timeoutMs} ms / {p.maxRetries}</td>
                <td><StatusBadge value={p.isAuthorized ? 'approved' : 'pending'} /></td>
                <td><StatusBadge value={p.isEnabled ? 'active' : 'closed'} /></td>
                <td className="cs-table-actions">
                  <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => toggleProvider(p.code, { isEnabled: !p.isEnabled })}>
                    {p.isEnabled ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>

      <PortalPanel title="Recent API Request Logs">
        {logs.loading ? <LoadingState /> : (
          <DataTable
            columns={['Adapter', 'Service', 'Identifier', 'Status', 'HTTP', 'Latency', 'Time']}
            rows={logs.data || []}
            renderRow={(l) => (
              <>
                <td>{l.adapterName}</td>
                <td>{titleCase(l.serviceType)}</td>
                <td className="cs-mono">{l.maskedIdentifier || '—'}</td>
                <td><StatusBadge value={l.status} /></td>
                <td className="cs-mono">{l.httpStatus || '—'}</td>
                <td className="cs-mono">{l.latencyMs ? `${l.latencyMs} ms` : '—'}</td>
                <td>{formatDateTime(l.createdAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminServicesPage() {
  usePageTitle('Services & Pricing Management')
  const services = useApiResource('/admin/services', 'services')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function updateService(key, patch) {
    setError(''); setSuccess('')
    try {
      await api.patch(`/admin/services/${key}`, patch)
      setSuccess(`Updated ${key}.`)
      await services.refresh()
    } catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Service & Pricing Management" subtitle="Control platform service fees, GST %, partner commission rates, and visibility." />
      {error && <ErrorMessage message={error} />}
      {success && <SuccessMessage>{success}</SuccessMessage>}
      <PortalPanel title="Service Catalog">
        {services.loading ? <LoadingState /> : (
          <DataTable
            columns={['Service', 'Category', 'Price (INR)', 'GST %', 'Agent Comm %', 'Status', 'Action']}
            rows={services.data || []}
            renderRow={(s) => (
              <>
                <td><strong>{s.name}</strong><small className="cs-cell-sub cs-mono">{s.key}</small></td>
                <td>{titleCase(s.category)}</td>
                <td className="cs-mono">{rupees(s.priceRupees)}</td>
                <td className="cs-mono">{s.gstPercent}%</td>
                <td className="cs-mono">{s.commissionRatePercent}%</td>
                <td><StatusBadge value={s.isActive ? 'active' : 'closed'} /></td>
                <td className="cs-table-actions">
                  <button
                    type="button"
                    className="cs-btn cs-btn-secondary cs-btn-sm"
                    onClick={() => {
                      const next = window.prompt(`New price (INR) for ${s.name}:`, String(s.priceRupees))
                      if (next !== null && !Number.isNaN(Number(next))) updateService(s.key, { priceRupees: Number(next) })
                    }}
                  >
                    Edit Price
                  </button>
                  <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => updateService(s.key, { isActive: !s.isActive })}>
                    {s.isActive ? 'Pause' : 'Activate'}
                  </button>
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminAgentsPage() {
  usePageTitle('Agent & Partner Management')
  const agents = useApiResource('/admin/agents', 'agents')
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', businessName: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function createAgent(e) {
    e.preventDefault(); setBusy(true); setError(''); setSuccess('')
    try {
      await api.post('/admin/agents', form)
      setForm({ name: '', email: '', phone: '', password: '', businessName: '' })
      setSuccess('Partner agent created and approved.')
      await agents.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }

  async function setApproval(userId, approvalStatus) {
    try { await api.patch(`/admin/agents/${userId}/approval`, { approvalStatus }); await agents.refresh() }
    catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Agent & Business Partner Management" subtitle="Review partner applications, manage commissions, and provision agent accounts." />
      {error && <ErrorMessage message={error} />}
      {success && <SuccessMessage>{success}</SuccessMessage>}
      <PortalPanel title="Create Partner Agent">
        <form className="cs-inline-form" onSubmit={createAgent}>
          <div className="cs-field"><label className="cs-field-label" htmlFor="na-name">Name</label><input id="na-name" className="cs-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div className="cs-field"><label className="cs-field-label" htmlFor="na-biz">Business Name</label><input id="na-biz" className="cs-input" value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} /></div>
          <div className="cs-field"><label className="cs-field-label" htmlFor="na-email">Email</label><input id="na-email" className="cs-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
          <div className="cs-field"><label className="cs-field-label" htmlFor="na-phone">Mobile</label><input id="na-phone" className="cs-input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required /></div>
          <div className="cs-field"><label className="cs-field-label" htmlFor="na-pw">Password (10+)</label><input id="na-pw" className="cs-input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required /></div>
          <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>Create Agent</button>
        </form>
      </PortalPanel>

      <PortalPanel title="Partner Directory">
        {agents.loading ? <LoadingState /> : (
          <DataTable
            columns={['Partner / Business', 'Code', 'Commission', 'Approval', 'Actions']}
            rows={agents.data || []}
            renderRow={(a) => (
              <>
                <td><strong>{a.businessName}</strong><small className="cs-cell-sub">{a.name} · {a.email}</small></td>
                <td className="cs-mono">{a.agentCode}</td>
                <td className="cs-mono">{a.commissionRatePercent}%</td>
                <td><StatusBadge value={a.approvalStatus} /></td>
                <td className="cs-table-actions">
                  {a.approvalStatus !== 'approved' && (
                    <button type="button" className="cs-btn cs-btn-primary cs-btn-sm" onClick={() => setApproval(a._id, 'approved')}>Approve</button>
                  )}
                  {a.approvalStatus === 'approved' && (
                    <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => setApproval(a._id, 'suspended')}>Suspend</button>
                  )}
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminTicketsPage() {
  usePageTitle('Support Tickets')
  const tickets = useApiResource('/support', 'tickets')
  const [error, setError] = useState('')

  async function updateStatus(id, status) {
    try { await api.patch(`/support/${id}/status`, { status }); await tickets.refresh() }
    catch (err) { setError(getErrorMessage(err)) }
  }

  async function reply(id) {
    const msg = window.prompt('Enter reply to customer:')
    if (!msg) return
    try { await api.post(`/support/${id}/reply`, { message: msg }); await tickets.refresh() }
    catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Support Tickets" subtitle="Respond to customer & partner support tickets." />
      {error && <ErrorMessage message={error} />}
      <PortalPanel title="All Tickets">
        {tickets.loading ? <LoadingState /> : (
          <DataTable
            columns={['Ticket No.', 'User', 'Subject', 'Category', 'Status', 'Actions']}
            rows={tickets.data || []}
            renderRow={(t) => (
              <>
                <td className="cs-mono"><strong>{t.ticketNumber}</strong></td>
                <td>{t.user?.name || '—'}<small className="cs-cell-sub">{t.user?.email}</small></td>
                <td>{t.subject}</td>
                <td>{titleCase(t.category)}</td>
                <td><StatusBadge value={t.status} /></td>
                <td className="cs-table-actions">
                  <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => reply(t._id)}>Reply</button>
                  <select className="cs-select" value={t.status} onChange={(e) => updateStatus(t._id, e.target.value)}>
                    {['open', 'in_progress', 'waiting_customer', 'resolved', 'closed'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
                  </select>
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminCasesPage() {
  usePageTitle('Legal Cases Management')
  const cases = useApiResource('/admin/cases?limit=100', 'cases')
  const agents = useApiResource('/admin/agents', 'agents')
  const [error, setError] = useState('')

  async function assign(caseId, agentId) {
    if (!agentId) return
    try { await api.post(`/admin/cases/${caseId}/assign`, { agentId }); await cases.refresh() }
    catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Case Management" subtitle="Assign legal assistance & contestation cases to active agents." />
      {error && <ErrorMessage message={error} />}
      <PortalPanel title="Cases Queue">
        {cases.loading ? <LoadingState /> : (
          <DataTable
            columns={['Case No.', 'Customer', 'Subject', 'Status', 'Assign Agent', 'Updated']}
            rows={cases.data || []}
            renderRow={(c) => (
              <>
                <td><Link className="cs-text-link cs-mono" to={`/admin/cases/${c._id}`}>{c.caseNumber}</Link></td>
                <td>{c.owner?.name || '—'}</td>
                <td>{c.subject}</td>
                <td><StatusBadge value={c.status} /></td>
                <td>
                  <select className="cs-select" value={c.assignedAgent?._id || ''} onChange={(e) => assign(c._id, e.target.value)}>
                    <option value="">Unassigned</option>
                    {(agents.data || []).filter((a) => a.isActive).map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                  </select>
                </td>
                <td>{formatDate(c.updatedAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminLeadsPage() {
  usePageTitle('Enquiries & Leads')
  const leads = useApiResource('/admin/leads?limit=100', 'leads')
  const agents = useApiResource('/admin/agents', 'agents')
  const [error, setError] = useState('')

  async function patch(id, body) {
    try { await api.patch(`/admin/leads/${id}`, body); await leads.refresh() } catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Enquiries & Leads" subtitle="Assign incoming public contact and challan enquiries." />
      {error && <ErrorMessage message={error} />}
      <PortalPanel title="Lead Pipeline">
        {leads.loading ? <LoadingState /> : (
          <DataTable
            columns={['Contact', 'Mobile', 'Vehicle / Challan', 'Status', 'Assign']}
            rows={leads.data || []}
            renderRow={(l) => (
              <>
                <td><strong>{l.name}</strong><small className="cs-cell-sub">{l.subject}</small></td>
                <td>{l.mobile}</td>
                <td className="cs-mono">{l.vehicleNumber || l.challanNumber || '—'}</td>
                <td>
                  <select className="cs-select" value={l.status} onChange={(e) => patch(l._id, { status: e.target.value })}>
                    {['new', 'contacted', 'under_review', 'resolved', 'closed'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
                  </select>
                </td>
                <td>
                  <select className="cs-select" value={l.assignedAgent?._id || ''} onChange={(e) => patch(l._id, { agentId: e.target.value || null })}>
                    <option value="">Unassigned</option>
                    {(agents.data || []).filter((a) => a.isActive).map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
                  </select>
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminReportsPage() {
  usePageTitle('Reports & Analytics')
  const [months, setMonths] = useState('12')
  const reports = useApiResource(`/admin/reports?months=${months}`, null)

  async function exportCsv(type) {
    const res = await api.get(`/admin/reports/export?type=${type}`, { responseType: 'blob' })
    const url = URL.createObjectURL(res.data)
    const a = document.createElement('a'); a.href = url; a.download = `chalanseva-${type}.csv`; a.click(); URL.revokeObjectURL(url)
  }

  return (
    <>
      <PortalHeading
        title="Reports & Analytics"
        subtitle="Revenue, search volume, and case activity with instant CSV exports."
        action={
          <div className="cs-table-actions">
            <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => exportCsv('payments')}><ArrowDownToLine size={14} /> Export Payments</button>
            <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => exportCsv('searches')}><ArrowDownToLine size={14} /> Export Searches</button>
            <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => exportCsv('users')}><ArrowDownToLine size={14} /> Export Users</button>
          </div>
        }
      />
      <div className="cs-toolbar">
        <select className="cs-select" value={months} onChange={(e) => setMonths(e.target.value)}>
          {['3', '6', '12', '24'].map((m) => <option key={m} value={m}>Last {m} months</option>)}
        </select>
      </div>
      {reports.loading ? <LoadingState /> : (
        <div className="cs-portal-two-col">
          <PortalPanel title="Verified Revenue by Month">
            <DataTable
              columns={['Month / Status', 'Count', 'Revenue']}
              rows={reports.data?.payments || []}
              renderRow={(r) => (
                <>
                  <td>{r._id.month}/{r._id.year} · {titleCase(r._id.status)}</td>
                  <td className="cs-mono">{r.count}</td>
                  <td className="cs-mono">{money(r.revenuePaisa)}</td>
                </>
              )}
            />
          </PortalPanel>
          <PortalPanel title="Searches by Module">
            <DataTable
              columns={['Service Type', 'Status', 'Total Queries']}
              rows={reports.data?.searches || []}
              renderRow={(r) => (
                <>
                  <td>{titleCase(r._id.serviceType)}</td>
                  <td><StatusBadge value={r._id.status} /></td>
                  <td className="cs-mono">{r.count}</td>
                </>
              )}
            />
          </PortalPanel>
        </div>
      )}
    </>
  )
}

export function AdminContentPage() {
  usePageTitle('Website Content Management')
  const content = useApiResource('/admin/content', 'items')
  const [form, setForm] = useState({ key: 'hero_announcement', section: 'announcement', title: '', subtitle: '', body: '', isActive: true })
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function save(e) {
    e.preventDefault(); setMsg(''); setErr('')
    try {
      await api.put(`/admin/content/${form.key}`, form)
      setMsg('Website content updated.')
      await content.refresh()
    } catch (error) { setErr(getErrorMessage(error)) }
  }

  return (
    <>
      <PortalHeading title="Website Content Management" subtitle="Manage dynamic announcements, notices, and banner copy." />
      {err && <ErrorMessage message={err} />}
      {msg && <SuccessMessage>{msg}</SuccessMessage>}
      <PortalPanel title="Create / Update Content Block">
        <form className="cs-form-stack cs-narrow-panel" onSubmit={save}>
          <div className="cs-form-row">
            <div className="cs-field"><label className="cs-field-label" htmlFor="cms-key">Key</label><input id="cms-key" className="cs-input cs-mono" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} /></div>
            <div className="cs-field"><label className="cs-field-label" htmlFor="cms-sec">Section</label><select id="cms-sec" className="cs-select" value={form.section} onChange={(e) => setForm({ ...form, section: e.target.value })}><option value="announcement">Announcement</option><option value="banner">Banner</option><option value="legal_notice">Legal Notice</option><option value="rto_tip">RTO Tip</option></select></div>
          </div>
          <div className="cs-field"><label className="cs-field-label" htmlFor="cms-title">Title</label><input id="cms-title" className="cs-input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
          <div className="cs-field"><label className="cs-field-label" htmlFor="cms-body">Body</label><textarea id="cms-body" className="cs-textarea" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /></div>
          <button type="submit" className="cs-btn cs-btn-primary">Save Content</button>
        </form>
      </PortalPanel>
      <PortalPanel title="Published Content Blocks">
        {content.loading ? <LoadingState /> : (
          <DataTable
            columns={['Key', 'Section', 'Title', 'Active', 'Updated']}
            rows={content.data || []}
            renderRow={(c) => (
              <>
                <td className="cs-mono">{c.key}</td>
                <td>{titleCase(c.section)}</td>
                <td>{c.title}</td>
                <td><StatusBadge value={c.isActive ? 'active' : 'closed'} /></td>
                <td>{formatDate(c.updatedAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminAuditPage() {
  usePageTitle('Audit Logs')
  const audit = useApiResource('/admin/audit?limit=100', 'logs')
  return (
    <>
      <PortalHeading title="Security & Operational Audit Logs" subtitle="Immutable trail of authentication, admin changes, payment verifications, and data access." />
      <PortalPanel title="Audit Trail">
        {audit.loading ? <LoadingState /> : (
          <DataTable
            columns={['Timestamp', 'Request ID', 'Actor', 'Action', 'Entity']}
            rows={audit.data || []}
            renderRow={(a) => (
              <>
                <td>{formatDateTime(a.createdAt)}</td>
                <td className="cs-mono">{a.requestId ? a.requestId.slice(0, 8) : '—'}</td>
                <td>{a.actor?.name || 'System'}<small className="cs-cell-sub">{a.actor?.role}</small></td>
                <td className="cs-mono">{a.action}</td>
                <td>{a.entityType} {a.entityId ? `· ${String(a.entityId).slice(-6)}` : ''}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AdminSettingsPage() {
  usePageTitle('System Settings')
  const settings = useApiResource('/admin/settings', 'settings')
  const [form, setForm] = useState({ key: 'default_agent_commission_percent', value: '12', category: 'agents', description: '' })
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function save(e) {
    e.preventDefault(); setMsg(''); setErr('')
    try {
      await api.put(`/admin/settings/${form.key}`, form)
      setMsg(`Setting ${form.key} updated.`)
      await settings.refresh()
    } catch (error) { setErr(getErrorMessage(error)) }
  }

  return (
    <>
      <PortalHeading title="System Settings" subtitle="Configure global platform parameters and default commission rules." />
      {err && <ErrorMessage message={err} />}
      {msg && <SuccessMessage>{msg}</SuccessMessage>}
      <PortalPanel title="Update Setting">
        <form className="cs-inline-form" onSubmit={save}>
          <div className="cs-field"><label className="cs-field-label" htmlFor="st-key">Key</label><input id="st-key" className="cs-input cs-mono" value={form.key} onChange={(e) => setForm({ ...form, key: e.target.value })} /></div>
          <div className="cs-field"><label className="cs-field-label" htmlFor="st-val">Value</label><input id="st-val" className="cs-input" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
          <button type="submit" className="cs-btn cs-btn-primary"><ShieldCheck size={15} /> Save Setting</button>
        </form>
      </PortalPanel>
      <PortalPanel title="Current Settings">
        {settings.loading ? <LoadingState /> : (
          <DataTable
            columns={['Key', 'Category', 'Value', 'Description', 'Updated']}
            rows={settings.data || []}
            renderRow={(s) => (
              <>
                <td className="cs-mono"><strong>{s.key}</strong></td>
                <td>{titleCase(s.category)}</td>
                <td className="cs-mono">{String(s.value)}</td>
                <td>{s.description || '—'}</td>
                <td>{formatDate(s.updatedAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

