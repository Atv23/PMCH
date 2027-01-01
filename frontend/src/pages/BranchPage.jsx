import RaiAppointment from "../components/RaiAppointment";
import { Link, NavLink } from "react-router-dom";
import { useRef, useState } from "react";
import { doctors } from "../config/specialists";
import { branchMap, branches, hospital } from "../config/hospital";
import { useLanguage } from "../i18n/useLanguage";
import "./BranchPage.css";

const icons = {
  reception: "M6 3H3Q2 20 21 21V16L16 14L14 16Q10 14 8 10L10 8L8 3Z",
  directions: "M12 22Q-3 8 8 3Q12 1 16 3Q27 8 12 22ZM15 10a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
  amenities: "M3 21V4H21V21M1 21H23M9 21V15H15V21M9 9H15M12 6V12",
  opd: "M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M12 6v6l4 2",
};

function BranchGallery({ branch, photos }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const [index, setIndex] = useState(0);
  const caption = i => t("gallery.number", { number: i + 1 });
  const move = step => setIndex(current => (current + step + photos.length) % photos.length);
  return (
    <section className="branch-gallery">
      <h2>{t("branch.gallery", { name: t(branch.name) })}</h2>
      {!branch.photos.length && <small>{t("branch.samples")}</small>}
      <div className="branch-thumbs">
        {photos.map((src, i) => (
          <button key={src} aria-label={caption(i)} aria-haspopup="dialog"
            onClick={() => { setIndex(i); dialog.current.showModal(); }}>
            <img src={src} alt="" loading="lazy" />
          </button>
        ))}
      </div>
      <dialog ref={dialog} aria-labelledby="branch-photo-title" onKeyDown={event => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}>
        <div>
          <strong id="branch-photo-title" aria-live="polite">{t(branch.name)} · {caption(index)} / {photos.length}</strong>
          <button aria-label={t("about.close")} onClick={() => dialog.current.close()}>×</button>
        </div>
        <img src={photos[index]} alt={caption(index)} />
        <div>
          <button aria-label={t("gallery.prev")} onClick={() => move(-1)}>←</button>
          {!branch.photos.length && <small>{t("gallery.sample")}</small>}
          <button aria-label={t("gallery.next")} onClick={() => move(1)}>→</button>
        </div>
      </dialog>
    </section>
  );
}

export default function BranchPage({ branch }) {
  const { t } = useLanguage();
  const { phone, email } = hospital.contact;
  const call = "tel:+91" + phone;
  const map = branchMap(branch);
  const local = "tel:+91" + branch.telephone.slice(1).replace(/\D/g, "");
  const photos = import.meta.env.DEV && !branch.photos.length
    ? branch.samples.map(id => "/gallery/samples/" + id + ".svg") : branch.photos;
  return (
    <section className="branch-guide">
      <nav aria-label={t("Branches")}>
        {branches.map(({ id, name }) => <NavLink key={id} to={"/branches/" + id}>{t(name)}</NavLink>)}
      </nav>
      <header>
        <div>
          <strong>{t("branch.city")}</strong>
          <h1>{t("branch.title", { name: t(branch.name) })}</h1>
          <p>{t(branch.address || "contact.pending")}</p>
          {branch.onlineBooking
            ? <Link to="/appointment">{t("branch.book")} →</Link>
            : <a href={local}>{t("branch.ask")} →</a>}
        </div>
        {photos.length > 0 && <figure>
          <img src={photos[0]} alt={t("gallery.exterior")} />
          {!branch.photos.length && <figcaption>{t("branch.sample")}</figcaption>}
        </figure>}
      </header>
      {Object.entries(icons).filter(([key]) => key !== "amenities" || branch.id === "lanka").map(([key, path]) => (
        <details key={key} open={key === "reception"}>
          <summary>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
            {t("branch." + key)}
          </summary>
          {key === "reception" && <>
            <p>{t("branch.shared")} · <a href={call}>+91 {phone}</a></p>
            <p>{t("branch.local")} · <a href={local}>{branch.telephone}</a></p>
            <p>{t("contact.email")} · <a href={"mailto:" + email}>{email}</a></p>
            {branch.id === "lanka" && <p><RaiAppointment /></p>}
            <p>{t(branch.onlineBooking ? "branch.online" : "branch.confirm")}</p>
          </>}
          {key === "directions" && (
            <p><a href={map} target="_blank" rel="noopener noreferrer">
              {t("contact.map")} ↗
            </a></p>
          )}
          {key === "amenities" && <p>{t("hospital.services")}</p>}
          {key === "opd" && <>
            <p><strong>{t(branch.onlineBooking ? hospital.contact.workingHours : "hospital.call")}</strong></p>
            <p>{doctors.filter(doctor => branch.id === "lanka" || doctor.ramnagar)
              .map(doctor => t(doctor.name)).join(" · ")}</p>
            {branch.id === "lanka" && <p>{t("hospital.teams")}</p>}
            <p><Link to="/doctors">{t("Doctors")} →</Link> · <Link to="/specialities">{t("Specialities")} →</Link></p>
          </>}
        </details>
      ))}
      {photos.length > 0 && <BranchGallery branch={branch} photos={photos} />}
      <div className="branch-actions">
        <Link to="/facilities">{t("branch.facilities")} →</Link>
        <Link to={"/contact?branch=" + branch.id}>{t("Contact Us")} →</Link>
      </div>
    </section>
  );
}
