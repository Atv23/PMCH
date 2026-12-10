import { useEffect, useState } from 'react';
import "./AppointmentPage.css";
import AppointmentForm from '../components/AppointmentForm';

import {
  fetchAppointmentSettings,
} from '../api/appointmentSettingsApi';

export default function AppointmentPage() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSettings() {
      try {
        const response = await fetchAppointmentSettings(
          controller.signal
        );

        if (!controller.signal.aborted) {
          setSettings(response);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError(
            'Appointment booking is temporarily unavailable. Please try again.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      controller.abort();
    };
  }, [retryCount]);

  function handleRetry() {
    setSettings(null);
    setError('');
    setLoading(true);

    setRetryCount((previous) => previous + 1);
  }

  return (
    <section className="appointment-section container">
      <div className="appointment-card">
        <h1>Book an Appointment</h1>

        <p>
          Enter your details and preferred appointment date
          and time to submit an appointment request.
        </p>

        {loading && (
          <div
            className="settings-loading"
            role="status"
          >
            Loading appointment settings...
          </div>
        )}

        {!loading && error && (
          <div
            className="settings-error"
            role="alert"
          >
            <p>{error}</p>

            <button
              type="button"
              className="primary-button"
              onClick={handleRetry}
            >
              Try Again
            </button>
          </div>
        )}

        {!loading && !error && settings && (
          <AppointmentForm settings={settings} />
        )}
      </div>
    </section>
  );
}
