import { useLanguage } from "../i18n/useLanguage";
import { branches } from "../config/hospital";
import { isSpecialityLocation, specialities } from "../config/specialities";
import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import "./MobileBar.css";

const icons = {
  Branches: "M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  Book: "M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-9 3v4m-2-2h4",
  Home: "M2 11 12 2l10 9h-3v10h-5v-7h-4v7H5V11Z",
  Specialities: "M7 3H4v5a5 5 0 0 0 10 0V3h-3M9 13v2a5 5 0 0 0 10 0v-3m2-2a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
  More: "M4 4h6v6H4ZM14 4h6v6h-6ZM4 14h6v6H4ZM14 14h6v6h-6Z",
};

export default function MobileBar({ panel, togglePanel, closeMenu }) {
  const { t } = useLanguage();
  const { pathname, hash } = useLocation();
  const sheet = useRef(null);
  const active = pathname === "/appointment" ? "Book"
    : pathname.startsWith("/branches/") ? "Branches"
    : isSpecialityLocation({ pathname, hash }) ? "Specialities"
    : pathname === "/" && !hash ? "Home" : "More";

  useEffect(() => {
    if (panel === "More") document.querySelector('#main-navigation a[href="/about"]')?.focus();
    else sheet.current?.focus();
  }, [panel]);

  return (
    <nav className="mobile-bar" aria-label={t("Quick navigation")}>
      {Object.entries(icons).map(([label, path]) => {
        const content = <>
          <span className="bar-icon">
            <svg viewBox="0 0 24 24" fill={label === "Home" ? "currentColor" : "none"}
              stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={path} />
            </svg>
          </span>
          {t(label)}
        </>;
        const current = active === label ? "page" : undefined;
        if (label === "Home" || label === "Book") {
          return <Link key={label} className={label === "Home" ? "bar-home" : undefined}
            to={label === "Home" ? "/" : "/appointment"} onClick={closeMenu}
            aria-current={current}>{content}</Link>;
        }
        return <button key={label} type="button" aria-current={current}
          aria-expanded={panel === label}
          aria-controls={label === "More" ? "main-navigation" : panel === label ? "quick-panel" : undefined}
          onClick={event => togglePanel(label, event)}>{content}</button>;
      })}
      {(panel === "Branches" || panel === "Specialities") && (
        <section id="quick-panel" className="quick-panel" ref={sheet} tabIndex={-1} aria-label={t(panel)}>
          <h2>{t(panel)}</h2>
          <button type="button" aria-label={t("Close panel")} onClick={() => {
            document.querySelector('.mobile-bar [aria-expanded="true"]')?.focus();
            closeMenu();
          }}>×</button>
          {panel === "Branches" ? <>
            {branches.map(({ id, name }) => (
              <Link key={id} to={"/branches/" + id} onClick={closeMenu}>{t(name)}</Link>
            ))}
          </> : <>
            <Link to="/specialities" onClick={closeMenu}>{t("specialities.all")}</Link>
            {specialities.map(({ id, name }) => (
              <Link key={id} to={"/specialities/" + id} onClick={closeMenu}>{t(name)}</Link>
            ))}
          </>}
        </section>
      )}
    </nav>
  );
}
