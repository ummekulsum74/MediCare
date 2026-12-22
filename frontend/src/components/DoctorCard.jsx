import { ArrowRight, Award, Star } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function DoctorCard({ doctor }) {
  return (
    <article className="doctor-card">
      <Link to={`/doctors/${doctor._id}`} className="doctor-photo-link" aria-label={`View ${doctor.name}`}>
        <img
          className="doctor-photo"
          src={doctor.image || `https://ui-avatars.com/api/?name=${encodeURIComponent(doctor.name)}&background=eee8fb&color=6c4ab6`}
          alt={doctor.name}
          loading="lazy"
        />
        <span className="availability-dot"><span /> Available</span>
      </Link>
      <div className="doctor-card-content">
        <div className="doctor-title-row">
          <div>
            <p className="eyebrow">{doctor.specialization}</p>
            <h3>{doctor.name}</h3>
          </div>
          <span className="rating"><Star size={14} fill="currentColor" /> {doctor.rating?.toFixed(1) || '4.8'}</span>
        </div>
        <p className="doctor-qualification">{doctor.qualification}</p>
        <div className="doctor-card-meta">
          <span><Award size={15} /> {doctor.experience} years exp.</span>
          <strong>₹{doctor.fee?.toLocaleString('en-IN')} <small>/ visit</small></strong>
        </div>
        <Link className="doctor-card-link" to={`/doctors/${doctor._id}`}>
          View profile <ArrowRight size={16} />
        </Link>
      </div>
    </article>
  )
}
