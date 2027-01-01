import { validPhone } from "../config/phone";
import { useState } from "react";
import { useLanguage } from "../i18n/useLanguage";
import "./ContactForms.css";

const fields = {
  enquiry: ["name", "phone", "email", "department", "subject", "message"],
  feedback: ["rating", "category", "location", "name", "phone", "email", "comments"],
};
const categories = ["appreciation", "suggestion", "complaint"];
const choices = { category: categories, location: ["Lanka", "Ramnagar"] };
const optional = ["phone", "email", "department", "location"];

function MessageForm({ kind, hidden }) {
  const { t } = useLanguage();
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("");
  const sending = status === "sending";
  const label = key => t("messageForm." + key);
  const required = key => (kind === "enquiry" && key === "phone") || !optional.includes(key) && !(kind === "feedback" && key === "name");
  const id = key => kind + "-" + key;

  function update(key, value) {
    setValues({ ...values, [key]: value });
    setErrors({ ...errors, [key]: undefined });
    setStatus("");
  }

  async function submit(event) {
    event.preventDefault();
    if (sending) return;
    const issues = {};
    for (const key of fields[kind]) {
      const value = values[key]?.trim();
      if (!value && required(key)) issues[key] = "required";
      if (key === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        issues[key] = "invalidEmail";
      }
      if (key === "phone" && value && !validPhone(value)) {
        issues[key] = "invalidPhone";
      }
    }
    const first = Object.keys(issues)[0];
    setErrors(issues);
    if (first) {
      setStatus("");
      event.currentTarget.querySelector('[name="' + first + '"]').focus();
      return;
    }
    const website = event.currentTarget.elements.website.value;
    const payload = Object.fromEntries(fields[kind].map(key => [key, values[key]?.trim()]));
    setStatus("sending");
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, kind, website }),
        signal: AbortSignal.timeout(30000),
      });
      if (response.status === 204) {
        setValues({});
        setStatus("ready");
      } else {
        setStatus(({ 400: "invalid", 429: "busy", 503: "unavailable" })[response.status] || "failed");
      }
    } catch {
      setStatus("failed");
    }
  }

  function display(key, value) {
    if (key === "category") return label(value);
    if (key === "location") return t(value);
    if (key === "rating") return t("messageForm.stars", { number: value });
    return value;
  }

  return (
    <form hidden={hidden} aria-label={label(kind)} autoComplete="off" noValidate onSubmit={submit}>
      <input className="message-trap" name="website" tabIndex={-1} aria-hidden="true" autoComplete="off" />
      <fieldset disabled={sending}>
        <div className="message-fields">
          {fields[kind].map(key => {
            const value = values[key] || "";
            const multiline = key === "message" || key === "comments";
            const title = label(key) + (required(key) ? " *" : " (" + label("optional") + ")");
            const props = {
              id: id(key), name: key, value, required: required(key),
              "aria-invalid": Boolean(errors[key]),
              "aria-describedby": errors[key] ? id(key) + "-error" : undefined,
              onChange: event => update(key, event.target.value),
            };
            return (
              <div key={key} className={multiline || key === "rating" || key === "subject" || (kind === "feedback" && key === "name") ? "message-wide" : ""}>
                {key === "rating" ? (
                  <fieldset>
                    <legend>{title}</legend>
                    <div className="message-stars">
                      {["1", "2", "3", "4", "5"].map(number => (
                        <label key={number}>
                          <input {...props} id={id(key) + number} type="radio" value={number}
                            checked={value === number} aria-label={display(key, number)} />
                          <span aria-hidden="true">{Number(value) >= Number(number) ? "★" : "☆"}</span>
                        </label>
                      ))}
                      {value && <small>{display(key, value)}</small>}
                    </div>
                  </fieldset>
                ) : <>
                  <label htmlFor={id(key)}>{title}</label>
                  {multiline ? <textarea {...props} rows={4} maxLength={1500} /> :
                    choices[key] ? (
                      <select {...props}>
                        <option value="">{label("choose")}</option>
                        {choices[key].map(option => <option key={option} value={option}>{display(key, option)}</option>)}
                      </select>
                    ) : (
                      <input {...props} type={{ email: "email", phone: "tel" }[key] || "text"}
                        maxLength={key === "phone" ? 24 : 150} />
                    )}
                </>}
                {errors[key] && <small role="alert" id={id(key) + "-error"}>{label(errors[key])}</small>}
              </div>
            );
          })}
        </div>
        <p>{label("safety")}</p>
        <div className="contact-actions">
          <button className="message-preview" type="submit">
            {label(kind === "feedback" ? "reviewFeedback" : "reviewEnquiry")}
          </button>
          <button type="button" onClick={() => { setValues({}); setErrors({}); setStatus(""); }}>
            {label("clear")}
          </button>
        </div>
      </fieldset>
      {status && <div className="message-result" role="status" data-state={status}>{label(status)}</div>}
    </form>
  );
}

export default function ContactForms() {
  const { t } = useLanguage();
  const [active, setActive] = useState("enquiry");
  return (
    <section className="message-panel" aria-labelledby="message-heading">
      <h2 id="message-heading">{t("messageForm.title")}</h2>
      <div className="contact-tabs" role="group" aria-labelledby="message-heading">
        {Object.keys(fields).map(key => (
          <button key={key} aria-pressed={active === key} onClick={() => setActive(key)}>
            {t("messageForm." + key)}
          </button>
        ))}
      </div>
      <p>{t(active === "feedback" ? "messageForm.feedbackReply" : "messageForm.reply")}</p>
      <small>{t("messageForm.fields")}</small>
      {Object.keys(fields).map(kind => <MessageForm key={kind} kind={kind} hidden={kind !== active} />)}
    </section>
  );
}
