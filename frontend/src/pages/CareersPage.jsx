import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { normalizePhone, validPhone } from "../config/phone";
import { hospital } from "../config/hospital";
import { useLanguage } from "../i18n/useLanguage";
import "./CareersPage.css";

const samples = ["nurse", "lab", "reception"];

function JobApplications({ showSamples }) {
  const { t } = useLanguage();
  const [job, setJob] = useState(null);
  const application = useRef(null);
  const fileInput = useRef(null);
  const [filename, setFilename] = useState("");
  const [draft, setDraft] = useState(null);
  const [status, setStatus] = useState("");
  const sending = status === "messageForm.sending";
  const title = job && job !== "other" ? t("careers." + job) : "";

  function apply(id) {
    setStatus("");
    setDraft(null);
    setJob(id);
    requestAnimationFrame(() => {
      application.current?.scrollIntoView?.({ block: "start" });
      application.current?.querySelector("input:not([readonly]):not([hidden])")?.focus({ preventScroll: true });
    });
  }

  function preview(event) {
    event.preventDefault();
    if (sending) return;
    const data = new FormData(event.currentTarget);
    const invalid = ["role", "name", "phone"].find(field => field === "phone"
      ? !validPhone(data.get(field)) : !data.get(field).trim());
    if (invalid) {
      setStatus("careers.required");
      event.currentTarget.elements.namedItem(invalid).focus();
      return;
    }
    const cv = event.currentTarget.elements.namedItem("cv").files[0];
    if (cv && (cv.type !== "application/pdf" || !cv.size || cv.size > 1048576)) {
      setStatus("careers.badFile");
      return;
    }
    setStatus("");
    setDraft({
      role: data.get("role").trim(),
      name: data.get("name").trim(),
      phone: normalizePhone(data.get("phone")).replace(/^\+/, ""),
      skills: data.get("skills").trim(),
      website: data.get("website"),
      cv,
    });
  }

  async function send() {
    if (!draft || sending) return;
    const { cv, ...details } = draft;
    details.role = title || draft.role;
    const body = new FormData();
    body.append("application", new Blob([JSON.stringify(details)], { type: "application/json" }));
    if (cv) body.append("cv", cv, "CV.pdf");
    setStatus("messageForm.sending");
    try {
      const response = await fetch("/api/careers/applications", {
        method: "POST", body, signal: AbortSignal.timeout(45000),
      });
      if (response.status === 204) {
        application.current.querySelector("form").reset();
        setDraft(null);
        setFilename("");
        setStatus("careers.sent");
      } else {
        const errors = { 400: "careers.invalid", 413: "careers.badFile", 429: "messageForm.busy", 503: "messageForm.unavailable" };
        setStatus(errors[response.status] || "careers.failed");
      }
    } catch {
      setStatus("careers.failed");
    }
  }

  return (
    <>
      <p className="career-notice">{t(showSamples ? "careers.sample" : "careers.empty")}</p>
      {showSamples && samples.map((id, index) => (
        <details key={id} name="openings" open={index === 0}>
          <summary>
            <span><small>{t("careers." + id + ".team")}</small>{t("careers." + id)}</span>
          </summary>
          <p>{t("careers." + id + ".task")}</p>
          <p>{t("careers.pendingInfo")}</p>
          <button type="button" disabled={sending} onClick={() => apply(id)}>{t("careers.applyNow")}</button>
        </details>
      ))}
      <div className="career-future">
        <h2>{t("careers.future")}</h2>
        <button type="button" disabled={sending} onClick={() => apply("other")}>{t("careers.general")}</button>
      </div>
      {job && <section ref={application} className="career-interest">
      <h2>{t("careers.application")}</h2>
      <p>{t("careers.delivery")}</p>
      <form noValidate onSubmit={preview} onChange={() => { setDraft(null); setStatus(""); }} autoComplete="off">
        <fieldset disabled={sending}>
        <input name="website" hidden tabIndex={-1} />
        <label>{t("careers.role")}
          {job === "other" ? <input key="other" name="role" required pattern=".*\S.*" maxLength={100} /> :
            <input key="job" name="role" value={title} readOnly />}
        </label>
        <label>{t("messageForm.name")}
          <input name="name" required pattern=".*\S.*" maxLength={100} />
        </label>
        <label>{t("messageForm.phone")}
          <input name="phone" type="tel" required maxLength={24} />
        </label>
        <div className="cv-picker">
          <label>
            {t("careers.cv")}
            <input ref={fileInput} name="cv" type="file" accept=".pdf,application/pdf"
              onChange={event => setFilename(event.target.files[0]?.name || "")} />
            <span aria-hidden="true">{filename || t("careers.choose")}</span>
          </label>
          {filename && <button type="button" onClick={() => {
            fileInput.current.value = "";
            setFilename("");
            setDraft(null);
            setStatus("");
          }}>{t("careers.remove")}</button>}
        </div>
        <label>{t("careers.skills")}
          <textarea name="skills" maxLength={600} rows={3} />
        </label>
        {!draft && <button type="submit">{t("careers.preview")}</button>}
        </fieldset>
      </form>
      <div role="status">
        {draft && <div className="career-draft">
          <strong>{t("careers.draft")}</strong>
          <p>{t("careers.subject")} · {job === "other" ? draft.role : title}</p>
          <p>{draft.name} · {draft.phone}</p>
          {draft.skills && <p>{draft.skills}</p>}
          <p>{draft.cv?.name || t("careers.noCv")}</p>
          <button type="button" disabled={sending} onClick={send}>{t("careers.send")}</button>
        </div>}
        {status && <p className="career-status">{t(status)}</p>}
      </div>
      </section>}
    </>
  );
}

export default function CareersPage({ showSamples = import.meta.env.DEV }) {
  const { t } = useLanguage();
  return (
    <section className="career-page">
      <header>
        <div>
          <strong>{t("news.careers")}</strong>
          <h1>{t("careers.join")}</h1>
          {t(hospital.name)}
        </div>
        <svg aria-hidden="true" viewBox="0 0 160 140">
          <g fill="#29ad9d" opacity=".45">
            <path d="M80 124Q27 75 80 5Q133 75 80 124"/>
            <path d="M80 124Q16 127 13 40Q82 55 80 124M80 124Q144 127 147 40Q78 55 80 124"/>
          </g>
          <circle cx="80" cy="83" r="29" fill="#00665e"/>
          <path stroke="white" strokeWidth="6" strokeLinecap="round" d="M80 68v30M65 83h30"/>
        </svg>
      </header>
      <h2>{t("careers.openings")}</h2>
      <JobApplications showSamples={showSamples} />
      <Link to="/news">← {t("careers.back")}</Link>
    </section>
  );
}
