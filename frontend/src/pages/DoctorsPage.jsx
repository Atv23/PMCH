import { useRef, useState } from "react";
import SpecialistAvatar from "../components/SpecialistAvatar";
import { specialistPlaceholders } from "../config/specialists";
import { useLanguage } from "../i18n/useLanguage";
import "./DoctorsPage.css";

const filters = [
  ["", "directory.all"],
  ["mother-care", "Mother Care"],
  ["infertility", "specialities.fertility"],
  ["child-care", "Child Care"],
  ["orthopaedics", "Orthopaedics"],
];

function Details({ fields }) {
  const { t } = useLanguage();
  return (
    <dl>
      {fields.map(key => (
        <div key={key}>
          <dt>{t(key)}</dt>
          <dd>{t("specialists.pending")}</dd>
        </div>
      ))}
    </dl>
  );
}

function DoctorCard({ doctor, name }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const title = "profile-" + doctor.id;
  const portrait = (
    <div className="doctor-portrait">
      <small>{t("specialists.placeholder")}</small>
      <SpecialistAvatar />
    </div>
  );

  return (
    <article data-group={doctor.page}>
      {portrait}
      <div className="doctor-info">
        <h2>{name}</h2>
        <strong>{t(doctor.field)}</strong>
        <Details fields={["specialists.qualifications", "directory.centre"]} />
        <button className="doctor-open" aria-haspopup="dialog"
          aria-label={t("specialists.profile") + " · " + name}
          onClick={() => { setOpen(true); dialog.current.showModal(); }}>
          {t("specialists.profile")} <span aria-hidden="true">→</span>
        </button>
      </div>
      <dialog ref={dialog} aria-labelledby={title} onClose={() => setOpen(false)}>
        <button className="doctor-close" aria-label={t("about.close")}
          onClick={() => dialog.current.close()}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5l10 10M15 5L5 15" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
        {open && <>
          {portrait}
          <div className="doctor-info">
            <h2 id={title}>{name}</h2>
            <strong>{t(doctor.field)}</strong>
            <Details fields={["specialists.qualifications", "specialists.experience",
              "directory.expertise", "directory.languages", "directory.awards"]} />
            <h3>{t("directory.visit")}</h3>
            <Details fields={["directory.centre", "directory.hours"]} />
            <button disabled>{t("Book Appointment")}</button>
          </div>
        </>}
      </dialog>
    </article>
  );
}

export default function DoctorsPage() {
  const { t } = useLanguage();
  const [filter, setFilter] = useState("");
  const [search, setSearch] = useState("");
  const query = search.trim().toLowerCase();
  const results = specialistPlaceholders.map((doctor, index) => ({
    doctor, name: t("specialists.name", { number: String(index + 1).padStart(2, "0") }),
  })).filter(({ doctor, name }) =>
    (!filter || filter === doctor.page) &&
    [name, t(doctor.field)].some(value => value.toLowerCase().includes(query))
  );

  return (
    <section className="directory" aria-labelledby="directory-title">
      <div className="directory-heading">
        <h1 id="directory-title">{t("directory.title")}</h1>
        <input type="search" value={search} onChange={event => setSearch(event.target.value)}
          aria-label={t("directory.search")} placeholder={t("directory.search")} />
      </div>
      <p>{t("specialists.notice")}</p>
      <div className="directory-filters">
        {filters.map(([id, label]) => (
          <button key={id} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {t(label)}
          </button>
        ))}
      </div>
      <p role="status">{results.length ? t("directory.count", { count: results.length }) : t("directory.empty")}</p>
      {!results.length && (
        <button onClick={() => { setSearch(""); setFilter(""); }}>{t("directory.reset")}</button>
      )}
      <div className="doctor-grid">
        {results.map(({ doctor, name }) => <DoctorCard key={doctor.id} doctor={doctor} name={name} />)}
      </div>
    </section>
  );
}
