import { useLanguage } from "../i18n/useLanguage";
import { useEffect, useState } from "react";
import { Temporal } from "@js-temporal/polyfill";

import {
  StaffApiError,
  fetchStaffAvailability,
  createAvailabilityBlock,
  removeAvailabilityBlock,
} from "../api/staffApi";

export default function StaffAvailabilityDashboard({
  settings,
  isDoctor,
  onSessionExpired,
}) {
  const { language, t } = useLanguage();
  const timezone = settings.timezone;

  const [today] = useState(() =>
    Temporal.Now.plainDateISO(timezone).toString(),
  );

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(() =>
    Temporal.PlainDate.from(today).add({ days: 30 }).toString(),
  );

  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [message, setMessage] = useState("");
  const [refreshCount, setRefreshCount] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [doctorId, setDoctorId] = useState(settings.doctors[0].id);
  const [blockType, setBlockType] = useState("PARTIAL");
  const [blockStartDate, setBlockStartDate] = useState(today);
  const [blockEndDate, setBlockEndDate] = useState(today);
  const [blockStartTime, setBlockStartTime] = useState("");
  const [blockEndTime, setBlockEndTime] = useState("");
  const [reason, setReason] = useState("");
  const [pendingRemoval, setPendingRemoval] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAvailability() {
      try {
        const response = await fetchStaffAvailability(
          { startDate, endDate },
          controller.signal,
        );

        if (!controller.signal.aborted) {
          setBlocks(response);
        }
      } catch (requestError) {
        if (controller.signal.aborted) {
          return;
        }

        if (
          requestError instanceof StaffApiError &&
          requestError.status === 401
        ) {
          onSessionExpired();
          return;
        }

        setError("Unable to load availability blocks. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAvailability();

    return () => controller.abort();
  }, [startDate, endDate, refreshCount, onSessionExpired]);

  function prepareReload() {
    setBlocks([]);
    setError("");
    setLoading(true);
    setPendingRemoval(null);
  }

  function handleStartDateChange(event) {
    const value = event.target.value;

    if (!value || value === startDate) {
      return;
    }

    prepareReload();
    setStartDate(value);

    if (value > endDate) {
      setEndDate(value);
    }
  }

  function handleEndDateChange(event) {
    const value = event.target.value;

    if (!value || value < startDate || value === endDate) {
      return;
    }

    prepareReload();
    setEndDate(value);
  }

  function handleRefresh() {
    prepareReload();
    setRefreshCount((previous) => previous + 1);
  }

  function getDoctorName(id) {
    if (id === null) {
      return "Hospital-wide";
    }

    return (
      settings.doctors.find((doctor) => doctor.id === id)?.name || id
    );
  }

  function formatDateTime(value) {
    return new Intl.DateTimeFormat(language === "hi" ? "hi-IN" : "en-IN", {
      timeZone: timezone,
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: language !== "hi",
    }).format(new Date(value));
  }

  function toHospitalDateTime(date, time) {
    return Temporal.PlainDateTime.from(`${date}T${time}`)
      .toZonedDateTime(timezone, {
        disambiguation: "reject",
      })
      .toString({
        timeZoneName: "never",
        smallestUnit: "second",
      });
  }

  function openForm() {
    setDoctorId(settings.doctors[0].id);
    setBlockType("PARTIAL");
    setBlockStartDate(today);
    setBlockEndDate(today);
    setBlockStartTime("");
    setBlockEndTime("");
    setReason("");
    setActionError("");
    setMessage("");
    setPendingRemoval(null);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setReason("");
    setActionError("");
  }

  async function handleActionError(requestError) {
    if (
      requestError instanceof StaffApiError &&
      requestError.status === 401
    ) {
      onSessionExpired();
      return;
    }

    if (
      requestError instanceof StaffApiError &&
      requestError.status === 403
    ) {
      setActionError(
        "Access denied or security token expired. Refresh the page and try again.",
      );
      return;
    }

    setActionError(
      requestError instanceof StaffApiError
        ? requestError.message
        : "Unable to complete the operation. Refresh before trying again.",
    );
  }

  async function handleCreateBlock(event) {
    event.preventDefault();

    if (!isDoctor || busy) {
      return;
    }

    setActionError("");
    setMessage("");

    let startTime;
    let endTime;

    try {
      if (blockType === "FULL") {
        const exclusiveEndDate = Temporal.PlainDate.from(blockEndDate)
          .add({ days: 1 })
          .toString();

        startTime = toHospitalDateTime(blockStartDate, "00:00");
        endTime = toHospitalDateTime(exclusiveEndDate, "00:00");
      } else {
        startTime = toHospitalDateTime(
          blockStartDate,
          blockStartTime,
        );

        endTime = toHospitalDateTime(
          blockEndDate,
          blockEndTime,
        );
      }

      if (
        Temporal.Instant.compare(
          Temporal.Instant.from(endTime),
          Temporal.Instant.from(startTime),
        ) <= 0
      ) {
        setActionError("End date and time must be after the start.");
        return;
      }
    } catch {
      setActionError("Please enter a valid date and time range.");
      return;
    }

    setBusy(true);

    try {
      await createAvailabilityBlock({
        doctorId: doctorId === "HOSPITAL" ? null : doctorId,
        startTime,
        endTime,
        reason: reason.trim() || null,
      });

      closeForm();
      setMessage("Availability block created successfully.");

      prepareReload();

      setStartDate((previous) =>
        blockStartDate < previous ? blockStartDate : previous,
      );

      setEndDate((previous) =>
        blockEndDate > previous ? blockEndDate : previous,
      );

      setRefreshCount((previous) => previous + 1);
    } catch (requestError) {
      await handleActionError(requestError);
    } finally {
      setBusy(false);
    }
  }

  async function handleRemoveBlock(blockId) {
    if (!isDoctor || busy) {
      return;
    }

    setBusy(true);
    setActionError("");
    setMessage("");

    try {
      await removeAvailabilityBlock(blockId);

      setMessage("Availability block removed successfully.");
      handleRefresh();
    } catch (requestError) {
      await handleActionError(requestError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="staff-card staff-availability-dashboard">
      <div className="staff-availability-heading">
        <div>
          <h2>{t("Doctor Availability")}</h2>

          <p>{t("Active unavailability and hospital closures.")}</p>
        </div>

        {isDoctor ? (
          <button
            type="button"
            className="primary-button"
            onClick={openForm}
            disabled={busy || showForm}
          >
            {t("+ Block availability")}
          </button>
        ) : (
          <span className="staff-read-only-label">
            {t("Read-only access")}
          </span>
        )}
      </div>

      {message && (
        <p className="staff-success" role="status">
          {t(message)}
        </p>
      )}

      {actionError && (
        <p className="staff-error" role="alert">
          {t(actionError)}
        </p>
      )}

      {isDoctor && showForm && (
        <form
          className="staff-block-form"
          onSubmit={handleCreateBlock}
        >
          <h3>{t("New Availability Block")}</h3>

          <fieldset disabled={busy}>
            <div className="staff-block-form-grid">
              <div className="staff-field">
                <label htmlFor="block-doctor">{t("Applies to")}</label>

                <select
                  id="block-doctor"
                  value={doctorId}
                  onChange={(event) =>
                    setDoctorId(event.target.value)
                  }
                >
                  {settings.doctors.map((doctor) => (
                    <option key={doctor.id} value={doctor.id}>
                      {t(doctor.name)}
                    </option>
                  ))}

                  <option value="HOSPITAL">{t("Hospital-wide")}</option>
                </select>
              </div>

              <div className="staff-field">
                <label htmlFor="block-type">{t("Block type")}</label>

                <select
                  id="block-type"
                  value={blockType}
                  onChange={(event) =>
                    setBlockType(event.target.value)
                  }
                >
                  <option value="PARTIAL">{t("Specific time range")}</option>
                  <option value="FULL">{t("Full day(s)")}</option>
                </select>
              </div>

              <div className="staff-field">
                <label htmlFor="block-start-date">{t("Start date")}</label>

                <input
                  id="block-start-date"
                  type="date"
                  value={blockStartDate}
                  onChange={(event) => {
                    const value = event.target.value;

                    setBlockStartDate(value);

                    if (value > blockEndDate) {
                      setBlockEndDate(value);
                    }
                  }}
                  required
                />
              </div>

              <div className="staff-field">
                <label htmlFor="block-end-date">{t("End date")}</label>

                <input
                  id="block-end-date"
                  type="date"
                  min={blockStartDate}
                  value={blockEndDate}
                  onChange={(event) =>
                    setBlockEndDate(event.target.value)
                  }
                  required
                />
              </div>

              {blockType === "PARTIAL" && (
                <>
                  <div className="staff-field">
                    <label htmlFor="block-start-time">
                      {t("Start time")}
                    </label>

                    <input
                      id="block-start-time"
                      type="time"
                      value={blockStartTime}
                      onChange={(event) =>
                        setBlockStartTime(event.target.value)
                      }
                      required
                    />
                  </div>

                  <div className="staff-field">
                    <label htmlFor="block-end-time">
                      {t("End time")}
                    </label>

                    <input
                      id="block-end-time"
                      type="time"
                      value={blockEndTime}
                      onChange={(event) =>
                        setBlockEndTime(event.target.value)
                      }
                      required
                    />
                  </div>
                </>
              )}
            </div>

            {blockType === "FULL" && (
              <p className="staff-dashboard-note">
                {t("Both selected dates are included in the block.")}
              </p>
            )}

            <div className="staff-field staff-reason-field">
              <label htmlFor="block-reason">
                {t("Reason (optional, staff only)")}
              </label>

              <textarea
                id="block-reason"
                rows={3}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder={t("Reason for unavailability")}
              />

              <span className="staff-character-count">
                {reason.length}/500
              </span>
            </div>

            <div className="staff-block-warning">
              {t("Existing appointments will not be cancelled or rescheduled automatically. Affected appointments will be highlighted in the appointment dashboard.")}
            </div>

            <p className="staff-dashboard-note">
              {t("All dates and times use {zone}.", { zone: t(timezone) })}{" "}
            </p>

            <div className="staff-action-buttons">
              <button type="submit" className="primary-button">
                {busy ? t("Saving...") : t("Save block")}
              </button>

              <button
                type="button"
                className="staff-secondary-button"
                onClick={closeForm}
              >
                {t("Cancel")}
              </button>
            </div>
          </fieldset>
        </form>
      )}

      <div className="staff-availability-filters">
        <div className="staff-field">
          <label htmlFor="availability-start-date">{t("From date")}</label>

          <input
            id="availability-start-date"
            type="date"
            value={startDate}
            onChange={handleStartDateChange}
            disabled={busy}
          />
        </div>

        <div className="staff-field">
          <label htmlFor="availability-end-date">{t("To date")}</label>

          <input
            id="availability-end-date"
            type="date"
            min={startDate}
            value={endDate}
            onChange={handleEndDateChange}
            disabled={busy}
          />
        </div>

        <button
          type="button"
          className="staff-secondary-button"
          onClick={handleRefresh}
          disabled={loading || busy}
        >
          {loading ? t("Loading...") : t("Refresh")}
        </button>
      </div>

      {loading && (
        <p className="staff-loading" role="status">
          {t("Loading availability blocks...")}
        </p>
      )}

      {!loading && error && (
        <p className="staff-error" role="alert">
          {t(error)}
        </p>
      )}

      {!loading && !error && (
        <div className="staff-block-list">
          <p className="staff-result-count">
            {t(blocks.length === 1 ? "{count} active availability block" : "{count} active availability blocks",
              { count: blocks.length })}
          </p>

          {blocks.length === 0 && (
            <p className="staff-empty-state">
              {t("No active availability blocks in this date range.")}
            </p>
          )}

          {blocks.map((block) => (
            <div className="staff-block-item" key={block.id}>
              <div className="staff-block-details">
                <h3>{t(getDoctorName(block.doctorId))}</h3>

                {block.hospitalWide && (
                  <span className="staff-closure-label">
                    {t("Hospital closure")}
                  </span>
                )}

                <dl>
                  <dt>{t("From")}</dt>
                  <dd>{formatDateTime(block.startTime)}</dd>

                  <dt>{t("Until")}</dt>
                  <dd>{formatDateTime(block.endTime)}</dd>

                  <dt>{t("Reason")}</dt>
                  <dd>{block.reason || t("No reason provided")}</dd>
                </dl>

                <p className="staff-block-audit">
                  {t("Created by {user} on {date}", { user: block.createdBy, date: formatDateTime(block.createdAt) })}
                </p>
              </div>

              {isDoctor && (
                <div className="staff-block-actions">
                  {pendingRemoval === block.id ? (
                    <div className="staff-removal-confirmation">
                      <p>
                        {t("Remove this block and restore availability subject to other scheduling restrictions?")}
                      </p>

                      <div className="staff-action-buttons">
                        <button
                          type="button"
                          className="staff-danger-button"
                          onClick={() =>
                            handleRemoveBlock(block.id)
                          }
                          disabled={busy}
                        >
                          {busy ? t("Removing...") : t("Confirm removal")}
                        </button>

                        <button
                          type="button"
                          className="staff-secondary-button"
                          onClick={() => setPendingRemoval(null)}
                          disabled={busy}
                        >
                          {t("Cancel")}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="staff-danger-button"
                      disabled={busy || showForm}
                      onClick={() => {
                        setActionError("");
                        setMessage("");
                        setPendingRemoval(block.id);
                      }}
                    >
                      {t("Remove block")}
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="staff-dashboard-note">
        {t("All times are displayed in {zone}.", { zone: t(timezone) })}{" "}
        {t("Removing a block does not modify existing appointments.")}
      </p>
    </div>
  );
}