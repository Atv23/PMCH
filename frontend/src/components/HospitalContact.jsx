import { useLanguage } from "../i18n/useLanguage";

import { hospital } from "../config/hospital";
import "./HospitalContact.css";

export default function HospitalContact() {
  const { t } = useLanguage();
  const { contact } = hospital;

  return (
    <section
      id="contact"
      className="hospital-contact"
      aria-labelledby="contact-heading"
    >
      <div className="container contact-container">
        <div className="contact-heading">
          <h2 id="contact-heading">{t("Contact Us")}</h2>
          <p>{t(hospital.name)}</p>
        </div>

        <div className="contact-grid">
          <div className="contact-item">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="3" />
            </svg>

            <div className="contact-details">
              <h3>{t("Visit Us")}</h3>
              <address>{t(contact.address)}</address>
            </div>
          </div>

          <div className="contact-item">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.69 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.33 1.85.56 2.81.69A2 2 0 0 1 22 16.92z" />
            </svg>

            <div className="contact-details">
              <h3>{t("Call Us")}</h3>

              <a href={`tel:+91${contact.phone}`}>
                +91 {contact.phone}
              </a>

              <a
                href={`tel:+91${contact.telephone
                  .replace(/\D/g, "")
                  .replace(/^0/, "")}`}
              >
                {contact.telephone}
              </a>
            </div>
          </div>

          <div className="contact-item">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="5" width="18" height="14" rx="2" />
              <path d="m3 7 9 6 9-6" />
            </svg>

            <div className="contact-details">
              <h3>{t("Email Us")}</h3>

              <a href={`mailto:${contact.email}`}>
                {contact.email}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
