import SpecialistAvatar from "./SpecialistAvatar";
import { Link } from "react-router-dom";
import { doctors, matchesSpeciality } from "../config/specialists";
import { useLanguage } from "../i18n/useLanguage";
import "./Specialists.css";

export default function Specialists({ speciality }) {
  const { t } = useLanguage();
  const slots = doctors.filter(doctor => matchesSpeciality(doctor, speciality));
  if (!slots.length) return null;

  return (
    <section className="specialists" aria-labelledby="specialists-heading">
      <h2 id="specialists-heading">{t("specialists.heading")}</h2>
      <p>{t(speciality === "psychiatry" ? "specialities.raiNotice" : "specialists.notice")}</p>
      <ul className="specialist-list" tabIndex={0} aria-labelledby="specialists-heading">
        {slots.map(({ id, field, name, qualification, online, centre }) => (
          <li key={id}>
            <div className="specialist-identity">
              <SpecialistAvatar />
              <div>
                <h3>{t(name)}</h3>
                <span>{t(field)}</span>
              </div>
            </div>
            <dl>
              {qualification && <div><dt>{t("specialists.qualifications")}</dt><dd>{t(name + ".qual")}</dd></div>}
              <div><dt>{t("directory.centre")}</dt><dd>{t(centre)}</dd></div>
            </dl>
            <div className="specialist-actions">
              <Link to={"/doctors?doctor=" + id}>{t("specialists.profile")}</Link>
              {online && <Link to="/appointment">{t("Book Appointment")}</Link>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
