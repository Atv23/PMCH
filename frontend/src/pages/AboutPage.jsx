import { useEffect, useRef, useState } from "react";
import { hospital } from "../config/hospital";
import { useLanguage } from "../i18n/useLanguage";
import "./AboutPage.css";

const sections = ["video", "story", "photos", "registrations", "accreditations", "awards"];

function MediaPlaceholder({ label, video = false }) {
  const { t } = useLanguage();
  return (
    <span className={video ? "about-media about-video" : "about-media"}>
      <svg viewBox="0 0 40 40" width="42" height="42" fill="none" stroke="currentColor"
        strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        {video ? <path d="M37 20A17 17 0 1 1 3 20a17 17 0 1 1 34 0M16 12l12 8-12 8z" />
          : <path d="M4 6h32v28H4zM4 29l11-12 8 8 5-5 8 8M29 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0" />}
      </svg>
      <strong>{label}</strong>
      <small className="about-placeholder">{t("about.media")}</small>
    </span>
  );
}

const photoNumbers = [1, 2, 3, 4, 5];

function PhotoGallery() {
  const { t } = useLanguage();
  const strip = useRef(null);
  const dialog = useRef(null);
  const [selected, setSelected] = useState(1);
  const [range, setRange] = useState({ first: 1, last: 1 });
  const count = photoNumbers.length;

  useEffect(() => {
    const row = strip.current;
    function measure() {
      if (!row.clientWidth) return;
      const bounds = row.getBoundingClientRect();
      const visible = Array.from(row.children).filter(item => {
        const rect = item.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        return center >= bounds.left && center <= bounds.right;
      });
      if (!visible.length) return;
      const first = Number(visible[0].value);
      const last = Number(visible.at(-1).value);
      setRange(old => old.first === first && old.last === last ? old : { first, last });
    }
    const observer = window.ResizeObserver && new ResizeObserver(measure);
    observer?.observe(row);
    row.addEventListener("scroll", measure);
    measure();
    return () => {
      observer?.disconnect();
      row.removeEventListener("scroll", measure);
    };
  }, []);

  function move(direction) {
    const row = strip.current;
    const step = row.children[1].offsetLeft - row.children[0].offsetLeft;
    row.scrollBy({ left: direction * step });
  }

  return (
    <div className="about-gallery">
      <div className="photo-strip" ref={strip}>
        {photoNumbers.map(number => (
          <button type="button" key={number} value={number}
            aria-label={t("about.enlarge", { number })}
            onClick={() => {
              setSelected(number);
              dialog.current.showModal();
            }}>
            <MediaPlaceholder label={t("about.photo", { number })} />
          </button>
        ))}
      </div>
      <div className="photo-controls">
        <span aria-live="polite">
          {t("about.position", {
            position: range.first === range.last ? range.first : `${range.first}–${range.last}`,
            count,
          })}
        </span>
        <button type="button" aria-label={t("about.previous")} disabled={range.first === 1}
          onClick={() => move(-1)}>←</button>
        <button type="button" aria-label={t("about.next")} disabled={range.last === count}
          onClick={() => move(1)}>→</button>
      </div>
      <dialog ref={dialog} aria-label={t("about.photo", { number: selected })}>
        <button type="button" onClick={() => dialog.current.close()}>{t("about.close")} ×</button>
        <MediaPlaceholder label={t("about.photo", { number: selected })} />
      </dialog>
    </div>
  );
}

export default function AboutPage() {
  const { t } = useLanguage();
  return (
    <article className="brand-section about-page">
      <div className="about-hero">
        <div className="about-wrap about-grid">
          <div>
            <p className="about-branches">{t("Lanka")} · {t("Ramnagar")}</p>
            <h1 className="brand-title">{t("navigation.about")}</h1>
            <p className="about-name">{t(hospital.name)}</p>
            <small className="about-placeholder">{t("about.placeholder")}</small>
            <p>{t("about.intro")}</p>
          </div>
          <MediaPlaceholder label={t("about.exterior")} />
        </div>
      </div>
      <div className="about-wrap">
        <div className="about-grid about-values">
          {["vision", "mission"].map(key => (
            <section key={key}>
              <h2>
                <svg viewBox="0 0 32 32" width="38" height="38" fill="none"
                  stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
                  <path d={key === "vision"
                    ? "M1 16Q16-6 31 16Q16 38 1 16z M21 16a5 5 0 1 1-10 0 5 5 0 1 1 10 0"
                    : "M16 28C-10 10 9-1 16 9C23-1 42 10 16 28z M4 16h7l3-4 4 8 3-4h7"} />
                </svg>
                {t("about." + key)}
              </h2>
              <small className="about-placeholder">{t("about.placeholder")}</small>
              <p>{t("about." + key + ".text")}</p>
            </section>
          ))}
        </div>
        <section className="about-details">
          <h2>{t("about.more")}</h2>
          {sections.map(key => (
            <details key={key}>
              <summary>
                {t("about." + key)}
                <span aria-hidden="true" />
              </summary>
              {key === "photos" ? <PhotoGallery /> : key === "video" ? (
                <MediaPlaceholder label={t("about.video.text")} video />
              ) : (
                <div className="about-answer">
                  <small className="about-placeholder">{t("about.placeholder")}</small>
                  <p>{t("about." + key + ".text")}</p>
                </div>
              )}
            </details>
          ))}
        </section>
      </div>
    </article>
  );
}
