import { doctors } from "../config/specialists";
import { useLanguage } from "../i18n/useLanguage";

const phone = doctors.find(doctor => doctor.id === "rai").appointmentPhone;

export default function RaiAppointment({ className }) {
  const { t } = useLanguage();
  return (
    <a className={className} href={"tel:+91" + phone.replaceAll(" ", "")}>
      {t("rai.call")} · +91 {phone}
    </a>
  );
}
