import { hospital } from "../config/hospital";
import { useState } from "react";
import { Link } from "react-router-dom";
import { facilityGroups } from "../config/facilities";
import { useLanguage } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import "./FacilitiesPage.css";

function HospitalArt() {
  return (
    <svg className="facility-hospital" viewBox="0 0 320 160" aria-hidden="true">
      <circle cx="164" cy="105" r="101" fill="#fff" opacity=".65" />
      <circle cx="254" cy="33" r="17" fill="#ffca79" />
      <path fill="#a6e1d6" d="M15 147Q20 64 142 111T306 93V147Z" />
      <path fill="#75c7c6" d="M58 72H260V146H58Z" />
      <path fill="#fff" d="M108 32H210V146H108Z" />
      <path stroke="#007c85" strokeWidth="7" d="M53 72H108M210 72H265M103 32H215" />
      <path stroke="#de6081" strokeWidth="8" d="M159 43V69M146 56H172" />
      {[71, 90, 122, 144, 166, 188, 220, 239].map(x => (
        <path key={x} stroke="#226c80" strokeWidth="10" d={`M${x} 84v11m0 8v11`} />
      ))}
      <path fill="#007c85" d="M136 123H182V146H136Z" />
      <path stroke="#fff" strokeWidth="3" d="M159 124V146" />
      {[37, 283].map(x => (
        <g key={x}>
          <ellipse cx={x} cy="105" rx="16" ry="27" fill="#299b83" />
          <path stroke="#126258" strokeWidth="4" d={`M${x} 106V146`} />
        </g>
      ))}
      <path stroke="#166968" strokeWidth="4" strokeLinecap="round" d="M14 147H306" />
    </svg>
  );
}

function FacilityCard({ item: { id, path, tags, detail } }) {
  const { t } = useLanguage();
  const key = "fac." + id;
  return (
    <article className="facility-card">
      <div className="facility-art">
        <svg viewBox="0 0 64 64" aria-hidden="true">
          <path d={path} fill="none" stroke="currentColor" strokeWidth="3"
            strokeLinejoin="round" strokeLinecap="round" />
        </svg>
      </div>
      <h3>{t(key)}</h3>
      <p>{t(key + ".intro")}</p>
      {tags && (
        <ul className="facility-tags">
          {tags.map(tag => <li key={tag}>{t("fac." + tag)}</li>)}
        </ul>
      )}
      {id === "ambulance" && (
        <a href={"tel:+91" + hospital.contact.phone}>
          {t("fac.call")} · +91 {hospital.contact.phone}
        </a>
      )}
      {id === "robot" && <Link to="/specialities/orthopaedics">{t("Orthopaedics")} →</Link>}
      {id === "preservation" && (
        <Link to="/specialities/mother-care/infertility">{t("specialities.fertility")} →</Link>
      )}
      {detail && (
        <details>
          <summary aria-label={t("fac." + detail) + " · " + t(key)}>{t("fac." + detail)}</summary>
          <p>{t(key + ".tip")}</p>
          {id === "booking" && <Link to="/appointment">{t("Book Appointment")} →</Link>}
        </details>
      )}
    </article>
  );
}

export default function FacilitiesPage() {
  const { t } = useLanguage();
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase().replace(/[-\s]/g, "");
  const groups = facilityGroups.filter(group => !category || category === group.id)
    .map(group => ({
      ...group,
      items: group.items.filter(({ id, tags = [] }) => ["en", "hi"].some(language =>
        [id, ...tags].some(term =>
          translate(language, "fac." + term).toLowerCase().replace(/[-\s]/g, "").includes(query)
        )
      )),
    })).filter(group => group.items.length);
  const count = groups.reduce((total, group) => total + group.items.length, 0);

  return (
    <div className="facilities">
      <div className="facility-hero">
        <div>
          <h1>{t("fac.title")}</h1>
          <p>{t("fac.intro")}</p>
          <input type="search" aria-label={t("fac.search")} placeholder={t("fac.search")}
            value={search} onChange={event => setSearch(event.target.value)} />
        </div>
        <HospitalArt />
      </div>
      <div className="facility-filters" role="group" aria-label={t("fac.filters")}>
        {["", ...facilityGroups.map(group => group.id)].map(id => (
          <button key={id} aria-pressed={category === id} onClick={() => setCategory(id)}>
            {t(id ? "fac." + id : "directory.all")}
          </button>
        ))}
      </div>
      <p role="status">{count ? t(count === 1 ? "fac.one" : "fac.count", { count }) : t("fac.empty")}</p>
      {!count && <button onClick={() => { setSearch(""); setCategory(""); }}>{t("directory.reset")}</button>}
      {groups.map(group => (
        <section key={group.id} data-category={group.id} aria-labelledby={"fac-" + group.id}>
          <h2 id={"fac-" + group.id}>{t("fac." + group.id)}</h2>
          <div className="facility-grid">
            {group.items.map(item => <FacilityCard key={item.id} item={item} />)}
          </div>
        </section>
      ))}
    </div>
  );
}
