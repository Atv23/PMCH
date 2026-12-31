import { useLanguage } from "../i18n/useLanguage";
import { Link } from "react-router-dom";
import CareSections from "../components/CareSections";
import HospitalHighlights from "../components/HospitalHighlights";
import "./HomePage.css";

export default function HomePage() {
  const { language, t } = useLanguage();
  return (
    <div className="hospital-home brand-section">
      <section className="home-hero" aria-labelledby="home-title">
        <div className="hero-photo">
          <img src="/home/hero.jpg" alt={t("Hospital entrance")} fetchPriority="high" />
          <svg className="hero-waves" viewBox="0 0 1200 120" preserveAspectRatio="none" aria-hidden="true">
            <path fill="#fff" d="M0 35Q180 150 420 84C670 22 805 173 1200 5V120H0Z" />
            <path fill="#ffcee3" d="M0 18Q175 152 480 78L620 120H0Z" />
            <path fill="#97e1e9" d="M0 118C480 119 425 34 740 82Q1000 122 1200 0V120H0Z" />
            <path fill="#d4f6fa" d="M0 120Q270 130 470 90C705 44 840 200 1200 36V120Z" />
          </svg>
        </div>
        <div className="brand-container hero-copy">
          <h1 id="home-title" className="brand-title">
            {language === "hi" ? (
              <><span>{t("Mothers,")}</span>{" "}<em>{t("Children")}</em>{" "}{t("& Families")} {t("for")}<br />{t("Comprehensive Care")}</>
            ) : (
              <>
                {t("Comprehensive Care")}<br />
                {t("for")} <span>{t("Mothers,")}</span>{" "}
                <br className="wide-break" />
                <em>{t("Children")}</em> {t("& Families")}
              </>
            )}
          </h1>
          <svg className="hero-flourish" viewBox="0 0 190 12" aria-hidden="true">
            <path fill="currentColor" d="M0 10Q104 -8 190 6Q131 2 41 11Q10 14 0 10" />
          </svg>
          <p>{t("Specialised and compassionate healthcare for every stage of motherhood, childhood and musculoskeletal care.")}</p>
          <Link to="/appointment" className="brand-cta">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5" />
            </svg>
            {t("Book Appointment")}
          </Link>
        </div>
      </section>
      <CareSections />
      <HospitalHighlights />
    </div>
  );
}
