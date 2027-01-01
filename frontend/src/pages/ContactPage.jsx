import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SocialLinks from "../components/SocialLinks";
import { branchMap, branches, hospital } from "../config/hospital";
import { useLanguage } from "../i18n/useLanguage";
import "./ContactPage.css";
import ContactForms from "../components/ContactForms";

const { phone, telephone, email } = hospital.contact;
const channels = [
  {
    label: "Reception", text: "+91 " + phone, href: "tel:+91" + phone,
    path: "M5 3H9L11 8L8 11Q10 15 14 16L17 13L22 15V19Q22 22 19 22Q5 20 2 6Q2 3 5 3Z",
  },
  {
    label: "contact.landline", text: telephone, href: "tel:+91" + telephone.slice(1).replace(/\D/g, ""),
    path: "M3 9V6Q12 0 21 6V9H16V7H8V9H3ZM8 12H16L20 17V21H4V17ZM10 17H14",
  },
  {
    label: "contact.email", text: email, href: "mailto:" + email,
    path: "M2 5H22V19H2ZM2 6L12 13L22 6",
  },
];

function LocationDetails() {
  const { t, language } = useLanguage();
  const [params, setParams] = useSearchParams();
  const branch = branches.find(item => item.id === params.get("branch")) ?? branches[0];
  const { address } = branch;
  const [status, setStatus] = useState("");

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(t(address));
      setStatus("contact.copied");
    } catch {
      setStatus("contact.manual");
    }
  }

  return (
    <section className="contact-location" aria-labelledby="location-heading">
      <div className="contact-map">
        <iframe
          title={t(branch.name) + " · Google Maps"}
          src={`https://www.google.com/maps?cid=${branch.mapCid}&output=embed&hl=${language}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          allowFullScreen
        />
      </div>
      <div className="contact-branch-info">
        <div className="contact-tabs" role="group" aria-label={t("contact.locations")}>
          {branches.map(item => (
            <button key={item.id} aria-pressed={branch.id === item.id}
              onClick={() => { setParams({ branch: item.id }, { replace: true, preventScrollReset: true, state: { keepScroll: true } }); setStatus(""); }}>
              {t(item.name)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h2 id="location-heading">{t(branch.name)}</h2>
          <p>{address ? t(address) : t("contact.pending")}</p>
        </div>
        <p className="contact-hours">{t(branch.onlineBooking ? hospital.contact.workingHours : "hospital.call")}</p>
        {!branch.onlineBooking && <p>{t("branch.local")} · <a href={"tel:+91" + branch.telephone.slice(1).replace(/\D/g, "")}>{branch.telephone}</a></p>}
        <div className="contact-actions">
          <a href={branchMap(branch)} rel="noopener noreferrer" target="_blank">{t(branch.mapUrl ? "contact.directions" : "branch.search")} ↗</a>
          {address && <button onClick={copyAddress}>{t("contact.copy")}</button>}
        </div>
        {!branch.mapUrl && <small>{t("branch.pin")}</small>}
        <div role="status">{status && t(status)}</div>
      </div>
    </section>
  );
}

export default function ContactPage() {
  const { t } = useLanguage();
  return (
    <div className="contact-page">
      <h1>{t("Contact Us")}</h1>
      <p>{t("contact.intro")}</p>
      <div className="contact-channels">
        {channels.map(({ label, text, href, path }) => (
          <a key={label} href={href}>
            <svg width="42" height="42" viewBox="0 0 24 24" aria-hidden="true">
              <path d={path} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
            <span><small>{t(label)}</small><bdi dir="ltr">{text}</bdi></span>
          </a>
        ))}
      </div>
      <LocationDetails />
      <SocialLinks />
      <ContactForms />
      <div className="contact-book">
        <h2>{t("contact.consult")}</h2>
        <Link to="/appointment">{t("Book Appointment")} <span aria-hidden="true">→</span></Link>
      </div>
    </div>
  );
}
