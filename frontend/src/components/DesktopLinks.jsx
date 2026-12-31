import { useLanguage } from "../i18n/useLanguage";
import { isSpecialityLocation, specialities } from "../config/specialities";
import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";

function Upcoming({ children }) {
  const { t } = useLanguage();
  return (
    <button type="button" aria-disabled="true" className="upcoming-link"
      aria-description={t("Coming soon")}>
      {children}
    </button>
  );
}

function Dropdown({ label, children, active }) {
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const group = useRef(null);
  const trigger = useRef(null);
  const id = `desktop-${label.toLowerCase()}`;

  useEffect(() => {
    if (!open) return;
    function dismiss(event) {
      if (!group.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  return (
    <div className="nav-group" ref={group}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={event => {
        if (open && event.key === "Escape") {
          setOpen(false);
          trigger.current.focus();
        }
      }}>
      <button type="button" ref={trigger} aria-expanded={open} aria-controls={id}
        className={active ? "active" : undefined}
        onClick={() => setOpen(!open)}>
        {t(label)}
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true">
          <path d="m2 4 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" />
        </svg>
      </button>
      <div className="nav-panel" id={id} hidden={!open}>
        {children}
      </div>
    </div>
  );
}

export default function DesktopLinks({ closeMenu }) {
  const { t } = useLanguage();
  const location = useLocation();
  return (
    <div className="desktop-links" key={location.key}>
      <Dropdown label="Branches">
        <Upcoming>{t("Lanka")}</Upcoming>
        <Upcoming>{t("Ramnagar")}</Upcoming>
      </Dropdown>
      <Dropdown label="Specialities" active={isSpecialityLocation(location)}>
        <Link to="/specialities">{t("specialities.all")}</Link>
        {specialities.map(({ id, name }) => (
          <Link key={id} to={"/specialities/" + id}>{t(name)}</Link>
        ))}
      </Dropdown>
      <NavLink to="/doctors" onClick={closeMenu}>{t("Doctors")}</NavLink>
      <NavLink to="/facilities" onClick={closeMenu}>{t("Facilities")}</NavLink>
      <NavLink to="/gallery" onClick={closeMenu}>{t("Gallery")}</NavLink>
      <NavLink to="/news" onClick={closeMenu}>{t("Updates")}</NavLink>
    </div>
  );
}
