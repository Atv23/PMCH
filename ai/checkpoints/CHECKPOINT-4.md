# Checkpoint 4 — Appointment frontend and integration

**Date:** 8–9 December 2026. **Status:** Implementation complete, locally verified and remote-reviewed; documentation commit pending. See [central tracker](../CHECKPOINT.md) and [requirements](../Requirement.md).

## 1. Scope and decisions

Build the functional appointment workflow first, with a temporary homepage for the official mother and child care hospital website. Final homepage design deferred to CP7, production deployment to CP8. Provisional teal/white common branding, pink/white mother care and blue/white child care. Official contacts, logo and doctor information remain pending. No real patient data.

## 2. Implementation sequence

| Step | Outcome |
|---|---|
| 4.1 | CP3 baseline verified; Node 26.14.0 and npm 11.21.3 selected by developer; compatible Vite engines checked |
| 4.2 | React/Vite scaffold, ESLint, lockfile, development server and build verified |
| 4.3–4.4 | React Router, temporary homepage, responsive form, dummy doctor selection, date/session/slot controls and validation |
| 4.4.8 | Backend authoritative scheduling configuration, validation and public settings endpoint |
| 4.5.1–4.5.4 | Vite proxy, settings client, Temporal timezone conversion, removal of duplicate settings |
| 4.5.5–4.5.6 | POST integration, acknowledgement, submission lock and error handling; local reliability tests |
| 4.5.7 | Vitest, React Testing Library, user-event, jest-dom and jsdom; 207 tests |
| 4.5.8 | Branding cleanup, responsive/keyboard checks, sticky hamburger header, 12 additional tests, dummy cleanup, final builds and remote review |

## 3. Scheduling and API contract

Backend application.properties defines timezone Asia/Kolkata, consultation start 09:00, end 18:00, interval 15 minutes, minimum lead 30 minutes, maximum advance 60 calendar days inclusive. Same-day eligible slots only; 36 slots on a full future day, last 17:45. Settings are provisional and not actual availability. Dummy DOC001/2 represent obstetrics/gynaecology and paediatrics. No capacity reservation.

GET /api/appointments/settings returns timezone, consultationStart, consultationEnd, slotIntervalMinutes, minimumLeadTimeMinutes, maximumAdvanceBookingDays, with Cache-Control no-store. Frontend loads settings on page entry; failure hides form and offers retry. Backend restart and page reload apply supported changes without frontend rebuild.

POST /api/appointments sends firstName, lastName, mobileNumber, doctorId, appointmentTime (offset-aware timestamp). Backend validates and generates HMAC Patient ID, persists approved fields only. HTTP 201 plus valid UUID is required for frontend success. UUID displayed for patient reference (explicit developer decision); request acknowledgement is not confirmation. HTTP 400 retains inputs and reports rejection; other failures warn outcome uncertain. No automatic retry. Pending form controls disabled and ref lock prevents concurrent submissions. Successful form clears patient inputs; another request starts empty.

## 4. Main files and dependencies

- Backend: config/AppointmentProperties.java, service/AppointmentValidator.java, service/AppointmentService.java, controller/AppointmentSettingsController.java, dto/AppointmentSettingsResponse.java, exception handler and application.properties; corresponding tests. No migration changes.
- Frontend: src/App.jsx, App.css, index.css, components/Header.jsx, Footer.jsx, DoctorSelect.jsx, AppointmentForm.jsx, pages/HomePage.jsx, AppointmentPage.jsx, config/hospital.js, doctors.js, api/appointmentApi.js, appointmentSettingsApi.js, appointmentPayload.js, utils/appointmentDateTime.js, appointmentValidation.js, vite.config.js. Removed static appointmentSettings.js and default Vite icons.
- React/React DOM 19.3.1, Vite 8.4.2, React Router DOM 7.18.7, Temporal polyfill 0.5.1. Vitest 5.1.2, RTL 16.3.3, jest-dom 8.0.0, user-event 14.6.14, jsdom 31.0.1. Lockfile committed. Native Fetch; no icon library.
- Sticky header on all sizes, compact mobile navigation at <=600px, 44px toggle, ARIA state, Escape focus restoration, reduced motion. Permanent styling deferred.

## 5. Verification evidence

Developer-run local results, not independently executed by assistant:

| Frontend suite | Passed |
|---|---:|
| Environment | 1 |
| Date/time | 19 |
| Validation | 52 |
| Payload | 13 |
| Settings API | 40 |
| Submission API | 31 |
| Appointment page | 8 |
| Doctor selection | 16 |
| Appointment form | 27 |
| Header | 12 |
| Total | 219 |

Final frontend suite 9 December 19:12:23 IST, 10 files, 219 passed, 7.11 seconds; lint passed. Production build after header implementation: 39 modules, 288 ms, JS 434.61 kB (gzip 132.60), CSS 11.89 kB (gzip 2.78). Header test addition followed build; no production changes in that step. Backend final clean verify 63 tests, zero failures/errors/skips, BUILD SUCCESS, 21.451 seconds, 19:16:25 IST. Combined 282 tests passed.

Manual evidence: settings API direct and proxied, changed lead time and consultation window reflected after restart/reload, default restored; settings loading/failure/retry; valid submission persisted and initial UI UUID matched DB; stale settings HTTP 400 no insert; rapid clicks produced one POST and one row; stopped-backend network failure retained inputs and no additional row. Final additional dummy submission persisted with expected time, doctor, unread flag and null pickup. Final additional HTTP 201/UI UUID match not separately confirmed. Responsive checks at 320/375/390/600/768/1024/1366/1920 and keyboard checks completed before header refinement; developer confirmed refined UI good. No full screen-reader/WCAG audit. Three identified dummy rows deleted, count zero before final Maven verification.

Privacy: reviewed frontend uses component state, no explicit patient browser storage/cookies/URL or payload logging in reviewed paths; success clears inputs. Backend DTO redacted, generic errors, request detail logging disabled, environment secret references, nine-column V2 schema excludes mobile/email. Source review replaces repeated manual privacy checklist at developer request. Earlier CP3 runtime log review confirmed by developer; no exhaustive runtime privacy audit for CP4. No claim about browser autofill, infrastructure logs or production security.

## 6. Commit and remote review

- Scaffold commit pushed (hash not recorded here).
- Form: `07ccc518f82316343d80af98302f5868fa7a8c9a`.
- Backend scheduling: `2d19be23a9e5f80924b705b0ca5f22b1c8a9a7b6`.
- Final frontend: `d1ba8f25fce3e8f6a05da0d9e3dd1b4e58b15e45`, 28 files, +4379/-254. Local staged whitespace check clean; working tree clean and synchronized. Remote main commit matched staged scope; implementation diff, test coverage and relevant backend sources reviewed. No blocking defects identified. Documentation separate; do not invent its commit hash.

## 7. Limitations and next milestone

- CP5: least-privilege vendor/application roles, precise UUID acknowledgement, vendor duplicate-import behaviour and permissions. Current local backend uses postgres administrator.
- CP6: server-side idempotency decision, API timeout and navigation-during-submit handling, configuration seconds/interval validation, safe diagnostics, abuse protection, accessibility and security. Client lock is not cross-session deduplication. DST ambiguous slots skipped by frontend; backend may accept either instant; current IST unaffected. Sticky header may obscure focused content; jsdom does not verify layout. Doctor IDs duplicated across frontend/backend; real catalogue and availability pending. No live capacity checks.
- CP7: final hospital homepage, approved branding, logo/favicon, contacts and content. CP8: hosting, HTTPS, network access, backups, privacy and hospital approval.

CP4 implementation accepted for local development. Formal closure follows documentation commit/push and remote review. Next: CP5 restricted vendor database integration, using new migrations if required and dummy data only.
