import { createContext, useContext } from "react";
import { translate } from "./translations";

// Standalone components default to English. The application mounts LanguageProvider.
export const LanguageContext = createContext({
  language: "en",
  t: (key, values) => translate("en", key, values),
});

export function useLanguage() {
  return useContext(LanguageContext);
}
