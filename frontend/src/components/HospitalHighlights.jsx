import { useLanguage } from "../i18n/useLanguage";
import "./HospitalHighlights.css";
export default function HospitalHighlights() {
  const { t } = useLanguage();
  return (
    <section className="hospital-highlights" aria-labelledby="why-us">
      <h2 className="brand-heading" id="why-us">{t("Why Choose Us")}</h2>
      <div className="container highlights-grid">
        <div className="highlight-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 3H4v6a5 5 0 0 0 10 0V3h-2" />
            <path d="M6 2v2M12 2v2" />
            <path d="M9 14v2a5 5 0 0 0 10 0v-3" />
            <circle cx="19" cy="10" r="3" />
          </svg>

          <h3>{t("Experienced Doctors")}</h3>
        </div>

        <div className="highlight-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
            <path d="M3 12h5l2-4 3 8 2-4h6" />
          </svg>

          <h3>{t("Personalised Care")}</h3>
        </div>

        <div className="highlight-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
            <path d="m9 12 2 2 4-4" />
          </svg>

          <h3>{t("Safe & Hygienic")}</h3>
        </div>

        <div className="highlight-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 11 7.5 6.5a3 3 0 0 1 4.5-4 3 3 0 0 1 4.5 4L12 11Z" />
            <path d="M2 14h4l4-2 4 1a2 2 0 0 1-1 4H9" />
            <path d="m14 16 5-3a2 2 0 0 1 2 3l-7 5H8l-6-3" />
          </svg>

          <h3>{t("Compassionate Support")}</h3>
        </div>
        <div className="highlight-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9 12h.01M15 12h.01" />
            <path d="M10 16q2 2 4 0" />
            <path d="M12 5c-2 0-3-1-3-2" />
            <path d="M5 10a7 7 0 0 1 14 0 2 2 0 0 1 0 4 7 7 0 0 1-14 0 2 2 0 0 1 0-4Z" />
          </svg>

          <h3>{t("Newborn Care")}</h3>
        </div>

        <div className="highlight-item">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <rect x="3" y="5" width="18" height="16" rx="2" />
            <path d="M16 3v4M8 3v4M3 10h18" />
            <path d="m9 15 2 2 4-4" />
          </svg>

          <h3>{t("Online Appointments")}</h3>
        </div>
      </div>
    </section>
  );
}
