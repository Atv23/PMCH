# CP7 — Hospital website, appointment lifecycle and staff portal

**Review date:** 18 December 2026. Implementation accepted locally and remotely; documentation closure pending remote review. Production readiness is not asserted.

## Implementation and evidence

| Substep | Remote implementation commit | Developer verification / scope |
|---|---|---|
| 7.6 | `a3a20788990c6aa5a5a685b2c6f717d84707c85a` | Vendor lifecycle, retention and database permissions |
| 7.7.2 | `21494ae1b71e87adec02897c4ff0f288d72631e3` | Staff authentication, roles, CSRF, logout, rate limiting |
| 7.7.3 | `546518129f990bdb3b17172f8432f7bee126dd2f` | V11 availability schema, constraints and restricted grants; dummy transactions rolled back |
| 7.7.4 | `8b27182fea2112ed273572e955819dc61ac9b459` | Transactional scheduling lock; booking/rescheduling conflicts rejected; cancellation permitted |
| 7.7.5 | `e431846822b1247d26d1a69bd20933fcc0503dee` | Dashboard APIs, filters, affected appointments, role restrictions and API lock waiting |
| 7.7.6 | `1fdee8f0e2f3540c04481b90194c34e504c0512d` | Staff portal and preliminary password gate; doctor/reception browser checks; remote diff review was partial |
| 7.7.7 | `f546f1d840ff8cac3bb4f8b2145450fb90a2e733` | Public unavailable slots in booking and rescheduling |
| 7.7.8 | `cc1f2937b702882bc0d9b781806ec5d62f4b066d` | Availability cleanup, CSS fix across screen sizes, retention scenarios |
| 7.8.1 | `80a053619aba4b7c2afd9ea66f04a1f08944d37e` | Internal navigation logout, session mutex; refresh and Home/Back navigation verified |
| 7.8.2–3 | `486f03123769610f91f857e8d78468d816751709` | Password byte limit, logout timeout/no-store, V14 permissions and retention |

Earlier CP7 homepage and patient-management commit references are not reconstructed here without verified hashes. See repository history for those changes.

## Current design

React/Vite hospital website and appointment management; backend Java 21/Spring Boot 4.2.0, PostgreSQL and Flyway V1–V14. Backend scheduling is authoritative: Asia/Kolkata, regular 10:00–16:00, Sunday 11:00–13:00, 15-minute slots, 30-minute booking lead, 3-day advance setting, 180-minute modification lead. DOC001 Dr. Pragya Pandey (obstetrics/gynaecology), DOC002 Dr. Madhukar Pandey (paediatrics). No permanent patient registry, mobile or email persistence. Stable HMAC Patient ID and UUID request reference.

Vendor pickup is not confirmation. V10 preserves first pickup and records latest acknowledgement after a request becomes unread again. Cleanup requires read status, past appointment time and elapsed retention from latest acknowledgement. V14 enforces minimum 12 hours. Vendor contract remains restricted; actual vendor compatibility is a deployment task.

Staff Login is at the far right of header navigation. Shared preliminary password grants five-minute server-side access to role login; not MFA. Separate doctor and reception accounts use BCrypt hashes supplied through environment variables. Server sessions, CSRF, independent preliminary/role rate limits, 30-minute inactivity, logout on internal navigation out of staff portal. Doctor manages availability; reception is read-only. Both view appointment and availability dashboards. No staff appointment modification or payment workflow. Existing appointments affected by blocks remain intact, with a derived indicator. Public booking/rescheduling disables overlapping slots (grey unavailable, red booked; unavailable takes precedence). CSS moved outside mobile-only media query.

Availability table: UUID id, nullable doctor_id (null means hospital-wide), start_time/end_time, optional reason, created_by/created_at, removed_by/removed_at. Audit fields are database controlled where applicable; removal irreversible. Active future/ongoing blocks retained; expired blocks deleted 12 hours after end; removed blocks deleted 12 hours after removal. Runtime cannot directly delete; vendor cannot access table. No indefinite availability history.

V12 was applied empty by DevTools before editing; preserved unchanged, actual cleanup implemented in V13. V14 restricts insert columns, enforces removal trigger and minimum retention for both cleanup functions. Never edit applied migrations.

## Final verification

- Developer backend clean package on 18 December 2026 17:31:30 IST: 46 sources, Java 21, executable backend-0.0.1-SNAPSHOT.jar, BUILD SUCCESS, 9.416 seconds. Tests not compiled or run.
- Latest frontend ESLint and Vite build passed; bundle-size warning nonblocking. Browser checks confirmed booked red, unavailable grey/disabled on rescheduling and restored availability after removal. No separate final cross-device test matrix.
- V14 applied successfully; effective grants: app insert id allowed, audit/removal insert denied, direct delete denied, vendor select denied. Both cleanup functions rejected 11 hours. Dummy block created and removed through dashboard; removed_by doctor and removed_at populated; resetting removal rejected by trigger; exact dummy deletion succeeded and count zero. Earlier appointment and availability dummy cleanup also confirmed zero.
- Git working tree clean after restoring residual Footer.css modification. Latest implementation diff reviewed all four files; no accidental credentials, patient data or unrelated changes found in that diff.
- No assistant-run runtime tests. Historical CP6 regression (150 backend + 220 frontend tests) is not evidence of current test success.

## Deferred work and limitations

Developer explicitly deferred updating, adding and running automated tests until production deployment and vendor unblocking. Existing backend test compilation is stale after constructor changes. Do not report tests as passing. Resolve as technical debt promptly after vendor unblocking.

Before real patient use: rotate exposed staff credential hashes/passwords; preserve PATIENT_ID_SECRET; verify HTTPS, secure cookies, proxy-aware abuse protection, database network isolation/TLS, least privilege, backup/restore and retention, hospital approval and actual vendor integration. Review public API abuse protection, date/range validation, retention configuration startup minimum, login rate limiter bypass for malformed passwords, concurrent login/logout race and pending-login navigation race. Preliminary grant expiry and concurrent consumption, repeated removal timestamp preservation, final independent-session isolation and some negative CSRF checks lack independent final verification. External navigation/browser closure cannot guarantee logout; server inactivity timeout remains fallback. Review accessibility and responsive behaviour. Carry forward unresolved CP6 risks where still applicable.

## Next milestone

CP8: deployment plan and infrastructure decisions, secure dummy-data deployment, vendor connectivity and durable import/acknowledgement validation, production smoke checks and hospital approval before real data. Documentation commit separate from implementation; review remote before formal closure.
