import DesktopLinks from "./DesktopLinks";
import MobileBar from "./MobileBar";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { hospital } from "../config/hospital";
import { fetchStaffAccount } from "../api/staffApi";
import StaffAccessModal from "./StaffAccessModal";
import { useLanguage } from "../i18n/useLanguage";
import "./Header.css";

function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div className="header-language" role="group" lang={language} aria-label={t("language.label")}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="12" cy="12" r="10" />
        <ellipse cx="12" cy="12" rx="4.5" ry="10" />
        <path d="M2 12h20" />
      </svg>
      <button type="button" lang="en" aria-pressed={language === "en"} onClick={() => setLanguage("en")}>
        English
      </button>
      <button type="button" lang="hi" aria-pressed={language === "hi"} onClick={() => setLanguage("hi")}>
        हिन्दी
      </button>
    </div>
  );
}

export default function Header() {
  const { language, t } = useLanguage();
  const [panel, setPanel] = useState(null);
  const isMenuOpen = panel === "More";
  const [isStaffAccessOpen, setIsStaffAccessOpen] = useState(false);
  const [checkingStaffAccount, setCheckingStaffAccount] = useState(false);

  const opener = useRef(null);
  const { hash, pathname } = useLocation();
  const navigate = useNavigate();

  function closeMenu() {
    setPanel(null);
  }

  function togglePanel(name, event) {
    opener.current = event.currentTarget;
    setPanel(current => current === name ? null : name);
  }

  useEffect(() => {
    if (!panel) return;
    const media = window.matchMedia?.("(max-width: 900px)");
    media?.addEventListener("change", closeMenu);
    function escape(event) {
      if (event.key === "Escape") {
        closeMenu();
        opener.current?.focus();
      }
    }
    document.addEventListener("keydown", escape);
    return () => {
      media?.removeEventListener("change", closeMenu);
      document.removeEventListener("keydown", escape);
    };
  }, [panel]);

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

  return (
    <header className="site-header">
      {panel && <div className="mobile-shade" aria-hidden="true" onClick={closeMenu} />}
      <div className="container header-content">
        <Link
          to="/"
          className="hospital-brand"
          onClick={closeMenu}
          aria-label={t(hospital.name)}
        >
          <img
            className="hospital-logo"
            src="/branding/logo/pmcc-logo_2_web.png"
            alt=""
          />

          <img
            className="hospital-wordmark"
            src={language === "hi" ? "/branding/name/PMCCH_Hindi_web.png" : "/branding/name/PMCCH_English_web.png"}
            alt={t(hospital.name)}
          />
        </Link>

        <div className="header-tools">
          <a className="reception" href={`tel:+91${hospital.contact.phone}`}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 3h4l2 5-3 2a17 17 0 0 0 7 7l2-3 5 2v4a2 2 0 0 1-2 2A19 19 0 0 1 2 5a2 2 0 0 1 2-2Z" />
            </svg>
            <span><small>{t("Reception")}</small>+91 {hospital.contact.phone}</span>
          </a>
          <LanguageSwitch />
        </div>

        <button
          type="button"
          className={`menu-toggle ${isMenuOpen ? "open" : ""}`}
          aria-label={
            isMenuOpen ? t("Close navigation menu") : t("Open navigation menu")
          }
          aria-expanded={isMenuOpen}
          aria-controls="main-navigation"
          onClick={event => togglePanel("More", event)}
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
          aria-label={t("Main navigation")}
        >
          <Link className="desktop-only" to="/" aria-current={pathname === "/" && !hash ? "page" : undefined} onClick={closeMenu}>
            {t("Home")}
          </Link>

          <LanguageSwitch />
          <NavLink to="/about" onClick={closeMenu}>{t("navigation.about")}</NavLink>
          <DesktopLinks closeMenu={closeMenu} />
          <NavLink className={pathname === "/" ? "mobile-link" : "desktop-only"} to="/appointment" onClick={closeMenu}>
            {t("Book Appointment")}
          </NavLink>

          <Link aria-current={hash === "#contact" ? "location" : undefined} to="/#contact" onClick={closeMenu}>
            {t("Contact Us")}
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

            <span>{t("Staff Login")}</span>
          </button>
        </nav>
      </div>
      <MobileBar panel={panel} togglePanel={togglePanel} closeMenu={closeMenu} />
      {isStaffAccessOpen && (
        <StaffAccessModal
          onAuthorized={handleStaffAccessAuthorized}
          onCancel={handleStaffAccessCancel}
        />
      )}
    </header>
  );
}
