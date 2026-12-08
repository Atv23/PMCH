
import { useState } from 'react';
import { doctors } from '../config/doctors';

export default function DoctorSelect({
  value,
  onChange,
  error,
}) {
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
                {selectedDoctor.name}
              </span>

              <span className="doctor-specialization">
                {selectedDoctor.specialization}
              </span>
            </>
          ) : (
            <span>Choose a doctor</span>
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
              {doctor.name}
            </span>

            <span className="doctor-specialization">
              {doctor.specialization}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
