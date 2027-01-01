import { Link, useSearchParams } from "react-router-dom";
import { useRef, useState } from "react";
import { galleryCategories, galleryItems } from "../config/gallery";
import { useLanguage } from "../i18n/useLanguage";
import "./GalleryPage.css";

const illustration = item => "/gallery/samples/" + item.id + ".svg";

export default function GalleryPage() {
  const { t } = useLanguage();
  const [category, setCategory] = useState("all");
  const [type, setType] = useState("any");
  const [index, setIndex] = useState(null);
  const dialog = useRef(null);
  const [params] = useSearchParams();
  if (!import.meta.env.DEV) return (
    <section className="gallery-page">
      <h1>{t("gallery.title")}</h1>
      <p>{t("gallery.soon")}</p>
    </section>
  );
  const album = galleryItems.find(item => item.type === "photo" && item.id === params.get("album"));
  const covers = galleryItems.filter(item =>
    (category === "all" || category === item.category) &&
    (type === "any" || type === item.type)
  );
  const items = album ? Array.from({ length: album.count }, (_, i) => ({
    id: i ? album.id + "-" + (i + 1) : album.id,
    type: "photo",
  })) : covers.filter(item => item.type === "video");
  const current = items[index];
  const caption = (item, i) => album
    ? t("gallery." + album.id) + " · " + t("gallery.number", { number: i + 1 })
    : t("gallery." + item.id);

  function move(delta) {
    setIndex(previous => (previous + delta + items.length) % items.length);
  }

  return (
    <section className="gallery-page" aria-labelledby="gallery-title">
      {album && <Link className="gallery-back" to="/gallery" replace>← {t("gallery.back")}</Link>}
      <div className="gallery-heading">
        <h1 id="gallery-title">{t(album ? "gallery." + album.id : "gallery.title")}</h1>
        {!album && (
          <div className="gallery-media" role="group" aria-label={t("gallery.media")}>
            {[
              ["any", "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"],
              ["photo", "M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2zM3 17l6-6 4 4 3-3 5 5M16 7a1 1 0 1 0 0 2 1 1 0 1 0 0-2"],
              ["video", "M4 5h10q2 0 2 2v10q0 2-2 2H4q-2 0-2-2V7q0-2 2-2zM16 10l6-4v12l-6-4"],
            ].map(([key, path]) => (
              <button key={key} aria-pressed={type === key} onClick={() => setType(key)}>
                <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                  <path d={path} stroke="currentColor" fill="none" strokeWidth="1.8" strokeLinejoin="round" />
                </svg>
                {t("gallery." + key)}
              </button>
            ))}
          </div>
        )}
      </div>
      <p className="gallery-notice">{t("gallery.notice")}</p>
      {!album && <div className="gallery-filters" role="group" aria-label={t("gallery.category")}>
        {galleryCategories.map(key => (
          <button key={key} aria-pressed={category === key} onClick={() => setCategory(key)}>
            {t("gallery." + key)}
          </button>
        ))}
      </div>}
      {!album && !covers.length && (
        <div role="status">
          <p>{t("gallery.empty")}</p>
          <button onClick={() => { setCategory("all"); setType("any"); }}>{t("directory.reset")}</button>
        </div>
      )}
      <div className={album ? "gallery-photos" : "gallery-mosaic"}>
        {(album ? items : covers).map((item, position) => {
          const image = <img src={illustration(item)} alt="" loading={position < 3 ? "eager" : "lazy"} />;
          if (!album && item.type === "photo") {
            return (
              <Link key={item.id} className="gallery-tile" to={"?album=" + item.id}>
                {image}
                <span>{t("gallery." + item.id)}</span>
                <small>{t("gallery.count", { count: item.count })}</small>
              </Link>
            );
          }
          return (
            <button key={item.id} className="gallery-tile" aria-haspopup="dialog"
              onClick={() => { setIndex(items.indexOf(item)); dialog.current.showModal(); }}>
              {image}
              <span>{album ? t("gallery.number", { number: position + 1 }) : t("gallery." + item.id)}</span>
              {item.type === "video" && <small>{t("gallery.clip")}</small>}
            </button>
          );
        })}
      </div>
      <dialog className="gallery-viewer" ref={dialog} aria-labelledby="gallery-caption"
        onClose={() => setIndex(null)}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") move(-1);
          if (event.key === "ArrowRight") move(1);
        }}>
        <button className="gallery-close" aria-label={t("about.close")} onClick={() => dialog.current.close()}>
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
          </svg>
        </button>
        {current && <>
          <img src={illustration(current)} alt="" />
          <div className="gallery-controls">
            {items.length > 1 && <button aria-label={t("gallery.prev")} onClick={() => move(-1)}>←</button>}
            <div aria-live="polite">
              <strong id="gallery-caption">{caption(current, index)}</strong>
              <small>{t(current.type === "video" ? "gallery.clip" : "gallery.sample")} · {index + 1} / {items.length}</small>
            </div>
            {items.length > 1 && <button aria-label={t("gallery.next")} onClick={() => move(1)}>→</button>}
          </div>
        </>}
      </dialog>
    </section>
  );
}
