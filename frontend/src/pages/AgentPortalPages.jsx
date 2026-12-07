import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowDownToLine, Briefcase, ClipboardList, Layers, Search, ShieldAlert, Users, Wallet } from 'lucide-react'
import ChallanForm from '../components/ChallanForm'
import { ErrorMessage, LoadingState, StatCard, StatusBadge, SuccessMessage } from '../components/Feedback'
import { usePublicConfig } from '../context/ConfigContext'
import { useApiResource } from '../hooks/useApiResource'
import { usePageTitle } from '../hooks/usePageTitle'
import api, { getErrorMessage } from '../services/api'
import { INDIAN_STATES } from '../utils/constants'
import { formatDate, formatDateTime, money, rupees, titleCase } from '../utils/formatters'
import { DataTable, PortalHeading, PortalPanel, QuickLinks } from './CustomerPortalPages'

function ApprovalBanner({ status }) {
  if (!status || status === 'approved') return null
  return (
    <div className="cs-notice cs-notice-warning">
      <ShieldAlert size={18} />
      <span>
        Your Business Partner application status is <strong>{titleCase(status)}</strong>. Partner customer directories, service orders, and wallet payouts unlock immediately after admin approval.
      </span>
    </div>
  )
}

export function AgentDashboardPage() {
  usePageTitle('Business Partner Overview')
  const overview = useApiResource('/agent/overview', null)
  const cases = useApiResource('/cases', 'cases')
  const d = overview.data || {}

  return (
    <>
      <PortalHeading
        title={d.businessName || 'Partner Support Desk'}
        subtitle={d.agentCode ? `Partner Code: ${d.agentCode} · Commission Tier: ${d.commissionRatePercent}%` : 'Manage isolated customer portfolios, service orders, and partner earnings.'}
      />
      <ApprovalBanner status={d.approvalStatus} />
      {overview.error && <ErrorMessage message={overview.error} onRetry={overview.refresh} />}

      {overview.loading ? <LoadingState label="Loading partner metrics…" /> : (
        <div className="cs-kpi-grid">
          <StatCard label="Partner Customers" value={d.customerCount ?? 0} icon={Users} />
          <StatCard label="Service Orders" value={d.orderCount ?? 0} icon={Layers} />
          <StatCard label="Wallet Balance" value={money(d.walletBalancePaisa)} icon={Wallet} tone="green" />
          <StatCard label="Assigned Cases" value={d.assignedCases ?? 0} helper={`${d.assignedLeads ?? 0} enquiries`} icon={ClipboardList} tone="amber" />
        </div>
      )}

      <PortalPanel title="Partner Operations">
        <QuickLinks items={[
          { icon: Search, title: 'Vehicle & Challan Search', body: 'Run authorized lookups for customers', to: '/agent/search' },
          { icon: Users, title: 'Customer Directory', body: 'Manage isolated client vehicles & contacts', to: '/agent/customers' },
          { icon: Layers, title: 'Service Orders', body: 'Create & track customer service orders', to: '/agent/orders' },
          { icon: Wallet, title: 'Wallet & Commissions', body: 'Review payouts and earned commissions', to: '/agent/wallet' },
        ]} />
      </PortalPanel>

      <PortalPanel title="Recent Assigned Cases" action={<Link className="cs-text-link" to="/agent/cases">View All</Link>}>
        {cases.loading ? <LoadingState /> : (
          <DataTable
            columns={['Reference', 'Customer', 'Subject', 'Status', 'Updated']}
            rows={(cases.data || []).slice(0, 6)}
            renderRow={(item) => (
              <>
                <td><Link className="cs-text-link cs-mono" to={`/agent/cases/${item._id}`}>{item.caseNumber}</Link></td>
                <td>{item.owner?.name || '—'}</td>
                <td>{item.subject}</td>
                <td><StatusBadge value={item.status} /></td>
                <td>{formatDate(item.updatedAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AgentSearchPage() {
  usePageTitle('Partner Lookup')
  const searches = useApiResource('/agent/searches', 'searches')
  return (
    <>
      <PortalHeading title="Partner Vehicle & Challan Lookup" subtitle="Authorized queries executed from your partner desk are logged for auditing." />
      <div className="cs-portal-two-col">
        <ChallanForm />
        <PortalPanel title="Recent Partner Searches">
          {searches.error && <ErrorMessage message={searches.error} />}
          {searches.loading ? <LoadingState /> : (
            <DataTable
              columns={['Type', 'Identifier', 'Status', 'When']}
              rows={(searches.data || []).slice(0, 10)}
              renderRow={(s) => (
                <>
                  <td>{titleCase(s.serviceType)}</td>
                  <td className="cs-mono"><strong>{s.query}</strong></td>
                  <td><StatusBadge value={s.status} /></td>
                  <td>{formatDateTime(s.createdAt)}</td>
                </>
              )}
            />
          )}
        </PortalPanel>
      </div>
    </>
  )
}

export function AgentCustomersPage() {
  usePageTitle('Partner Customers')
  const customers = useApiResource('/agent/customers', 'customers')
  const [form, setForm] = useState({ name: '', phone: '', email: '', city: '', state: '', vehicles: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function addCustomer(e) {
    e.preventDefault()
    setError(''); setSuccess('')
    if (form.name.trim().length < 2) return setError('Enter customer name.')
    if (!/^\+?[0-9\s()-]{10,20}$/.test(form.phone.trim())) return setError('Enter valid mobile number.')
    setBusy(true)
    try {
      await api.post('/agent/customers', form)
      setForm({ name: '', phone: '', email: '', city: '', state: '', vehicles: '' })
      setSuccess('Customer added to your isolated partner directory.')
      await customers.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }

  async function remove(item) {
    if (!window.confirm(`Delete ${item.name}?`)) return
    try { await api.delete(`/agent/customers/${item._id}`); await customers.refresh() } catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Customer Management" subtitle="Isolated business client directory—only visible to your partner account." />
      {customers.error && <ErrorMessage message={customers.error} />}
      <PortalPanel title="Add Customer">
        <form className="cs-form-stack" onSubmit={addCustomer} noValidate>
          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ac-name">Customer Name</label>
              <input id="ac-name" className="cs-input" value={form.name} onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))} />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ac-phone">Mobile Number</label>
              <input id="ac-phone" className="cs-input" value={form.phone} onChange={(e) => setForm((c) => ({ ...c, phone: e.target.value }))} />
            </div>
          </div>
          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ac-veh">Vehicle Numbers (comma separated)</label>
              <input id="ac-veh" className="cs-input cs-mono" value={form.vehicles} onChange={(e) => setForm((c) => ({ ...c, vehicles: e.target.value.toUpperCase() }))} placeholder="MH12AB1234, MH14CD5678" />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ac-state">State</label>
              <select id="ac-state" className="cs-select" value={form.state} onChange={(e) => setForm((c) => ({ ...c, state: e.target.value }))}>
                <option value="">Select state</option>
                {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          {error && <ErrorMessage message={error} />}
          {success && <SuccessMessage>{success}</SuccessMessage>}
          <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save Customer'}</button>
        </form>
      </PortalPanel>

      <PortalPanel title="Isolated Customer List">
        {customers.loading ? <LoadingState /> : (
          <DataTable
            columns={['Customer', 'Mobile', 'Vehicles', 'Location', 'Actions']}
            rows={customers.data || []}
            renderRow={(c) => (
              <>
                <td><strong>{c.name}</strong><small className="cs-cell-sub">{c.email || '—'}</small></td>
                <td>{c.phone}</td>
                <td className="cs-mono">{c.vehicles?.join(', ') || '—'}</td>
                <td>{[c.city, c.state].filter(Boolean).join(', ') || '—'}</td>
                <td><button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => remove(c)}>Remove</button></td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AgentOrdersPage() {
  usePageTitle('Partner Service Orders')
  const config = usePublicConfig()
  const orders = useApiResource('/agent/orders', 'orders')
  const customers = useApiResource('/agent/customers', 'customers')
  const [form, setForm] = useState({ serviceKey: 'rc_verification', customerId: '', vehicleNumber: '', challanNumber: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError(''); setSuccess(''); setBusy(true)
    try {
      const { data } = await api.post('/agent/orders', form)
      setForm({ serviceKey: 'rc_verification', customerId: '', vehicleNumber: '', challanNumber: '' })
      setSuccess(`Partner order ${data.order.orderNumber} created.`)
      await orders.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }

  async function downloadReceipt(paymentId, receipt) {
    try {
      const res = await api.get(`/payments/${paymentId}/receipt?format=html`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a'); a.href = url; a.download = `${receipt}.html`; a.click(); URL.revokeObjectURL(url)
    } catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Partner Service Orders & Receipts" subtitle="Create service orders for your customers and download customer receipts." />
      {orders.error && <ErrorMessage message={orders.error} />}
      <PortalPanel title="Create Customer Service Order">
        <form className="cs-form-stack" onSubmit={submit}>
          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ao-svc">Service</label>
              <select id="ao-svc" className="cs-select" value={form.serviceKey} onChange={(e) => setForm((c) => ({ ...c, serviceKey: e.target.value }))}>
                {(config.services || []).map((s) => (
                  <option key={s.key} value={s.key}>{s.name} ({rupees(s.priceRupees)})</option>
                ))}
              </select>
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ao-cust">Partner Customer <span className="cs-optional">(optional)</span></label>
              <select id="ao-cust" className="cs-select" value={form.customerId} onChange={(e) => setForm((c) => ({ ...c, customerId: e.target.value }))}>
                <option value="">Walk-in / Self</option>
                {(customers.data || []).map((c) => <option key={c._id} value={c._id}>{c.name} ({c.phone})</option>)}
              </select>
            </div>
          </div>
          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ao-veh">Vehicle Number</label>
              <input id="ao-veh" className="cs-input cs-mono" value={form.vehicleNumber} onChange={(e) => setForm((c) => ({ ...c, vehicleNumber: e.target.value.toUpperCase() }))} placeholder="MH12AB1234" />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ao-chal">Challan Ref <span className="cs-optional">(optional)</span></label>
              <input id="ao-chal" className="cs-input cs-mono" value={form.challanNumber} onChange={(e) => setForm((c) => ({ ...c, challanNumber: e.target.value }))} />
            </div>
          </div>
          {error && <ErrorMessage message={error} />}
          {success && <SuccessMessage>{success}</SuccessMessage>}
          <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Create Partner Order'}</button>
        </form>
      </PortalPanel>

      <PortalPanel title="Order Ledger">
        {orders.loading ? <LoadingState /> : (
          <DataTable
            columns={['Order No.', 'Customer', 'Service', 'Vehicle', 'Total', 'Status', 'Receipt']}
            rows={orders.data || []}
            renderRow={(o) => (
              <>
                <td className="cs-mono"><strong>{o.orderNumber}</strong></td>
                <td>{o.agentCustomer?.name || 'Walk-in'}</td>
                <td>{o.serviceName}</td>
                <td className="cs-mono">{o.vehicleNumber || '—'}</td>
                <td className="cs-mono">{money(o.totalPaisa)}</td>
                <td><StatusBadge value={o.status} /></td>
                <td>
                  {o.payment?._id ? (
                    <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => downloadReceipt(o.payment._id, o.payment.receipt)}>
                      Download
                    </button>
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

export function AgentWalletPage() {
  usePageTitle('Wallet & Commissions')
  const wallet = useApiResource('/agent/wallet', 'wallet')
  const commissions = useApiResource('/agent/commissions', 'commissions')
  const [amountRupees, setAmountRupees] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function requestPayout(e) {
    e.preventDefault()
    setError(''); setSuccess(''); setBusy(true)
    try {
      const { data } = await api.post('/agent/wallet/payout-request', { amountRupees: Number(amountRupees) })
      setAmountRupees('')
      setSuccess(`Payout request ${data.referenceId} submitted.`)
      await wallet.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }

  const w = wallet.data || {}

  return (
    <>
      <PortalHeading title="Commission & Wallet Ledger" subtitle="Track earned partner commissions and withdraw available funds." />
      {(wallet.error || commissions.error) && <ErrorMessage message={wallet.error || commissions.error} />}
      <div className="cs-kpi-grid">
        <StatCard label="Available Balance" value={money(w.availableBalancePaisa)} icon={Wallet} tone="green" />
        <StatCard label="Pending Payouts" value={money(w.pendingBalancePaisa)} icon={Layers} tone="amber" />
        <StatCard label="Total Earned" value={money(w.totalEarnedPaisa)} icon={Briefcase} />
        <StatCard label="Total Withdrawn" value={money(w.totalWithdrawnPaisa)} icon={Wallet} />
      </div>

      <PortalPanel title="Request Payout">
        <form className="cs-inline-form" onSubmit={requestPayout}>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="payout-amt">Amount (INR, min ₹100)</label>
            <input id="payout-amt" className="cs-input cs-mono" type="number" min="100" value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} />
          </div>
          <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>Request Payout</button>
        </form>
        {error && <ErrorMessage message={error} />}
        {success && <SuccessMessage>{success}</SuccessMessage>}
      </PortalPanel>

      <PortalPanel title="Commission History">
        {commissions.loading ? <LoadingState /> : (
          <DataTable
            columns={['Order', 'Gross', 'Rate', 'Commission', 'Status', 'Date']}
            rows={commissions.data || []}
            renderRow={(c) => (
              <>
                <td className="cs-mono">{c.serviceOrder?.orderNumber || '—'}</td>
                <td className="cs-mono">{money(c.grossAmountPaisa)}</td>
                <td>{c.commissionRatePercent}%</td>
                <td className="cs-mono"><strong>{money(c.commissionAmountPaisa)}</strong></td>
                <td><StatusBadge value={c.status} /></td>
                <td>{formatDate(c.createdAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AgentCasesPage() {
  usePageTitle('Assigned Cases')
  const resource = useApiResource('/cases', 'cases')
  return (
    <>
      <PortalHeading title="Assigned Cases" subtitle="Customer assistance cases assigned by CHALAN SEVA.org Operations." />
      <PortalPanel title="Case Queue">
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Reference', 'Customer', 'Subject', 'Type', 'Status', 'Updated']}
            rows={resource.data || []}
            renderRow={(item) => (
              <>
                <td><Link className="cs-text-link cs-mono" to={`/agent/cases/${item._id}`}>{item.caseNumber}</Link></td>
                <td>{item.owner?.name || '—'}</td>
                <td>{item.subject}</td>
                <td>{titleCase(item.type)}</td>
                <td><StatusBadge value={item.status} /></td>
                <td>{formatDate(item.updatedAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function AgentLeadsPage() {
  usePageTitle('Assigned Enquiries')
  const resource = useApiResource('/agent/leads', 'leads')
  const [error, setError] = useState('')

  async function updateStatus(id, status) {
    try { await api.patch(`/agent/leads/${id}`, { status }); await resource.refresh() } catch (err) { setError(getErrorMessage(err)) }
  }

  async function download(id, fileName) {
    try {
      const res = await api.get(`/agent/leads/${id}/attachment`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a'); a.href = url; a.download = fileName || 'attachment'; a.click(); URL.revokeObjectURL(url)
    } catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Assigned Enquiries" subtitle="Update assigned contact enquiries." />
      {(error || resource.error) && <ErrorMessage message={error || resource.error} />}
      <PortalPanel title="Enquiries">
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Customer', 'Mobile', 'Vehicle / Challan', 'Status', 'Attachment', 'Update']}
            rows={resource.data || []}
            renderRow={(l) => (
              <>
                <td><strong>{l.name}</strong><small className="cs-cell-sub">{l.email || '—'}</small></td>
                <td>{l.mobile}</td>
                <td className="cs-mono">{l.vehicleNumber || l.challanNumber || '—'}</td>
                <td><StatusBadge value={l.status} /></td>
                <td>
                  {l.attachment?.originalName ? (
                    <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => download(l._id, l.attachment.originalName)}>
                      <ArrowDownToLine size={14} /> File
                    </button>
                  ) : '—'}
                </td>
                <td>
                  <select className="cs-select" value={l.status} onChange={(e) => updateStatus(l._id, e.target.value)} aria-label={`Status for ${l.name}`}>
                    {['new', 'contacted', 'under_review', 'resolved', 'closed'].map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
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

export function AgentReportsPage() {
  usePageTitle('Partner Reports')
  const reports = useApiResource('/agent/reports', null)
  return (
    <>
      <PortalHeading title="Partner Reports" subtitle="Order volume and commission trends across your business desk." />
      {reports.error && <ErrorMessage message={reports.error} />}
      {reports.loading ? <LoadingState /> : (
        <div className="cs-portal-two-col">
          <PortalPanel title="Orders by Service">
            <DataTable
              columns={['Service', 'Orders', 'Gross Volume']}
              rows={reports.data?.ordersByService || []}
              renderRow={(r) => (
                <>
                  <td>{titleCase(r._id)}</td>
                  <td className="cs-mono">{r.count}</td>
                  <td className="cs-mono">{money(r.volumePaisa)}</td>
                </>
              )}
            />
          </PortalPanel>
          <PortalPanel title="Monthly Commissions">
            <DataTable
              columns={['Month', 'Orders', 'Commission']}
              rows={reports.data?.monthlyEarnings || []}
              renderRow={(r) => (
                <>
                  <td className="cs-mono">{r._id.month}/{r._id.year}</td>
                  <td className="cs-mono">{r.count}</td>
                  <td className="cs-mono">{money(r.commissionPaisa)}</td>
                </>
              )}
            />
          </PortalPanel>
        </div>
      )}
    </>
  )
}

export function AgentProfilePage() {
  usePageTitle('Partner Profile')
  const profile = useApiResource('/agent/profile', null)
  const [form, setForm] = useState(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const a = form || profile.data?.agent || {}

  async function save(e) {
    e.preventDefault()
    setMsg(''); setErr('')
    try {
      await api.patch('/agent/profile', {
        businessName: a.businessName,
        gstNumber: a.gstNumber,
        city: a.city,
        state: a.state,
        address: a.address,
      })
      setMsg('Business partner profile saved.')
      await profile.refresh()
    } catch (error) { setErr(getErrorMessage(error)) }
  }

  return (
    <>
      <PortalHeading title="Partner Profile" subtitle="Business metadata and compliance information." />
      {err && <ErrorMessage message={err} />}
      {msg && <SuccessMessage>{msg}</SuccessMessage>}
      {profile.loading ? <LoadingState /> : (
        <PortalPanel title="Business Details">
          <dl className="cs-detail-list">
            <div className="cs-detail-row"><dt>Partner Code</dt><dd className="cs-mono">{profile.data?.agent?.agentCode}</dd></div>
            <div className="cs-detail-row"><dt>Approval Status</dt><dd><StatusBadge value={profile.data?.agent?.approvalStatus} /></dd></div>
            <div className="cs-detail-row"><dt>Commission Rate</dt><dd className="cs-mono">{profile.data?.agent?.commissionRatePercent}%</dd></div>
          </dl>
          <form className="cs-form-stack cs-narrow-panel" onSubmit={save}>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ap-biz">Business Name</label>
              <input id="ap-biz" className="cs-input" value={a.businessName || ''} onChange={(e) => setForm({ ...a, businessName: e.target.value })} />
            </div>
            <div className="cs-form-row">
              <div className="cs-field">
                <label className="cs-field-label" htmlFor="ap-city">City</label>
                <input id="ap-city" className="cs-input" value={a.city || ''} onChange={(e) => setForm({ ...a, city: e.target.value })} />
              </div>
              <div className="cs-field">
                <label className="cs-field-label" htmlFor="ap-state">State</label>
                <input id="ap-state" className="cs-input" value={a.state || ''} onChange={(e) => setForm({ ...a, state: e.target.value })} />
              </div>
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="ap-gst">GST Number</label>
              <input id="ap-gst" className="cs-input cs-mono" value={a.gstNumber || ''} onChange={(e) => setForm({ ...a, gstNumber: e.target.value.toUpperCase() })} />
            </div>
            <button type="submit" className="cs-btn cs-btn-primary">Save Business Profile</button>
          </form>
        </PortalPanel>
      )}
    </>
  )
}

