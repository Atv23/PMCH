import SpecialistAvatar from "./SpecialistAvatar";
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
              <SpecialistAvatar />
              <div>
                <small>{t("specialists.placeholder")}</small>
                <h3>{t("specialists.name", { number: index + 1 })}</h3>
                <span>{t(field)}</span>
              </div>
            </div>
            <dl>
              {["specialists.qualifications", "directory.centre"].map(key => (
                <div key={key}>
                  <dt>{t(key)}</dt>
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
