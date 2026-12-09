import { useRef, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { hospital } from '../config/hospital';

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef(null);

  function closeMenu() {
    setIsMenuOpen(false);
  }

  function handleKeyDown(event) {
    if (event.key === 'Escape' && isMenuOpen) {
      closeMenu();
      menuButtonRef.current?.focus();
    }
  }

  return (
    <header
      className="site-header"
      onKeyDown={handleKeyDown}
    >
      <div className="container header-content">
        <Link
          to="/"
          className="hospital-brand"
          onClick={closeMenu}
        >
          <span className="hospital-name">
            {hospital.name}
          </span>

          <span className="hospital-subtitle">
            {hospital.subtitle}
          </span>
        </Link>

        <button
          ref={menuButtonRef}
          type="button"
          className={`menu-toggle ${isMenuOpen ? 'open' : ''}`}
          aria-label={
            isMenuOpen
              ? 'Close navigation menu'
              : 'Open navigation menu'
          }
          aria-expanded={isMenuOpen}
          aria-controls="main-navigation"
          onClick={() => setIsMenuOpen((previous) => !previous)}
        >
          <span className="menu-icon" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </button>

        <nav
          id="main-navigation"
          className={`main-nav ${isMenuOpen ? 'open' : ''}`}
          aria-label="Main navigation"
        >
          <NavLink to="/" end onClick={closeMenu}>
            Home
          </NavLink>

          <NavLink to="/appointment" onClick={closeMenu}>
            Book Appointment
          </NavLink>
        </nav>
      </div>
    </header>
  );
}