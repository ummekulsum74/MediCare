import { AlertCircle, CheckCircle2 } from 'lucide-react'

export default function Notice({ message, type = 'error', onClose }) {
  if (!message) return null
  const Icon = type === 'success' ? CheckCircle2 : AlertCircle
  return (
    <div className={`notice notice-${type}`} role="status">
      <Icon size={18} /><span>{message}</span>
      {onClose && <button aria-label="Dismiss message" onClick={onClose}>×</button>}
    </div>
  )
}
