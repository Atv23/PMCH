import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { branches, hospital } from "../config/hospital";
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
  const { t } = useLanguage();
  const [params] = useSearchParams();
  const [branch, setBranch] = useState(() => branches.find(item => item.id === params.get("branch")) ?? branches[0]);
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
        <svg viewBox="0 0 480 260" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <rect width="480" height="260" fill="#e6efec" />
          <path fill="#c7e4cf" d="M0 0H130L90 115L0 92ZM480 160L345 203L389 260H480Z" />
          <path stroke="#acdbe7" strokeWidth="28" d="M320 -50Q275 140 510 155" fill="none" />
          <path fill="none" stroke="#fff" strokeWidth="12"
            d="M-30 223L490 12M140 -10L275 280M-10 45L490 195M58 270L158 -30M372 -10L295 270M-10 120L490 250" />
          <path fill="#00696b" stroke="#fff" strokeWidth="4" d="M240 160Q176 93 240 76Q304 93 240 160Z" />
          <circle fill="white" cx="240" cy="106" r="10" />
        </svg>
        <small>{t("contact.map")}</small>
      </div>
      <div className="contact-branch-info">
        <div className="contact-tabs" role="group" aria-label={t("contact.locations")}>
          {branches.map(item => (
            <button key={item.id} aria-pressed={branch.id === item.id}
              onClick={() => { setBranch(item); setStatus(""); }}>
              {t(item.name)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h2 id="location-heading">{t(branch.name)}</h2>
          <p>{address ? t(address) : t("contact.pending")}</p>
        </div>
        <p className="contact-hours">{t("contact.hours")}</p>
        <div className="contact-actions">
          <button disabled>{t("contact.directions")}</button>
          {address && <button onClick={copyAddress}>{t("contact.copy")}</button>}
        </div>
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
      <ContactForms />
      <div className="contact-book">
        <h2>{t("contact.consult")}</h2>
        <Link to="/appointment">{t("Book Appointment")} <span aria-hidden="true">→</span></Link>
      </div>
    </div>
  );
}
