import RaiAppointment from "../components/RaiAppointment";
import { useRef, useState } from "react";
import SpecialistAvatar from "../components/SpecialistAvatar";
import { doctors, matchesSpeciality } from "../config/specialists";
import { useLanguage } from "../i18n/useLanguage";
import { translate } from "../i18n/translations";
import { Link, useSearchParams } from "react-router-dom";
import { hospital } from "../config/hospital";
import "./DoctorsPage.css";

const filters = [
  ["", "directory.all"],
  ["mother-care", "Mother Care"],
  ["infertility", "specialities.fertility"],
  ["child-care", "Child Care"],
  ["orthopaedics", "Orthopaedics"],
  ["surgery", "directory.surgery"],
  ["psychiatry", "specialities.psychiatry"],
];

function Details({ doctor, profile = false }) {
  const { t } = useLanguage();
  const rows = [
    ["specialists.qualifications", doctor.qualification && t(doctor.name + ".qual")],
    ["directory.centre", t(doctor.centre)],
    ["directory.registration", profile && doctor.registration],
    ["directory.expertise", profile && doctor.focus && t(doctor.name + ".focus")],
    ["specialists.experience", profile && doctor.experience && t(doctor.name + ".experience")],
    ["directory.hours", profile && (doctor.ramnagar ? t("directory.bothHours", { hours: t("hospital.opd") }) : t(doctor.appointmentPhone ? "rai.hours" : "directory.call"))],
  ];
  return <dl>{rows.filter(([, value]) => value).map(([label, value]) => (
    <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>
  ))}</dl>;
}

function DoctorCard({ doctor, name }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const [open, setOpen] = useState(false);
  const title = "profile-" + doctor.id;
  const portrait = (
    <div className="doctor-portrait">
      <SpecialistAvatar />
    </div>
  );

  return (
    <article data-group={doctor.page}>
      {portrait}
      <div className="doctor-info">
        <h2>{name}</h2>
        <strong>{t(doctor.field)}</strong>
        <Details doctor={doctor} />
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
            <Details doctor={doctor} profile />
            {doctor.page === "psychiatry" && (
              <p><Link to="/specialities/psychiatry">{t("specialities.mentalHealth")} →</Link></p>
            )}
            {doctor.online
              ? <Link className="brand-cta" to="/appointment">{t("Book Appointment")}</Link>
              : doctor.appointmentPhone ? <RaiAppointment className="brand-cta" />
              : <a className="brand-cta" href={"tel:+91" + hospital.contact.phone}>{t("branch.ask")}</a>}
          </div>
        </>}
      </dialog>
    </article>
  );
}

export default function DoctorsPage() {
  const { t } = useLanguage();
  const [filter, setFilter] = useState("");
  const [params] = useSearchParams();
  const [search, setSearch] = useState(() => {
    const doctor = doctors.find(item => item.id === params.get("doctor"));
    return doctor ? t(doctor.name) : "";
  });
  const query = search.trim().toLowerCase();
  const results = doctors.filter(doctor => matchesSpeciality(doctor, filter) &&
    ["en", "hi"].some(lang => [doctor.name, doctor.field,
      filters.find(([page]) => page === doctor.page)?.[1],
      doctor.focus && doctor.name + ".focus"].filter(Boolean)
      .some(key => translate(lang, key).toLowerCase().includes(query))));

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
        {results.map(doctor => <DoctorCard key={doctor.id} doctor={doctor} name={t(doctor.name)} />)}
      </div>
    </section>
  );
}
