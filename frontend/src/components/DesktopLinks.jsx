import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";

function Upcoming({ children }) {
  return (
    <button type="button" aria-disabled="true" className="upcoming-link"
      aria-description="Coming soon">
      {children}
    </button>
  );
}

function Dropdown({ label, children, active }) {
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
        {label}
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

export default function DesktopLinks() {
  const { hash, key } = useLocation();
  return (
    <div className="desktop-links" key={key}>
      <Upcoming>About Us</Upcoming>
      <Dropdown label="Branches">
        <Upcoming>Lanka</Upcoming>
        <Upcoming>Ramnagar</Upcoming>
      </Dropdown>
      <Dropdown label="Specialities" active={["#mother-care", "#child-care", "#orthopaedics"].includes(hash)}>
        <Link to="/#mother-care">Mother Care</Link>
        <Link to="/#child-care">Child Care</Link>
        <Link to="/#orthopaedics">Orthopaedics</Link>
      </Dropdown>
      <Upcoming>Doctors</Upcoming>
      <Upcoming>Facilities</Upcoming>
      <Upcoming>Gallery</Upcoming>
      <Upcoming>News</Upcoming>
    </div>
  );
}
