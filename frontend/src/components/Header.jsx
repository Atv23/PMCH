import { useRef, useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { hospital } from "../config/hospital";
import { fetchStaffAccount } from "../api/staffApi";
import StaffAccessModal from "./StaffAccessModal";
import "./Header.css";

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isStaffAccessOpen, setIsStaffAccessOpen] = useState(false);
  const [checkingStaffAccount, setCheckingStaffAccount] = useState(false);

  const menuButtonRef = useRef(null);
  const navigate = useNavigate();

  function closeMenu() {
    setIsMenuOpen(false);
  }

  async function handleStaffLoginClick() {
    if (checkingStaffAccount || isStaffAccessOpen) {
      return;
    }

    closeMenu();
    setCheckingStaffAccount(true);

    try {
      await fetchStaffAccount();
      navigate("/staff");
    } catch {
      setIsStaffAccessOpen(true);
    } finally {
      setCheckingStaffAccount(false);
    }
  }

  function handleStaffAccessAuthorized() {
    setIsStaffAccessOpen(false);
    navigate("/staff");
  }

  function handleStaffAccessCancel() {
    setIsStaffAccessOpen(false);
  }

  function handleKeyDown(event) {
    if (event.key === "Escape" && isMenuOpen) {
      closeMenu();
      menuButtonRef.current?.focus();
    }
  }

  return (
    <header className="site-header" onKeyDown={handleKeyDown}>
      <div className="container header-content">
        <Link
          to="/"
          className="hospital-brand"
          onClick={closeMenu}
          aria-label={hospital.name}
        >
          <img
            className="hospital-logo"
            src="/branding/logo/pmcc-logo_2_web.png"
            alt=""
          />

          <img
            className="hospital-wordmark"
            src="/branding/name/PMCCH_English_web.png"
            alt={hospital.name}
          />
        </Link>

        <div className="header-contact">
          <div className="header-contact-item">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.69 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.33 1.85.56 2.81.69A2 2 0 0 1 22 16.92z" />
            </svg>

            <div className="header-contact-details">
              <span>Reception</span>
              <a href={`tel:+91${hospital.contact.phone}`}>
                +91 {hospital.contact.phone}
              </a>
            </div>
          </div>

          <div className="header-contact-item">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="5" y="2" width="14" height="20" rx="2" />
              <path d="M9 18h6M9 6h6M9 10h1M14 10h1M9 14h1M14 14h1" />
            </svg>

            <div className="header-contact-details">
              <span>Telephone</span>
              <a
                href={`tel:+91${hospital.contact.telephone
                  .replace(/\D/g, "")
                  .replace(/^0/, "")}`}
              >
                {hospital.contact.telephone}
              </a>
            </div>
          </div>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className={`menu-toggle ${isMenuOpen ? "open" : ""}`}
          aria-label={
            isMenuOpen ? "Close navigation menu" : "Open navigation menu"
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
      </div>

      <div className={`navigation-bar ${isMenuOpen ? "open" : ""}`}>
        <nav
          id="main-navigation"
          className={`container main-nav ${isMenuOpen ? "open" : ""}`}
          aria-label="Main navigation"
        >
          <NavLink to="/" end onClick={closeMenu}>
            Home
          </NavLink>

          <Link to="/#mother-care" onClick={closeMenu}>
            Mother Care
          </Link>

          <Link to="/#child-care" onClick={closeMenu}>
            Child Care
          </Link>

          <NavLink to="/appointment" onClick={closeMenu}>
            Book Appointment
          </NavLink>

          <Link to="/#contact" onClick={closeMenu}>
            Contact Us
          </Link>
          <button
            type="button"
            className="staff-login-nav-button"
            onClick={handleStaffLoginClick}
            disabled={checkingStaffAccount}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="5" y="11" width="14" height="10" rx="2" />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              <path d="M12 15v2" />
            </svg>

            <span>Staff Login</span>
          </button>
        </nav>
      </div>
      {isStaffAccessOpen && (
        <StaffAccessModal
          onAuthorized={handleStaffAccessAuthorized}
          onCancel={handleStaffAccessCancel}
        />
      )}
    </header>
  );
}
