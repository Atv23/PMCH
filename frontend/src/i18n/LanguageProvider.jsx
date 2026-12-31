import { hospital } from "../config/hospital";
import { useEffect, useMemo, useState } from "react";
import { LanguageContext } from "./useLanguage";
import { isLanguage, translate } from "./translations";

const preferenceKey = "pmcch.language";

function initialLanguage() {
  try {
    const saved = window.localStorage.getItem(preferenceKey);
    return isLanguage(saved) ? saved : "en";
  } catch {
    return "en";
  }
}

export function LanguageProvider({ children }) {
  const [language, updateLanguage] = useState(initialLanguage);
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = translate(language, hospital.name) + " | " + hospital.abbreviation;
  }, [language]);

  const value = useMemo(() => ({
    language,
    t: (key, values) => translate(language, key, values),
    setLanguage(next) {
      if (!isLanguage(next)) return;
      updateLanguage(next);
      try {
        window.localStorage.setItem(preferenceKey, next);
      } catch {
        // Keep switching available when browser storage is blocked.
      }
    },
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}
