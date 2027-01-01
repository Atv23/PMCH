import RaiAppointment from "../components/RaiAppointment";
import { Link } from "react-router-dom";
import { useRef, useState } from "react";
import { newsItems } from "../config/news";
import { useLanguage } from "../i18n/useLanguage";
import "./NewsPage.css";

function Story({ item, onRead }) {
  const { language, t } = useLanguage();
  const key = "news." + item.id;
  const title = t(key + ".title");
  const date = item.date && new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
    dateStyle: "medium", timeZone: "UTC",
  }).format(new Date(item.date));

  return (
    <article className="news-story">
      {item.image && <img src={"/gallery/samples/" + item.image + ".svg"} alt="" />}
      <div className="news-copy">
        <div className="news-meta">
          <strong data-topic={item.category}>{t("news." + item.category)}</strong>
          {date && <span>{t("news.sample")} · <time dateTime={item.date}>{date}</time></span>}
        </div>
        <h2 id={onRead ? undefined : "news-dialog-title"}>{title}</h2>
        <p>{t(key + ".intro")}</p>
        {onRead ? (
          <button className="news-read" aria-haspopup="dialog"
            aria-label={t("news.read") + " · " + title} onClick={() => onRead(item)}>
            {t("news.read")} <span aria-hidden="true">→</span>
          </button>
        ) : <p>{t(key + ".body")}</p>}
        {!onRead && item.id === "psychiatry" && (
          <><p><RaiAppointment /></p>
          <Link className="news-read" to="/specialities/psychiatry">{t("specialities.mentalHealth")} →</Link></>
        )}
      </div>
    </article>
  );
}

export default function NewsPage() {
  const { t } = useLanguage();
  const [category, setCategory] = useState("all");
  const [selected, setSelected] = useState(null);
  const viewer = useRef(null);
  const [featured, ...others] = newsItems.filter(item => category === "all" || item.category === category);

  function openStory(item) {
    setSelected(item);
    viewer.current.showModal();
  }

  return (
    <section className="news-page" aria-labelledby="news-heading">
      <h1 id="news-heading">{t("news.title")}</h1>
      {import.meta.env.DEV && <p className="news-notice">{t("news.notice")}</p>}
      <div className="news-filters" role="group" aria-label={t("news.filters")}>
        {["all", "notices", "services", "articles"].filter(key => key === "all" || newsItems.some(item => item.category === key)).map(key => (
          <button key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>
            {t("news." + key)}
          </button>
        ))}
      </div>
      {featured && <Story item={featured} onRead={openStory} />}
      <aside className="news-join" aria-labelledby="join-title">
        <svg width="44" height="44" viewBox="0 0 48 48" fill="none" stroke="currentColor"
          strokeWidth="2.5" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="14" width="40" height="28" rx="5" />
          <path d="M16 14V9Q16 6 19 6H29Q32 6 32 9V14M4 23Q24 34 44 23M24 24V33" />
        </svg>
        <div>
          <h2 id="join-title">{t("news.join")}</h2>
          <p>{t("news.joinText")}</p>
        </div>
        <Link className="careers-link" to="/careers">{t("news.explore")} <span aria-hidden="true">→</span></Link>
      </aside>
      <div className="news-grid">
        {others.map(item => <Story key={item.id} item={item} onRead={openStory} />)}
      </div>
      <dialog ref={viewer} aria-labelledby="news-dialog-title" onClose={() => setSelected(null)}>
        <button className="news-close" aria-label={t("about.close")} onClick={() => viewer.current.close()}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
        {selected && <Story item={selected} />}
      </dialog>
    </section>
  );
}
