import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api, { getErrorMessage } from '../services/api'
import { ErrorMessage } from './Feedback'

export default function CaseForm() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    type: 'legal_assistance',
    subject: '',
    description: '',
    vehicleNumber: '',
    challanNumber: '',
    consent: false,
  })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const change = (key) => (event) =>
    setForm((value) => ({
      ...value,
      [key]: event.target.type === 'checkbox' ? event.target.checked : event.target.value,
    }))

  async function submit(event) {
    event.preventDefault()
    setError('')
    if (form.subject.trim().length < 4) return setError('Add a short subject for your request.')
    if (form.description.trim().length < 10) return setError('Describe the issue in at least 10 characters.')
    if (!form.consent) return setError('Confirm the assistance and eligibility terms to continue.')
    setBusy(true)
    try {
      const { data } = await api.post('/cases', {
        ...form,
        vehicleNumber: form.vehicleNumber.trim().toUpperCase(),
      })
      navigate(`/customer/cases/${data.case._id}`, { state: { created: true } })
    } catch (requestError) {
      setError(getErrorMessage(requestError))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="cs-panel cs-form-stack" onSubmit={submit} noValidate>
      <div className="cs-form-row">
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="case-type">Request Type</label>
          <select id="case-type" className="cs-select" value={form.type} onChange={change('type')}>
            <option value="legal_assistance">Legal Assistance</option>
            <option value="dispute">Challan Dispute Support</option>
            <option value="payment_help">Payment Help</option>
            <option value="other">Other Enquiry</option>
          </select>
        </div>

        <div className="cs-field">
          <label className="cs-field-label" htmlFor="case-subject">Subject</label>
          <input
            id="case-subject"
            className="cs-input"
            value={form.subject}
            onChange={change('subject')}
            maxLength={140}
            placeholder="Briefly describe the issue"
          />
        </div>
      </div>

      <div className="cs-form-row">
        <div className="cs-field">
          <label className="cs-field-label" htmlFor="case-vehicle">
            Vehicle Number <span className="cs-optional">(optional)</span>
          </label>
          <input
            id="case-vehicle"
            className="cs-input cs-mono"
            value={form.vehicleNumber}
            onChange={change('vehicleNumber')}
            maxLength={20}
            placeholder="MH12AB1234"
          />
        </div>

        <div className="cs-field">
          <label className="cs-field-label" htmlFor="case-challan">
            Challan Number <span className="cs-optional">(optional)</span>
          </label>
          <input
            id="case-challan"
            className="cs-input cs-mono"
            value={form.challanNumber}
            onChange={change('challanNumber')}
            maxLength={80}
            placeholder="Challan reference"
          />
        </div>
      </div>

      <div className="cs-field">
        <label className="cs-field-label" htmlFor="case-desc">What happened?</label>
        <textarea
          id="case-desc"
          className="cs-textarea"
          value={form.description}
          onChange={change('description')}
          rows={5}
          maxLength={5000}
          placeholder="Share relevant details and what assistance you need."
        />
      </div>

      <label className="cs-consent">
        <input type="checkbox" checked={form.consent} onChange={change('consent')} />
        <span>
          I confirm the details are accurate and understand that assistance depends on eligibility and applicable law. CHALAN SEVA.org does not guarantee challan cancellation or reduction.
        </span>
      </label>

      {error && <ErrorMessage message={error} />}

      <button className="cs-btn cs-btn-primary" disabled={busy}>
        {busy ? 'Submitting…' : 'Submit Assistance Request'}
      </button>
    </form>
  )
}
