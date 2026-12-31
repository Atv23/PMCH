import { useLanguage } from "../i18n/useLanguage";
import { useEffect, useState } from "react";
import { useBlocker } from "react-router-dom";
import { logoutStaff } from "../api/staffApi";

function isStaffRoute(pathname) {
  return /^\/staff(?:\/|$)/i.test(pathname);
}

export default function StaffSessionGuard() {
  const { t } = useLanguage();
  const [retryCount, setRetryCount] = useState(0);
  const [failed, setFailed] = useState(false);

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isStaffRoute(currentLocation.pathname) &&
      !isStaffRoute(nextLocation.pathname),
  );

  useEffect(() => {
    if (blocker.state !== "blocked") {
      return;
    }

    let cancelled = false;

    async function signOut() {
      try {
        await logoutStaff();

        if (!cancelled) {
          blocker.proceed();
        }
      } catch {
        if (!cancelled) {
          setFailed(true);
        }
      }
    }

    signOut();

    return () => {
      cancelled = true;
    };
  }, [blocker, retryCount]);

  if (blocker.state !== "blocked") {
    return null;
  }

  return (
    <section
      className="container staff-section"
      role="alert"
    >
      <div className="staff-card">
        {failed ? (
          <>
            <p>
              {t("Unable to end your staff session. Please retry before leaving.")}
            </p>
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                setFailed(false);
                setRetryCount((previous) => previous + 1);
              }}
            >
              {t("Retry logout")}
            </button>
          </>
        ) : (
          <p>{t("Ending staff session...")}</p>
        )}
      </div>
    </section>
  );
}