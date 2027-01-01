import { brainPath } from "../config/brainIcon";
import { useState } from "react";
import { hospital } from "../config/hospital";
import Specialists from "../components/Specialists";
import { Link, useLocation } from "react-router-dom";
import { infertility, specialities } from "../config/specialities";
import { useLanguage } from "../i18n/useLanguage";
import "./SpecialitiesPage.css";

const icons = {
  "mother-care": "M18 31C-11 11 10-2 18 10C26-2 47 11 18 31Z M18 16v9m-4.5-4.5h9",
  "child-care": "M5 18a13 13 0 1 0 26 0a13 13 0 1 0-26 0M18 5q7 5 0 7M12 17h1m10 0h1m-10 5q4 5 8 0",
  psychiatry: brainPath,
  orthopaedics: "M6 10a4 4 0 1 1 6-5a4 4 0 1 1 4 6l9 9a4 4 0 1 1 6 5a4 4 0 1 1-6 6a4 4 0 1 1-5-6l-9-9a4 4 0 1 1-5-6Z",
};

function Flower({ id }) {
  return (
    <svg className="speciality-art" viewBox="0 0 480 360" aria-hidden="true">
      <defs>
        <linearGradient id="petal" x2=".9" y2="1">
          <stop stopColor="var(--petal-light, #fff7ef)" />
          <stop offset="1" stopColor="var(--petal, #6dcfc2)" />
        </linearGradient>
        <linearGradient id="leaf" x2=".8" y2=".9">
          <stop stopColor="var(--leaf-light, #a8e7db)" />
          <stop offset="1" stopColor="var(--leaf, #12837d)" />
        </linearGradient>
      </defs>
      <circle cx="241" cy="178" r="163" fill="#fff" opacity=".36" />
      <circle cx="241" cy="178" r="142" fill="none" stroke="white" strokeWidth="2" strokeDasharray="3 8" />
      <g transform="translate(240 188)">
        <path d="M-4 117Q-174 132-193 3Q-53 20-4 117M4 117Q174 132 193 3Q53 20 4 117" fill="url(#leaf)" />
        {[0, 43, -43, 78, -78].map(angle => (
          <path key={angle} transform={`rotate(${angle} 0 60)`} d="M0 66Q-92-10 0-149Q92-10 0 66"
            fill="url(#petal)" stroke="#fff" strokeWidth="1.6" opacity=".88" />
        ))}
        <circle cy="4" r="67" fill="#fff9f6" />
        <path transform="translate(-36 -32) scale(2)" fill="none" stroke="currentColor"
          strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" d={icons[id]} />
      </g>
      <g fill="#efb65b">
        <path d="M79 57l5 16 16 5-16 5-5 16-5-16-16-5 16-5zM383 243l4 14 14 4-14 4-4 14-4-14-14-4 14-4z" />
        <circle cx="395" cy="90" r="7" /><circle cx="56" cy="214" r="5" />
      </g>
    </svg>
  );
}

function VisitGuide({ psychiatry }) {
  const { t } = useLanguage();
  const [step, setStep] = useState("first");
  return (
    <section className="visit-guide" id="visit" tabIndex={-1}>
      <h2>{t("specialities.planning")}</h2>
      <div className="visit-steps">
        {["first", "options", "next"].map((key, i) => (
          <button key={key} type="button" aria-pressed={step === key} aria-controls="visit-answer"
            onClick={() => setStep(key)}>
            <span aria-hidden="true">0{i + 1}</span>{t("specialities." + key)}
          </button>
        ))}
      </div>
      <div className="visit-answer" id="visit-answer" aria-live="polite">
        <strong>{t("specialities.ask")}</strong>
        <p>{t("specialities." + (psychiatry ? "psychiatry." : "") + step + "Text")}</p>
        {step === "next" && <Link to="/contact">{t("Contact Us")} →</Link>}
      </div>
    </section>
  );
}

export default function SpecialitiesPage() {
  const { t } = useLanguage();
  const { pathname } = useLocation();
  const [, , id = "mother-care", topic] = pathname.toLowerCase().replace(/\/$/, "").split("/");
  const active = specialities.find(item => item.id === id);
  const fertility = topic === "infertility";
  const page = fertility ? infertility : active;
  const label = key => t("specialities." + key);

  return (
    <article className="specialities-page brand-section" data-care={id}>
      <div className="speciality-wrap">
        <h1>{label("all")}</h1>
        <nav className="speciality-tabs" aria-label={label("all")}>
          {specialities.map(item => (
            <Link key={item.id} to={"/specialities/" + item.id} data-care={item.id}
              aria-current={id === item.id ? "true" : undefined}>
              <svg viewBox="0 0 36 36" width="40" height="40" fill="none" stroke="currentColor"
                strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
                <path d={icons[item.id]} />
              </svg>
              <span>{t(item.name)}<small>{t(item.summary)}</small></span>
              <b aria-hidden="true">↓</b>
            </Link>
          ))}
        </nav>
        <section className="speciality-hero">
          <div>
            <div className="speciality-heading">
              {fertility ? <Link className="speciality-kicker" to="/specialities/mother-care">← {label("back")}</Link>
                : <span className="speciality-kicker">{t(active.name)}</span>}
              <h2>{label(page.title)}</h2>
            </div>
            <p>{label(page.intro)}</p>
            <Link className="speciality-action" to={fertility ? "#visit" : "#services"}>
              {label(fertility ? "plan" : "services")} ↓
            </Link>
          </div>
          <Flower id={id} />
        </section>
        {id === "mother-care" && !fertility && (
          <section className="fertility-feature">
            <div>
              <h2>{label("fertility")}</h2>
              <p>{label("fertilitySummary")}</p>
            </div>
            <Link className="speciality-action" to="/specialities/mother-care/infertility">
              {label("fertilityLink")} →
            </Link>
          </section>
        )}
        <div id="services" className="speciality-services" tabIndex={-1}>
          {page.groups.map(([heading, ...items]) => (
            <section key={heading}>
              <h2>{label(heading)}</h2>
              <ul>{items.map(key => <li key={key}>{label(key)}</li>)}</ul>
            </section>
          ))}
        </div>
        <p className="speciality-location">
          {id === "psychiatry" ? (
            <a href={"tel:+91" + hospital.contact.phone}>{t("fac.call")} · +91 {hospital.contact.phone}</a>
          ) : <>{label("location")} <Link to="/contact">{t("Contact Us")}</Link></>}
        </p>
        <VisitGuide key={pathname} psychiatry={id === "psychiatry"} />
        <Specialists key={topic || id} speciality={topic || id} />
      </div>
    </article>
  );
}
