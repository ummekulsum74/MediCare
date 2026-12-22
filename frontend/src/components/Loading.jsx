export default function Loading({ label = 'Loading your care...' }) {
  return <div className="loading-state"><span className="spinner" /><span>{label}</span></div>
}
