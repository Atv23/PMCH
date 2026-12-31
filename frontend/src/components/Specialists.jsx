import { specialistPlaceholders } from "../config/specialists";
import { useLanguage } from "../i18n/useLanguage";
import "./Specialists.css";

export default function Specialists({ speciality }) {
  const { t } = useLanguage();
  const slots = specialistPlaceholders.filter(slot => slot.page === speciality);
  if (!slots.length) return null;

  return (
    <section className="specialists" aria-labelledby="specialists-heading">
      <h2 id="specialists-heading">{t("specialists.heading")}</h2>
      <p>{t("specialists.notice")}</p>
      <ul className="specialist-list" tabIndex={0} aria-labelledby="specialists-heading">
        {slots.map(({ id, field }, index) => (
          <li key={id}>
            <div className="specialist-identity">
              <svg viewBox="0 0 64 64" width="68" height="68" aria-hidden="true"
                fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="32" cy="24" r="9" />
                <path d="M15 50v-3q0-10 12-10l5 7 5-7q12 0 12 10v3M24 39v9m-3 0h6m13-9v6" />
                <circle cx="40" cy="48" r="3" />
              </svg>
              <div>
                <small>{t("specialists.placeholder")}</small>
                <h3>{t("specialists.name", { number: index + 1 })}</h3>
                <span>{t(field)}</span>
              </div>
            </div>
            <dl>
              {["qualifications", "experience"].map(key => (
                <div key={key}>
                  <dt>{t("specialists." + key)}</dt>
                  <dd>{t("specialists.pending")}</dd>
                </div>
              ))}
            </dl>
            <div className="specialist-actions">
              <button type="button" disabled>{t("specialists.profile")}</button>
              <button type="button" disabled>{t("Book Appointment")}</button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
