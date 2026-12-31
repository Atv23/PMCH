import { useLanguage } from "../i18n/useLanguage";

import { useState } from 'react';

export default function DoctorSelect({
  doctors,
  value,
  onChange,
  error,
}) {
  const { t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);

  const selectedDoctor = doctors.find(
    (doctor) => doctor.id === value
  );

  return (
    <div
      className="doctor-select"
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setIsOpen(false);
          document.getElementById('doctorId')?.focus();
        }
      }}
    >
      <button
        id="doctorId"
        type="button"
        className="doctor-select-trigger"
        aria-expanded={isOpen}
        aria-controls="doctor-options"
        aria-labelledby="doctor-label doctor-selected"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'doctorId-error' : undefined}
        onClick={() => setIsOpen((previous) => !previous)}
      >
        <span
          id="doctor-selected"
          className="doctor-select-content"
        >
          {selectedDoctor ? (
            <>
              <span className="doctor-name">
                {t(selectedDoctor.name)}
              </span>

              <span className="doctor-specialization">
                {t(selectedDoctor.specialization)}
              </span>
            </>
          ) : (
            <span>{t("Choose a doctor")}</span>
          )}
        </span>

        <span
          className={`doctor-chevron ${isOpen ? 'open' : ''}`}
          aria-hidden="true"
        />
      </button>

      <div
        id="doctor-options"
        className="doctor-options"
        hidden={!isOpen}
        role="group"
        aria-labelledby="doctor-label"
      >
        {doctors.map((doctor) => (
          <button
            key={doctor.id}
            type="button"
            className={`doctor-option ${
              value === doctor.id ? 'selected' : ''
            }`}
            aria-pressed={value === doctor.id}
            onClick={() => {
              onChange({
                target: {
                  name: 'doctorId',
                  value: doctor.id,
                },
              });

              setIsOpen(false);
              document.getElementById('doctorId')?.focus();
            }}
          >
            <span className="doctor-name">
              {t(doctor.name)}
            </span>

            <span className="doctor-specialization">
              {t(doctor.specialization)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
