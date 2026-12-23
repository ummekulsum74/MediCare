import { useState } from 'react'
import { BadgeCheck, CircleAlert, CreditCard, Landmark, LoaderCircle, LockKeyhole, Smartphone, X } from 'lucide-react'
import { api } from '../services/api'

const paymentMethods = [
  { value: 'upi', label: 'UPI', detail: 'PhonePe, Google Pay, BHIM', Icon: Smartphone },
  { value: 'card', label: 'Credit / Debit Card', detail: 'Demo only - no card details needed', Icon: CreditCard },
  { value: 'netbanking', label: 'Net Banking', detail: 'Choose your bank in a real checkout', Icon: Landmark },
]

function formatAmount(amount) {
  return `₹${Number(amount || 0).toLocaleString('en-IN')}`
}

export default function DemoPaymentPage({ appointment, onClose, onPaymentComplete }) {
  const [method, setMethod] = useState('upi')
  const [simulateFailure, setSimulateFailure] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const doctorName = appointment.doctor?.name || 'Your doctor'
  const appointmentDate = new Date(`${appointment.date}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })

  async function confirmPayment(event) {
    event.preventDefault()
    setProcessing(true)
    setError('')
    try {
      const response = await api(`/payments/${appointment._id}/demo`, {
        method: 'POST',
        body: { method, simulateFailure },
      })
      setResult(response.appointment)
      onPaymentComplete()
    } catch (requestError) {
      setError(requestError.message || 'The demo payment service could not be reached. Please try again.')
    } finally {
      setProcessing(false)
    }
  }

  function retry() {
    setResult(null)
    setSimulateFailure(false)
    setError('')
  }

  return (
    <div
      className="demo-payment-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !processing) onClose()
      }}
    >
      <section className="demo-payment-page" role="dialog" aria-modal="true" aria-labelledby="demo-payment-title">
        <header className="demo-payment-header">
          <div className="demo-payment-brand"><span className="demo-payment-brand-icon"><LockKeyhole size={17} /></span><span>MediCare <small>Secure checkout</small></span></div>
          <button type="button" className="demo-payment-close" onClick={onClose} disabled={processing} aria-label="Close payment">
            <X size={19} />
          </button>
        </header>

        <div className="demo-payment-content">
          <div className="demo-mode-banner"><CircleAlert size={16} /><span><strong>DEMO PAYMENT MODE</strong> - No real money is transferred.</span></div>

          {processing ? (
            <div className="demo-payment-state" aria-live="polite">
              <LoaderCircle className="demo-payment-spinner" size={42} />
              <h1 id="demo-payment-title">Processing demo payment</h1>
              <p>This is a simulation. Please wait while we record the demo result.</p>
            </div>
          ) : result ? (
            <div className={`demo-payment-state ${result.paymentStatus === 'paid' ? 'demo-payment-success' : 'demo-payment-failure'}`} aria-live="polite">
              {result.paymentStatus === 'paid' ? <BadgeCheck size={48} /> : <CircleAlert size={48} />}
              <h1 id="demo-payment-title">{result.paymentStatus === 'paid' ? 'Payment Successful' : 'Payment Failed'}</h1>
              <p>
                {result.paymentStatus === 'paid'
                  ? 'Your demo payment has been recorded. No real money was transferred.'
                  : 'This payment was simulated as declined. No money was transferred.'}
              </p>
              <div className="demo-transaction">
                <span>Demo transaction reference</span>
                <strong>{result.transactionReference}</strong>
                <span>Method: {paymentMethods.find((item) => item.value === result.paymentMethod)?.label || result.paymentMethod}</span>
              </div>
              <div className="demo-result-actions">
                {result.paymentStatus !== 'paid' && <button className="button button-outline" onClick={retry}>Try again</button>}
                <button className="button" onClick={onClose}>Done</button>
              </div>
            </div>
          ) : (
            <>
              <div className="demo-payment-title">
                <span className="eyebrow">Appointment payment</span>
                <h1 id="demo-payment-title">Choose a payment method</h1>
              </div>

              <div className="demo-appointment-summary">
                <div><span>Doctor</span><strong>{doctorName}</strong></div>
                <div><span>Appointment</span><strong>{appointmentDate} · {appointment.time}</strong></div>
                <div className="demo-appointment-total"><span>Total (INR)</span><strong>{formatAmount(appointment.amount)}</strong></div>
              </div>

              <form onSubmit={confirmPayment}>
                <fieldset className="demo-payment-methods">
                  <legend>Payment options</legend>
                  {paymentMethods.map(({ value, label, detail, Icon }) => (
                    <label className={`demo-payment-method ${method === value ? 'selected' : ''}`} key={value}>
                      <input type="radio" name="payment-method" value={value} checked={method === value} onChange={() => setMethod(value)} />
                      <span className="demo-method-icon"><Icon size={20} /></span>
                      <span className="demo-method-copy"><strong>{label}</strong><small>{detail}</small></span>
                      <span className="demo-radio-indicator" />
                    </label>
                  ))}
                </fieldset>

                <label className="demo-failure-toggle">
                  <input type="checkbox" checked={simulateFailure} onChange={(event) => setSimulateFailure(event.target.checked)} />
                  <span>Simulate a declined payment (for testing)</span>
                </label>

                {error && <p className="demo-payment-error" role="alert">{error}</p>}

                <button type="submit" className="button demo-confirm-button" disabled={processing}>
                  Confirm Payment · {formatAmount(appointment.amount)}
                </button>
                <p className="demo-payment-disclaimer">Demo only. Do not enter real card, UPI, or banking details.</p>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
