import en from "./en";
import hi from "./hi";

const messages = { en, hi };

export function isLanguage(value) {
  return typeof value === "string" && Object.hasOwn(messages, value);
}

export function translate(language, key, values) {
  const dictionary = isLanguage(language) ? messages[language] : en;
  const text = Object.hasOwn(dictionary, key) ? dictionary[key]
    : Object.hasOwn(en, key) ? en[key] : key;
  if (!values) return text;
  return text.replace(/\{(\w+)\}/g, (match, name) =>
    Object.hasOwn(values, name) ? values[name] : match);
}
