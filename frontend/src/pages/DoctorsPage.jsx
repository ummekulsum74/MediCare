import { useEffect, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { api } from '../services/api'
import DoctorCard from '../components/DoctorCard'
import Loading from '../components/Loading'
import Notice from '../components/Notice'

const specializations = ['All specialties', 'Cardiology', 'Neurology', 'Dermatology', 'Pediatrics', 'Orthopedics', 'Psychiatry']

export default function DoctorsPage() {
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(params.get('search') || '')
  const [specialization, setSpecialization] = useState(params.get('specialization') || '')
  const [doctors, setDoctors] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const query = new URLSearchParams()
    if (search.trim()) query.set('search', search.trim())
    if (specialization) query.set('specialization', specialization)
    setParams(query, { replace: true })
    api(`/doctors?${query}`)
      .then(({ doctors: records }) => setDoctors(records))
      .catch((reason) => setError(reason.message))
      .finally(() => setLoading(false))
  }, [search, specialization, setParams])

  return (
    <section className="directory-page">
      <div className="directory-banner"><div className="container"><span className="eyebrow">Find your care team</span><h1>Meet our doctors</h1><p>Experienced, compassionate specialists ready to help you feel your best.</p></div></div>
      <div className="container directory-content">
        <div className="filter-bar">
          <label className="directory-search"><Search size={19} /><input value={search} onChange={(event) => { setLoading(true); setSearch(event.target.value) }} placeholder="Search by name or specialty" aria-label="Search doctors" /></label>
          <label className="specialty-select"><SlidersHorizontal size={17} /><select value={specialization} onChange={(event) => { setLoading(true); setSpecialization(event.target.value === 'All specialties' ? '' : event.target.value) }} aria-label="Filter by specialty">
            {specializations.map((item) => <option key={item} value={item === 'All specialties' ? '' : item}>{item}</option>)}
          </select></label>
        </div>
        <div className="results-caption"><strong>{doctors.length} {doctors.length === 1 ? 'specialist' : 'specialists'}</strong><span>to help you feel your best</span></div>
        <Notice message={error} />
        {loading ? <Loading /> : doctors.length ? <div className="doctor-grid">{doctors.map((doctor) => <DoctorCard doctor={doctor} key={doctor._id} />)}</div> : <div className="empty-state"><span className="empty-icon"><Search /></span><h3>No doctors found</h3><p>Try a different name or specialty to find your care team.</p><button className="button button-outline" onClick={() => { setSearch(''); setSpecialization('') }}>Clear filters</button></div>}
      </div>
    </section>
  )
}
