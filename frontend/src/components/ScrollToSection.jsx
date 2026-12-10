
import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export default function ScrollToSection() {
  const { pathname, hash, key } = useLocation();

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      if (!hash) {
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
  }, [pathname, hash, key]);

  return null;
}
