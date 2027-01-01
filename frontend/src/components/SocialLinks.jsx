import { social } from "../config/hospital";
import { useLanguage } from "../i18n/useLanguage";

export default function SocialLinks() {
  const { t } = useLanguage();
  return <div className="social-links">
    <strong>{t("social.follow")}</strong>
    {Object.entries(social).map(([key, url]) => (
      <a key={key} href={url} target="_blank" rel="noopener noreferrer">{t("social." + key)} ↗</a>
    ))}
  </div>;
}
