
import { useEffect } from "react";
import { hospital, branches } from "../config/hospital";
import { specialities } from "../config/specialities";
import { useLanguage } from "../i18n/useLanguage";
import { useLocation } from "react-router-dom";

const pages = {
  "/": "seo.home", "/about": "navigation.about", "/doctors": "directory.title",
  "/specialities": "specialities.all", "/specialities/mother-care/infertility": "specialities.fertility",
  "/facilities": "fac.title", "/gallery": "gallery.title", "/contact": "Contact Us",
  "/news": "news.title", "/careers": "news.careers", "/staff": "Staff Portal",
  "/appointment": "Book an Appointment", "/appointment/manage": "Manage Appointment",
  ...Object.fromEntries(specialities.map(item => ["/specialities/" + item.id, item.name])),
};

export default function ScrollToSection() {
  const { t } = useLanguage();
  const { pathname, hash, key, state } = useLocation();
  useEffect(() => {
    const path = pathname.toLowerCase().replace(/\/$/, "") || "/";
    const branch = branches.find(item => path === "/branches/" + item.id);
    const title = branch ? t("branch.title", { name: t(branch.name) }) : t(pages[path] ?? "Page not found");
    document.title = title + " | " + t(hospital.name) + " | " + hospital.abbreviation;
    document.querySelector('meta[name="description"]')?.setAttribute("content", title + " · " + t("seo.description"));
  }, [pathname, t]);

  useEffect(() => {
    if (state?.keepScroll) return;
    const frameId = window.requestAnimationFrame(() => {
      if (!hash) {
        document.getElementById("main-content")?.focus({ preventScroll: true });
        window.scrollTo({
          top: 0,
          left: 0,
          behavior: "instant",
        });

        return;
      }

      const target = document.getElementById(hash.slice(1));

      if (!target) {
        return;
      }
      if (hash === "#main-content") target.focus({ preventScroll: true });

      const header = document.querySelector(".site-header");
      const headerHeight = header?.getBoundingClientRect().height ?? 0;

      const targetPosition =
        target.getBoundingClientRect().top +
        window.scrollY -
        headerHeight -
        12;

      window.scrollTo({
        top: Math.max(0, targetPosition),
        behavior: "instant",
      });
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [pathname, hash, key, state]);

  return null;
}
