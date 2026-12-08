
import { Link, NavLink } from 'react-router-dom';
import { hospital } from '../config/hospital';

export default function Header() {
  return (
    <header className="site-header">
      <div className="container header-content">
        <Link to="/" className="hospital-brand">
          <span className="hospital-name">{hospital.name}</span>
          <span className="hospital-subtitle">{hospital.subtitle}</span>
        </Link>

        <nav className="main-nav" aria-label="Main navigation">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/appointment">Book Appointment</NavLink>
        </nav>
      </div>
    </header>
  );
}
