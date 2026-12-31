import { useLanguage } from "../i18n/useLanguage";
import { useEffect, useRef, useState } from "react";
import { StaffApiError, verifyStaffAccess } from "../api/staffApi";
import "./StaffAccessModal.css";

export default function StaffAccessModal({
  onAuthorized,
  onCancel,
}) {
  const { t } = useLanguage();
  const dialogRef = useRef(null);
  const passwordRef = useRef(null);

  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog.open) {
      dialog.showModal();
    }

    passwordRef.current?.focus();

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, []);

  function handleCancel() {
    if (busy) {
      return;
    }

    setPassword("");
    setError("");
    onCancel();
  }

  function handleEscape(event) {
    event.preventDefault();
    handleCancel();
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (busy || !password) {
      return;
    }

    setBusy(true);
    setError("");

    try {
      await verifyStaffAccess(password);

      setPassword("");
      onAuthorized();
    } catch (requestError) {
      setPassword("");

      setError(
        requestError instanceof StaffApiError
          ? requestError.message
          : "Unable to verify staff access. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="staff-access-modal"
      aria-labelledby="staff-access-title"
      aria-describedby="staff-access-description"
      onCancel={handleEscape}
    >
      <div className="staff-access-modal-content">
        <div className="staff-access-modal-header">
          <div
            className="staff-access-modal-icon"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <rect
                x="5"
                y="11"
                width="14"
                height="10"
                rx="2"
              />
              <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              <path d="M12 15v2" />
            </svg>
          </div>

          <button
            type="button"
            className="staff-access-modal-close"
            aria-label={t("Close staff access dialog")}
            onClick={handleCancel}
            disabled={busy}
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path d="m6 6 12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <h2 id="staff-access-title">
          {t("Restricted Staff Access")}
        </h2>

        <p
          id="staff-access-description"
          className="staff-access-modal-description"
        >
          {t("Enter the staff access password to continue to the staff login page.")}
        </p>

        <form
          className="staff-access-modal-form"
          onSubmit={handleSubmit}
        >
          <div className="staff-access-modal-field">
            <label htmlFor="staff-access-password">
              {t("Access password")}
            </label>

            <input
              ref={passwordRef}
              id="staff-access-password"
              type="password"
              name="accessPassword"
              placeholder={t("Enter access password")}
              autoComplete="off"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);

                if (error) {
                  setError("");
                }
              }}
              disabled={busy}
              required
            />
          </div>

          {error && (
            <p
              className="staff-access-modal-error"
              role="alert"
            >
              {t(error)}
            </p>
          )}

          <div className="staff-access-modal-actions">
            <button
              type="button"
              className="staff-access-modal-cancel"
              onClick={handleCancel}
              disabled={busy}
            >
              {t("Cancel")}
            </button>

            <button
              type="submit"
              className="primary-button"
              disabled={busy || !password}
            >
              {busy ? t("Verifying...") : t("Continue")}
            </button>
          </div>
        </form>

        <p className="staff-access-modal-note">
          {t("Authorized hospital staff only.")}
        </p>
      </div>
    </dialog>
  );
}