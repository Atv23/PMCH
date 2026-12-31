import { useLanguage } from "../i18n/useLanguage";
import { Link, useLocation } from "react-router-dom";
import "./CareSections.css";

const specialities = [
  {
    id: "mother-care",
    name: "Mother Care",
    summary: "Obstetrics and Gynaecology",
  },
  {
    id: "child-care",
    name: "Child Care",
    summary: "Paediatrics and Newborn Care",
  },
  {
    id: "orthopaedics",
    name: "Orthopaedics",
    summary: "Bone, Joint and Spine Care",
  },
];

export default function CareSections() {
  const { t } = useLanguage();
  const { hash } = useLocation();
  const selected = specialities.find(item => hash === "#" + item.id);
  return (
    <section className="care-sections" aria-label={t("Specialities")}>
      <div className="brand-container care-grid">
        {specialities.map(({ id, name, summary }) => (
          <Link key={id} id={id} to={"#" + id} className={"care-card " + id}
            aria-current={selected?.id === id ? "location" : undefined}>
            <span className="care-icon">
              <img src={`/home/${id}-icon.png`} alt="" width="554" height="554" />
            </span>
            <div>
              <h2>{t(name)}</h2>
              <p>{t(summary)}</p>
            </div>
            <svg className="care-arrow" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor"
                strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        ))}
      </div>
      {selected && (
        <div className="brand-container care-detail">
          <strong>{t(selected.name)}</strong> · {t(selected.summary)}
          <Link to="/#contact">{t("Contact Us")}</Link>
        </div>
      )}
    </section>
  );
}
