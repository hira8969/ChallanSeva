import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowDownToLine, ArrowRight, CarFront, Check, ClipboardList, CreditCard,
  History, LifeBuoy, ReceiptText, Search, WalletCards,
} from 'lucide-react'
import CaseForm from '../components/CaseForm'
import { EmptyState, ErrorMessage, LoadingState, StatCard, StatusBadge, SuccessMessage } from '../components/Feedback'
import { useAuth } from '../context/AuthContext'
import { usePublicConfig } from '../context/ConfigContext'
import { useApiResource } from '../hooks/useApiResource'
import { usePageTitle } from '../hooks/usePageTitle'
import api, { getErrorMessage } from '../services/api'
import { INDIAN_STATES } from '../utils/constants'
import { formatDate, formatDateTime, money, normalizeRegNo, rupees, titleCase } from '../utils/formatters'
import './PortalPages.css'

export function PortalHeading({ title, subtitle, action }) {
  return (
    <div className="cs-portal-head">
      <div>
        <h1>{title}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {action}
    </div>
  )
}

export function PortalPanel({ title, action, children }) {
  return (
    <section className="cs-portal-panel">
      <div className="cs-portal-panel-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

export function DataTable({ columns, rows, emptyTitle = 'Nothing here yet', emptyBody = 'Records appear here when available.', renderRow }) {
  if (!rows?.length) return <EmptyState title={emptyTitle} body={emptyBody} />
  return (
    <div className="cs-table-wrap">
      <table className="cs-table">
        <thead>
          <tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => <tr key={row._id || row.id || idx}>{renderRow(row)}</tr>)}
        </tbody>
      </table>
    </div>
  )
}

export function QuickLinks({ items }) {
  return (
    <div className="cs-quick-action-grid">
      {items.map(({ icon: Icon, title, body, to }) => (
        <Link className="cs-quick-action-card" key={to} to={to}>
          <span className="cs-quick-action-icon"><Icon size={18} /></span>
          <span className="cs-quick-action-body">
            <strong>{title}</strong>
            <small>{body}</small>
          </span>
          <ArrowRight size={15} />
        </Link>
      ))}
    </div>
  )
}

export function CustomerDashboardPage() {
  usePageTitle('Customer Dashboard')
  const vehicles = useApiResource('/vehicles', 'vehicles')
  const challans = useApiResource('/challans', 'challans')
  const cases = useApiResource('/cases', 'cases')
  const payments = useApiResource('/payments', 'payments')

  const pendingChallans = (challans.data || []).filter((c) => c.status === 'pending').length
  const openCases = (cases.data || []).filter((c) => !['resolved', 'rejected', 'closed'].includes(c.status)).length
  const totalPaid = (payments.data || []).filter((p) => p.status === 'captured').reduce((sum, p) => sum + p.amountPaisa, 0)
  const loading = vehicles.loading || challans.loading || cases.loading || payments.loading

  return (
    <>
      <PortalHeading title="My Vehicle & Challan Hub" subtitle="Manage your saved garage, search history, challan cases, and verified receipts." />
      {loading ? <LoadingState label="Loading account overview…" /> : (
        <div className="cs-kpi-grid">
          <StatCard label="Saved Vehicles" value={vehicles.data?.length || 0} icon={CarFront} />
          <StatCard label="Pending Challans" value={pendingChallans} icon={ReceiptText} tone="red" />
          <StatCard label="Open Cases" value={openCases} icon={ClipboardList} tone="amber" />
          <StatCard label="Verified Payments" value={money(totalPaid)} icon={WalletCards} tone="green" />
        </div>
      )}

      <PortalPanel title="Quick Actions">
        <QuickLinks items={[
          { icon: Search, title: 'Check Vehicle / Challan', body: 'Search live RC, tax, or traffic challans', to: '/check-challan' },
          { icon: CarFront, title: 'Manage My Garage', body: 'Add vehicles and check validity dates', to: '/customer/vehicles' },
          { icon: History, title: 'Search History', body: 'Review your previous lookup activity', to: '/customer/searches' },
          { icon: CreditCard, title: 'Service Orders & Receipts', body: 'Pay for assistance or download receipts', to: '/customer/payments' },
        ]} />
      </PortalPanel>

      <PortalPanel title="Recent Assistance Requests" action={<Link to="/customer/cases" className="cs-text-link">All Requests</Link>}>
        {cases.loading ? <LoadingState /> : (
          <DataTable
            columns={['Reference', 'Subject', 'Status', 'Updated']}
            rows={(cases.data || []).slice(0, 5)}
            emptyTitle="No assistance requests yet"
            emptyBody="Open a legal or challan dispute request when you need dedicated support."
            renderRow={(item) => (
              <>
                <td><Link className="cs-text-link cs-mono" to={`/customer/cases/${item._id}`}>{item.caseNumber}</Link></td>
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

export function VehiclesPage() {
  usePageTitle('Saved Vehicles')
  const vehicles = useApiResource('/vehicles', 'vehicles')
  const [form, setForm] = useState({ registrationNumber: '', nickname: '', state: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function addVehicle(e) {
    e.preventDefault()
    setError('')
    setSuccess('')
    const reg = normalizeRegNo(form.registrationNumber)
    if (!/^[A-Z0-9]{5,20}$/.test(reg)) return setError('Enter a valid vehicle registration number.')
    setBusy(true)
    try {
      await api.post('/vehicles', { ...form, registrationNumber: reg })
      setForm({ registrationNumber: '', nickname: '', state: '' })
      setSuccess('Vehicle saved to your garage.')
      await vehicles.refresh()
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  async function removeVehicle(item) {
    if (!window.confirm(`Remove ${item.registrationNumber} from your garage?`)) return
    try {
      await api.delete(`/vehicles/${item._id}`)
      await vehicles.refresh()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  return (
    <>
      <PortalHeading title="Saved Vehicles (My Garage)" subtitle="Store your vehicles for quick RC, challan, PUC, and insurance checks." />
      <PortalPanel title="Add a Vehicle">
        <form className="cs-inline-form" onSubmit={addVehicle} noValidate>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="v-reg">Registration Number</label>
            <input id="v-reg" className="cs-input cs-mono" value={form.registrationNumber} onChange={(e) => setForm((c) => ({ ...c, registrationNumber: e.target.value.toUpperCase() }))} placeholder="MH12AB1234" />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="v-nick">Nickname</label>
            <input id="v-nick" className="cs-input" value={form.nickname} onChange={(e) => setForm((c) => ({ ...c, nickname: e.target.value }))} placeholder="Family SUV" />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="v-state">State</label>
            <select id="v-state" className="cs-select" value={form.state} onChange={(e) => setForm((c) => ({ ...c, state: e.target.value }))}>
              <option value="">Select state</option>
              {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>
            {busy ? 'Saving…' : 'Save Vehicle'}
          </button>
        </form>
        {error && <ErrorMessage message={error} />}
        {success && <SuccessMessage>{success}</SuccessMessage>}
      </PortalPanel>

      <PortalPanel title="My Saved Vehicles">
        {vehicles.loading ? <LoadingState /> : (
          <DataTable
            columns={['Registration', 'Nickname', 'State', 'Added', 'Actions']}
            rows={vehicles.data || []}
            emptyTitle="No saved vehicles"
            emptyBody="Add your car or bike above to access one-click checks."
            renderRow={(item) => (
              <>
                <td><strong className="cs-mono">{item.registrationNumber}</strong></td>
                <td>{item.nickname || '—'}</td>
                <td>{item.state || '—'}</td>
                <td>{formatDate(item.createdAt)}</td>
                <td className="cs-table-actions">
                  <Link className="cs-btn cs-btn-secondary cs-btn-sm" to="/vehicle-information" state={{ prefill: item.registrationNumber }}>RC Info</Link>
                  <Link className="cs-btn cs-btn-primary cs-btn-sm" to="/check-challan" state={{ prefill: item.registrationNumber }}>Challans</Link>
                  <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => removeVehicle(item)}>Remove</button>
                </td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function CustomerSearchHistoryPage() {
  usePageTitle('Search History')
  const history = useApiResource('/vehicle-services/history', 'searches')
  return (
    <>
      <PortalHeading title="Vehicle & Challan Search History" subtitle="Audit log of authorized lookups initiated from your account." />
      <PortalPanel title="Recent Queries">
        {history.error && <ErrorMessage message={history.error} onRetry={history.refresh} />}
        {history.loading ? <LoadingState /> : (
          <DataTable
            columns={['Service', 'Identifier', 'Phone', 'Active Challans', 'Insurance', 'Status', 'Timestamp']}
            rows={history.data || []}
            emptyTitle="No search history yet"
            emptyBody="Your vehicle RC, tax, insurance, and challan lookups will appear here."
            renderRow={(item) => (
              <>
                <td>{titleCase(item.serviceType)}</td>
                <td className="cs-mono"><strong>{item.query}</strong></td>
                <td className="cs-mono">{item.phone || '—'}</td>
                <td>{item.activeChallanCount !== undefined ? `${item.activeChallanCount} (${item.challanStatus || 'Checked'})` : (item.challanStatus || '—')}</td>
                <td>{item.insuranceStatus || '—'}{item.insuranceValidUpto ? ` (${formatDate(item.insuranceValidUpto)})` : ''}</td>
                <td><StatusBadge value={item.status} /></td>
                <td>{formatDateTime(item.createdAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function CustomerChallansPage() {
  usePageTitle('My Challans')
  const resource = useApiResource('/challans', 'challans')
  return (
    <>
      <PortalHeading
        title="Tracked Challans"
        subtitle="Challan records returned by authorized providers for your saved queries."
        action={<Link to="/check-challan" className="cs-btn cs-btn-primary">Check New Challan</Link>}
      />
      <PortalPanel title="Challan Records">
        {resource.error && <ErrorMessage message={resource.error} onRetry={resource.refresh} />}
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Challan No.', 'Vehicle', 'Violation', 'Issued', 'Amount', 'Status']}
            rows={resource.data || []}
            emptyTitle="No challans linked"
            emptyBody="Run a challan lookup while signed in to save verified records here."
            renderRow={(item) => (
              <>
                <td className="cs-mono"><strong>{item.challanNumber}</strong></td>
                <td className="cs-mono">{item.vehicleNumber}</td>
                <td>{item.violation || '—'}</td>
                <td>{formatDate(item.issuedAt)}</td>
                <td className="cs-mono">{money(item.amount * 100)}</td>
                <td><StatusBadge value={item.status} /></td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function CustomerCasesPage() {
  usePageTitle('Assistance Cases')
  const resource = useApiResource('/cases', 'cases')
  return (
    <>
      <PortalHeading
        title="Assistance & Dispute Cases"
        subtitle="Track legal advisory, challan contestation, and support requests."
        action={<Link to="/customer/cases/new" className="cs-btn cs-btn-primary">New Request</Link>}
      />
      <PortalPanel title="Your Cases">
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Reference', 'Subject', 'Type', 'Assigned To', 'Status', 'Updated']}
            rows={resource.data || []}
            renderRow={(item) => (
              <>
                <td><Link className="cs-text-link cs-mono" to={`/customer/cases/${item._id}`}>{item.caseNumber}</Link></td>
                <td>{item.subject}</td>
                <td>{titleCase(item.type)}</td>
                <td>{item.assignedAgent?.name || 'Pending assignment'}</td>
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

export function NewCasePage() {
  usePageTitle('Request Assistance')
  return (
    <>
      <PortalHeading title="Open Assistance Request" subtitle="Provide accurate case information. Submitting a request does not guarantee challan cancellation." />
      <CaseForm />
    </>
  )
}

const CASE_STATUSES = ['new', 'under_review', 'documents_required', 'assigned', 'in_progress', 'legal_review', 'response_ready', 'resolved', 'rejected', 'closed']

export function CaseDetailPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const root = user?.role === 'customer' ? '/customer' : user?.role === 'agent' ? '/agent' : '/admin'
  const resource = useApiResource(`/cases/${id}`, 'case')
  const [status, setStatus] = useState('')
  const [message, setMessage] = useState('')
  const [note, setNote] = useState('')
  const [file, setFile] = useState(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  usePageTitle(resource.data?.caseNumber || 'Case Detail')
  const record = resource.data

  async function updateStatus(e) {
    e.preventDefault()
    setBusy(true); setError(''); setSuccess('')
    try {
      await api.patch(`/cases/${id}/status`, { status: status || record.status, message })
      setMessage('')
      setSuccess('Case status updated.')
      await resource.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }

  async function addNote(e) {
    e.preventDefault()
    setBusy(true); setError(''); setSuccess('')
    try {
      await api.post(`/cases/${id}/notes`, { body: note })
      setNote('')
      setSuccess('Internal note added.')
      await resource.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }

  async function uploadDocument(e) {
    e.preventDefault()
    if (!file) return setError('Choose a PDF, JPG, or PNG document first.')
    setBusy(true); setError(''); setSuccess('')
    try {
      const body = new FormData()
      body.append('file', file)
      await api.post(`/cases/${id}/documents`, body, { headers: { 'Content-Type': 'multipart/form-data' } })
      setFile(null)
      e.currentTarget.reset()
      setSuccess('Document uploaded securely.')
      await resource.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }

  async function download(doc) {
    try {
      const res = await api.get(`/cases/${id}/documents/${doc._id}`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = doc.originalName
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) { setError(getErrorMessage(err)) }
  }

  if (resource.loading) return <LoadingState label="Loading case details…" />
  if (resource.error) return <><ErrorMessage message={resource.error} onRetry={resource.refresh} /><button type="button" className="cs-btn cs-btn-secondary" onClick={() => navigate(`${root}/cases`)}>Back</button></>
  if (!record) return <EmptyState title="Case not found" body="You may not have access to this case." />

  const isStaff = ['agent', 'admin', 'super_admin'].includes(user?.role)

  return (
    <>
      <PortalHeading
        title={record.caseNumber}
        subtitle={`${record.subject} · Created ${formatDate(record.createdAt)}`}
        action={<Link to={`${root}/cases`} className="cs-btn cs-btn-secondary">Back to Cases</Link>}
      />
      {error && <ErrorMessage message={error} />}
      {success && <SuccessMessage>{success}</SuccessMessage>}

      <div className="cs-portal-two-col">
        <div>
          <PortalPanel title="Case Overview">
            <dl className="cs-detail-list">
              <div className="cs-detail-row"><dt>Type</dt><dd>{titleCase(record.type)}</dd></div>
              <div className="cs-detail-row"><dt>Status</dt><dd><StatusBadge value={record.status} /></dd></div>
              <div className="cs-detail-row"><dt>Vehicle</dt><dd className="cs-mono">{record.vehicleNumber || '—'}</dd></div>
              <div className="cs-detail-row"><dt>Challan Ref</dt><dd className="cs-mono">{record.challanNumber || '—'}</dd></div>
              <div className="cs-detail-row"><dt>Description</dt><dd>{record.description}</dd></div>
              {isStaff && <div className="cs-detail-row"><dt>Customer</dt><dd>{record.owner?.name} · {record.owner?.phone}</dd></div>}
            </dl>
          </PortalPanel>

          <PortalPanel title="Case Timeline">
            <ol className="cs-timeline">
              {(record.timeline || []).slice().reverse().map((item) => (
                <li key={item._id}>
                  <span className="cs-timeline-dot" />
                  <div>
                    <strong>{titleCase(item.status)}</strong>
                    <p>{item.message || 'Status updated'}</p>
                    <small>{formatDateTime(item.createdAt)}</small>
                  </div>
                </li>
              ))}
            </ol>
          </PortalPanel>

          {isStaff && (
            <PortalPanel title="Staff Internal Notes">
              {record.internalNotes?.length ? (
                <div className="cs-form-stack">
                  {record.internalNotes.map((n) => (
                    <div key={n._id} className="cs-notice cs-notice-info">
                      <span><strong>{n.author?.name || 'Staff'}</strong> · {formatDateTime(n.createdAt)}: {n.body}</span>
                    </div>
                  ))}
                </div>
              ) : <p className="cs-muted-text">No internal notes yet.</p>}
              <form className="cs-form-stack" onSubmit={addNote}>
                <div className="cs-field">
                  <label className="cs-field-label" htmlFor="case-note">Add Internal Note</label>
                  <textarea id="case-note" className="cs-textarea" value={note} onChange={(e) => setNote(e.target.value)} required />
                </div>
                <button type="submit" className="cs-btn cs-btn-secondary" disabled={busy}>Save Note</button>
              </form>
            </PortalPanel>
          )}
        </div>

        <div>
          <PortalPanel title="Supporting Documents">
            {record.documents?.length ? (
              <ul className="cs-doc-list">
                {record.documents.map((doc) => (
                  <li key={doc._id}>
                    <span><strong>{doc.originalName}</strong> <small>({Math.ceil(doc.size / 1024)} KB)</small></span>
                    <button type="button" className="cs-icon-btn" onClick={() => download(doc)} aria-label={`Download ${doc.originalName}`}>
                      <ArrowDownToLine size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : <p className="cs-muted-text">No documents uploaded.</p>}

            {user?.role === 'customer' && (
              <form className="cs-form-stack" onSubmit={uploadDocument}>
                <div className="cs-field">
                  <label className="cs-field-label" htmlFor="doc-up">Upload Document (PDF/JPG/PNG up to 10 MB)</label>
                  <input id="doc-up" className="cs-input" type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => setFile(e.target.files?.[0] || null)} />
                </div>
                <button type="submit" className="cs-btn cs-btn-secondary" disabled={busy}>Upload File</button>
              </form>
            )}
          </PortalPanel>

          {isStaff && (
            <PortalPanel title="Update Case Status">
              <form className="cs-form-stack" onSubmit={updateStatus}>
                <div className="cs-field">
                  <label className="cs-field-label" htmlFor="case-st">Status</label>
                  <select id="case-st" className="cs-select" value={status || record.status} onChange={(e) => setStatus(e.target.value)}>
                    {CASE_STATUSES.map((s) => <option key={s} value={s}>{titleCase(s)}</option>)}
                  </select>
                </div>
                <div className="cs-field">
                  <label className="cs-field-label" htmlFor="case-msg">Customer Update Message</label>
                  <textarea id="case-msg" className="cs-textarea" value={message} onChange={(e) => setMessage(e.target.value)} />
                </div>
                <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>Save Status</button>
              </form>
            </PortalPanel>
          )}
        </div>
      </div>
    </>
  )
}

export function CustomerOrdersPage() {
  usePageTitle('Service Orders')
  const config = usePublicConfig()
  const orders = useApiResource('/orders', 'orders')
  const [vehicleNumber, setVehicleNumber] = useState('')
  const [busyKey, setBusyKey] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function createOrder(serviceKey) {
    setBusyKey(serviceKey); setError(''); setSuccess('')
    try {
      const { data } = await api.post('/orders', { serviceKey, vehicleNumber: normalizeRegNo(vehicleNumber) || undefined })
      setSuccess(`Service order ${data.order.orderNumber} created. Proceed to Payments to complete checkout.`)
      await orders.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusyKey('') }
  }

  return (
    <>
      <PortalHeading title="Service Orders" subtitle="Create an assisted RTO, RC, vehicle history, or challan resolution order." />
      {error && <ErrorMessage message={error} />}
      {success && <SuccessMessage>{success}</SuccessMessage>}

      <PortalPanel title="Available Services">
        <div className="cs-toolbar">
          <input className="cs-input cs-mono" value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} placeholder="Optional Vehicle No. (MH12AB1234)" />
        </div>
        <div className="cs-service-order-grid">
          {(config.services || []).map((svc) => (
            <article className="cs-order-card" key={svc.key}>
              <h3>{svc.name}</h3>
              <p>{svc.description}</p>
              <strong className="cs-order-price cs-mono">{rupees(svc.priceRupees)}</strong>
              <button type="button" className="cs-btn cs-btn-primary cs-btn-sm" disabled={Boolean(busyKey)} onClick={() => createOrder(svc.key)}>
                {busyKey === svc.key ? 'Creating…' : 'Create Order'}
              </button>
            </article>
          ))}
        </div>
      </PortalPanel>

      <PortalPanel title="Your Service Orders">
        {orders.loading ? <LoadingState /> : (
          <DataTable
            columns={['Order No.', 'Service', 'Vehicle', 'Total', 'Status', 'Created']}
            rows={orders.data || []}
            renderRow={(o) => (
              <>
                <td className="cs-mono"><strong>{o.orderNumber}</strong></td>
                <td>{o.serviceName}</td>
                <td className="cs-mono">{o.vehicleNumber || '—'}</td>
                <td className="cs-mono">{money(o.totalPaisa)}</td>
                <td><StatusBadge value={o.status} /></td>
                <td>{formatDate(o.createdAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function CustomerPaymentsPage() {
  usePageTitle('Payments & Receipts')
  const resource = useApiResource('/payments', 'payments')
  const config = usePublicConfig()
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function getRazorpay() {
    if (window.Razorpay) return window.Razorpay
    await new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.razorpay.com/v1/checkout.js'
      script.onload = resolve
      script.onerror = reject
      document.body.appendChild(script)
    })
    return window.Razorpay
  }

  async function pay(serviceKey) {
    setBusy(serviceKey); setError(''); setSuccess('')
    try {
      const { data: orderData } = await api.post('/payments/order', { serviceKey })
      if (orderData.gateway === 'cashfree') {
        setSuccess(`Cashfree order ${orderData.order.id} created (session ${orderData.order.paymentSessionId}). Complete checkout in Cashfree SDK.`)
        return
      }
      const Razorpay = await getRazorpay()
      const checkout = new Razorpay({
        key: orderData.keyId,
        amount: orderData.order.amount,
        currency: orderData.order.currency,
        name: 'CHALAN SEVA.org',
        description: titleCase(serviceKey),
        order_id: orderData.order.id,
        handler: async (resp) => {
          try {
            const { data } = await api.post('/payments/verify', {
              orderId: resp.razorpay_order_id,
              paymentId: resp.razorpay_payment_id,
              signature: resp.razorpay_signature,
            })
            setSuccess(data.verified ? 'Payment verified server-side and receipt issued.' : 'Payment received; awaiting capture.')
            await resource.refresh()
          } catch (err) { setError(getErrorMessage(err)); await resource.refresh() }
        },
        modal: { ondismiss: () => setBusy('') },
        theme: { color: '#081b33' },
      })
      checkout.on('payment.failed', (r) => setError(r.error?.description || 'Payment failed.'))
      checkout.open()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy('') }
  }

  async function downloadReceipt(payment) {
    try {
      const res = await api.get(`/payments/${payment._id}/receipt?format=html`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `${payment.receipt}.html`
      a.click()
      URL.revokeObjectURL(url)
    } catch (err) { setError(getErrorMessage(err)) }
  }

  async function requestRefund(payment) {
    const reason = window.prompt('Enter reason for refund request:')
    if (!reason || reason.trim().length < 5) return
    try {
      await api.post(`/payments/${payment._id}/refund-request`, { reason: reason.trim() })
      setSuccess('Refund request submitted for admin review.')
    } catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading title="Payments & Receipts" subtitle="Server-verified payment transactions, downloadable invoices, and refund requests." />
      {error && <ErrorMessage message={error} />}
      {success && <SuccessMessage>{success}</SuccessMessage>}

      <PortalPanel title="Pay for Professional Assistance">
        {config.paymentsEnabled ? (
          <div className="cs-service-order-grid">
            {[['legal_consultation', 'Legal Consultation'], ['challan_assistance', 'Challan Assistance']].map(([key, label]) => (
              <article className="cs-order-card" key={key}>
                <h3>{label}</h3>
                <strong className="cs-order-price cs-mono">{rupees(config.serviceFees?.[key] || 0)}</strong>
                <p>Verified server-side via {config.paymentGateway?.toUpperCase()} before receipt generation.</p>
                <button type="button" className="cs-btn cs-btn-primary cs-btn-sm" disabled={Boolean(busy)} onClick={() => pay(key)}>
                  {busy === key ? 'Opening Checkout…' : 'Proceed to Pay'}
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="cs-notice cs-notice-info">
            <CreditCard size={18} />
            <span>Online payment checkout is awaiting Razorpay or Cashfree credentials. No simulated payment will be accepted.</span>
          </div>
        )}
      </PortalPanel>

      <PortalPanel title="Transaction History">
        {resource.loading ? <LoadingState /> : (
          <DataTable
            columns={['Date', 'Receipt', 'Service', 'Amount', 'Gateway', 'Status', 'Actions']}
            rows={resource.data || []}
            renderRow={(item) => (
              <>
                <td>{formatDate(item.createdAt)}</td>
                <td className="cs-mono"><strong>{item.receipt}</strong></td>
                <td>{titleCase(item.serviceKey)}</td>
                <td className="cs-mono">{money(item.amountPaisa)}</td>
                <td>{String(item.gateway || 'razorpay').toUpperCase()}</td>
                <td><StatusBadge value={item.status} /></td>
                <td className="cs-table-actions">
                  <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => downloadReceipt(item)}>Receipt</button>
                  {item.status === 'captured' && (
                    <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => requestRefund(item)}>Request Refund</button>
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

export function CustomerSupportTicketsPage() {
  usePageTitle('Support Tickets')
  const tickets = useApiResource('/support', 'tickets')
  const [form, setForm] = useState({ category: 'challan', subject: '', description: '', vehicleNumber: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function submit(e) {
    e.preventDefault()
    setError(''); setSuccess('')
    if (form.subject.trim().length < 4 || form.description.trim().length < 10) return setError('Enter subject and description (min 10 characters).')
    setBusy(true)
    try {
      const { data } = await api.post('/support', form)
      setForm({ category: 'challan', subject: '', description: '', vehicleNumber: '' })
      setSuccess(`Ticket ${data.ticket.ticketNumber} created.`)
      await tickets.refresh()
    } catch (err) { setError(getErrorMessage(err)) } finally { setBusy(false) }
  }

  return (
    <>
      <PortalHeading title="Support Tickets" subtitle="Open and track support requests directly with CHALAN SEVA.org." />
      <PortalPanel title="Create Support Ticket">
        <form className="cs-form-stack cs-narrow-panel" onSubmit={submit} noValidate>
          <div className="cs-form-row">
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="tk-cat">Category</label>
              <select id="tk-cat" className="cs-select" value={form.category} onChange={(e) => setForm((c) => ({ ...c, category: e.target.value }))}>
                <option value="challan">Challan Issue</option>
                <option value="vehicle_data">Vehicle / RC Data</option>
                <option value="payment">Payment</option>
                <option value="refund">Refund</option>
                <option value="account">Account</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="tk-veh">Vehicle No. <span className="cs-optional">(optional)</span></label>
              <input id="tk-veh" className="cs-input cs-mono" value={form.vehicleNumber} onChange={(e) => setForm((c) => ({ ...c, vehicleNumber: e.target.value.toUpperCase() }))} />
            </div>
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="tk-sub">Subject</label>
            <input id="tk-sub" className="cs-input" value={form.subject} onChange={(e) => setForm((c) => ({ ...c, subject: e.target.value }))} />
          </div>
          <div className="cs-field">
            <label className="cs-field-label" htmlFor="tk-desc">Description</label>
            <textarea id="tk-desc" className="cs-textarea" value={form.description} onChange={(e) => setForm((c) => ({ ...c, description: e.target.value }))} />
          </div>
          {error && <ErrorMessage message={error} />}
          {success && <SuccessMessage>{success}</SuccessMessage>}
          <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>
            <LifeBuoy size={16} /> {busy ? 'Submitting…' : 'Create Ticket'}
          </button>
        </form>
      </PortalPanel>

      <PortalPanel title="Your Tickets">
        {tickets.loading ? <LoadingState /> : (
          <DataTable
            columns={['Ticket No.', 'Category', 'Subject', 'Priority', 'Status', 'Updated']}
            rows={tickets.data || []}
            renderRow={(t) => (
              <>
                <td className="cs-mono"><strong>{t.ticketNumber}</strong></td>
                <td>{titleCase(t.category)}</td>
                <td>{t.subject}</td>
                <td>{titleCase(t.priority)}</td>
                <td><StatusBadge value={t.status} /></td>
                <td>{formatDate(t.updatedAt)}</td>
              </>
            )}
          />
        )}
      </PortalPanel>
    </>
  )
}

export function NotificationsPage() {
  usePageTitle('Notifications')
  const { user } = useAuth()
  const resource = useApiResource('/notifications', null)
  const [error, setError] = useState('')
  const items = resource.data?.notifications || []

  async function markRead(id) {
    try { await api.patch(`/notifications/${id}/read`); await resource.refresh() } catch (err) { setError(getErrorMessage(err)) }
  }
  async function markAll() {
    try { await api.post('/notifications/read-all'); await resource.refresh() } catch (err) { setError(getErrorMessage(err)) }
  }

  return (
    <>
      <PortalHeading
        title="Notifications"
        subtitle={`Real-time updates for your ${user?.role || 'account'} workspace.`}
        action={items.some((i) => !i.readAt) && <button type="button" className="cs-btn cs-btn-secondary" onClick={markAll}><Check size={15} /> Mark All Read</button>}
      />
      {error && <ErrorMessage message={error} />}
      {resource.loading ? <LoadingState /> : items.length ? (
        <div className="cs-notif-list">
          {items.map((item) => (
            <article className={`cs-notif-item${item.readAt ? '' : ' unread'}`} key={item._id}>
              <div>
                <h3>{item.title}</h3>
                <p>{item.body}</p>
                <time>{formatDateTime(item.createdAt)}</time>
              </div>
              {!item.readAt && (
                <button type="button" className="cs-btn cs-btn-secondary cs-btn-sm" onClick={() => markRead(item._id)}>Mark Read</button>
              )}
            </article>
          ))}
        </div>
      ) : <EmptyState title="All caught up" body="Account, payment, and case updates will appear here." />}
    </>
  )
}

export function AccountPage() {
  usePageTitle('Profile & Security')
  const { user, refresh } = useAuth()
  const [profile, setProfile] = useState({ name: user?.name || '', phone: user?.phone || '', city: user?.city || '', state: user?.state || '' })
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', repeatPassword: '' })
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  async function saveProfile(e) {
    e.preventDefault()
    setMsg(''); setErr(''); setBusy(true)
    try {
      await api.patch('/auth/profile', profile)
      await refresh()
      setMsg('Profile updated successfully.')
    } catch (error) { setErr(getErrorMessage(error)) } finally { setBusy(false) }
  }

  async function changePassword(e) {
    e.preventDefault()
    setMsg(''); setErr('')
    if (pwForm.newPassword.length < 10) return setErr('New password must be at least 10 characters.')
    if (pwForm.newPassword !== pwForm.repeatPassword) return setErr('New passwords do not match.')
    setBusy(true)
    try {
      await api.post('/auth/change-password', { currentPassword: pwForm.currentPassword, newPassword: pwForm.newPassword })
      setPwForm({ currentPassword: '', newPassword: '', repeatPassword: '' })
      setMsg('Password updated successfully.')
    } catch (error) { setErr(getErrorMessage(error)) } finally { setBusy(false) }
  }

  return (
    <>
      <PortalHeading title="Profile & Security" subtitle="Manage personal contact info, verification status, and account password." />
      {err && <ErrorMessage message={err} />}
      {msg && <SuccessMessage>{msg}</SuccessMessage>}

      <div className="cs-portal-two-col">
        <PortalPanel title="Account Profile">
          <form className="cs-form-stack" onSubmit={saveProfile}>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="acc-name">Full Name</label>
              <input id="acc-name" className="cs-input" value={profile.name} onChange={(e) => setProfile((c) => ({ ...c, name: e.target.value }))} />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="acc-phone">Mobile Number</label>
              <input id="acc-phone" className="cs-input" value={profile.phone} onChange={(e) => setProfile((c) => ({ ...c, phone: e.target.value }))} />
            </div>
            <div className="cs-form-row">
              <div className="cs-field">
                <label className="cs-field-label" htmlFor="acc-city">City</label>
                <input id="acc-city" className="cs-input" value={profile.city} onChange={(e) => setProfile((c) => ({ ...c, city: e.target.value }))} />
              </div>
              <div className="cs-field">
                <label className="cs-field-label" htmlFor="acc-state">State</label>
                <input id="acc-state" className="cs-input" value={profile.state} onChange={(e) => setProfile((c) => ({ ...c, state: e.target.value }))} />
              </div>
            </div>
            <button type="submit" className="cs-btn cs-btn-primary" disabled={busy}>Save Profile</button>
          </form>
        </PortalPanel>

        <PortalPanel title="Change Password">
          <form className="cs-form-stack" onSubmit={changePassword}>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="pw-cur">Current Password</label>
              <input id="pw-cur" className="cs-input" type="password" value={pwForm.currentPassword} onChange={(e) => setPwForm((c) => ({ ...c, currentPassword: e.target.value }))} />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="pw-new">New Password</label>
              <input id="pw-new" className="cs-input" type="password" value={pwForm.newPassword} onChange={(e) => setPwForm((c) => ({ ...c, newPassword: e.target.value }))} />
            </div>
            <div className="cs-field">
              <label className="cs-field-label" htmlFor="pw-rep">Confirm New Password</label>
              <input id="pw-rep" className="cs-input" type="password" value={pwForm.repeatPassword} onChange={(e) => setPwForm((c) => ({ ...c, repeatPassword: e.target.value }))} />
            </div>
            <button type="submit" className="cs-btn cs-btn-navy" disabled={busy}>Update Password</button>
          </form>
        </PortalPanel>
      </div>
    </>
  )
}
