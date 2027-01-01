import { useLanguage } from "../i18n/useLanguage";
import { Link } from "react-router-dom";
import { hospital } from "../config/hospital";
import SocialLinks from "./SocialLinks";
import "./Footer.css";

function ContactLine({ path, children }) {
  return (
    <div className="footer-line">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
        strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={path} />
      </svg>
      <div>{children}</div>
    </div>
  );
}

export default function Footer() {
  const { language, t } = useLanguage();
  const { contact } = hospital;
  return (
    <footer className="site-footer">
      <div className="brand-container footer-grid">
        <div className="footer-identity">
          <Link to="/" aria-label={t(hospital.name)}>
            <img src="/branding/logo/pmcc-logo_2_web.png" alt="" />
            <img src={language === "hi" ? "/branding/name/PMCCH_Hindi_web.png" : "/branding/name/PMCCH_English_web.png"} alt="" />
          </Link>
          <p><Link to="/branches/lanka">{t("Lanka")}</Link> · <Link to="/branches/ramnagar">{t("Ramnagar")}</Link></p>
        </div>

        <nav aria-label={t("Patient services")}>
          <h2>{t("Patient Services")}</h2>
          <Link to="/appointment">{t("Book Appointment")}</Link>
          <Link to="/appointment/manage">{t("Manage Appointment")}</Link>
          <Link to="/contact">{t("Contact Us")}</Link>
        </nav>

        <nav aria-label={t("Quick links")}>
          <h2>{t("Quick Links")}</h2>
          <Link to="/specialities/mother-care">{t("Mother Care")}</Link>
          <Link to="/specialities/child-care">{t("Child Care")}</Link>
          <Link to="/careers">{t("news.careers")}</Link>
        </nav>

        <section id="contact" aria-labelledby="footer-contact-title">
          <h2 id="footer-contact-title">{t("Contact Us")}</h2>
          <ContactLine path="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z">
            <address>{t(contact.address)}</address>
          </ContactLine>
          <ContactLine path="M4 3h4l2 5-3 2a17 17 0 0 0 7 7l2-3 5 2v4a2 2 0 0 1-2 2A19 19 0 0 1 2 5a2 2 0 0 1 2-2Z">
            <a href={`tel:+91${contact.phone}`}>+91 {contact.phone}</a>
            <span aria-hidden="true"> · </span>
            <a href={`tel:+91${contact.telephone.replace(/\D/g, "").replace(/^0/, "")}`}>{contact.telephone}</a>
          </ContactLine>
          <ContactLine path="M3 5h18v14H3ZM3 6l9 7 9-7">
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </ContactLine>
          <SocialLinks />
        </section>
      </div>
      <div className="brand-container footer-base">
        <small>© {new Date().getFullYear()} {t(hospital.name)}{t(". All rights reserved.")}</small>
      </div>
    </footer>
  );
}
