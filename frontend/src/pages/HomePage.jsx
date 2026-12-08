import { Link } from 'react-router-dom';
import { hospital } from '../config/hospital';

export default function HomePage() {
  return (
    <section className="home-hero">
      <div className="container">
        <p className="hero-label">{hospital.subtitle}</p>

        <h1>{hospital.tagline}</h1>

        <p className="hero-description">
          Welcome to {hospital.name}.
          Request an appointment online using our appointment booking service.
        </p>

        <Link to="/appointment" className="primary-button">
          Book an Appointment
        </Link>
      </div>
    </section>
  );
}
