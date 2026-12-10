# Checkpoint 6 — End-to-end testing and security

**Date:** 10 December 2026. **Status:** Implementation reviewed remotely and final local regression passed; documentation closure and acceptance of residual items pending. Not production-ready.

## Scope and implementation

| Substep | Work | Status |
|---|---|---|
| 6.1 | Pre-Flyway test database safety | Implemented and verified |
| 6.2 | Server/client idempotency | Implemented; sequential retry verified |
| 6.3 | Submission timeout and navigation warnings | Implemented partially; limitations below |
| 6.4 | Scheduling hardening and security/privacy review | Implemented; regression passed |
| 6.5 | Accessibility and responsive review | Source review only |
| 6.6 | Final regression and documentation | Regression passed; closure pending |

### 6.1 Test safety

TestDatabaseSafetyInitializer, registered via test META-INF/spring.factories, requires exact test profile, local pmch_test_db datasource and Flyway URLs, expected pmch_app and pmch_migrator roles, and verifies database/role via direct read-only connections before context refresh. Rejects specified alternate datasource and Flyway properties. Test-only protection against accidental configuration, not a security boundary for arbitrary custom providers or shared roles.

### 6.2 Idempotency

V6__add_appointment_idempotency.sql adds nullable unique UUID idempotency_key to temporary requests and grants app insertion of that column. Existing rows may lack a key; public POST requires UUID Idempotency-Key. Repository native INSERT ON CONFLICT DO NOTHING and lookup support retries; service compares Patient ID, names, doctor and appointment instant. Matching retries return original UUID with HTTP 201, mismatches HTTP 409, invalid/missing header HTTP 400. Existing request lookup precedes scheduling validation. No identity algorithm change, mobile persistence or vendor view change. User approved key retention only for lifetime of original request; no separate registry. Concurrent independent transactions not independently tested.

### 6.3 Reliability

appointmentApi.js aborts fetch/body handling after 15 seconds and clears timer in finally; no automatic retry. AppointmentForm.jsx holds key in memory, reuses it for unchanged uncertain retry, clears on success or rejection, warns before changing unresolved details or browser unload. Internal React Router navigation is not protected. Key lost on unmount/reload; no patient payload persisted in browser storage. Duplicate prevention only while original request remains and key is reused.

### 6.4 Scheduling and security

AppointmentProperties rejects reversed consultation window, sub-minute boundaries and slot interval exceeding consultation duration. Existing validation, redacted DTO, sanitized errors, disabled detailed request logging and least-privilege roles reviewed. No additional security implementation. Rate limiting proposed for reverse proxy/infrastructure in CP8, not yet approved or implemented.

### 6.5 Accessibility

Reviewed App.css, index.css, DoctorSelect.jsx and appointment form for responsive layout, labels, keyboard focus, error/status announcements, touch targets and reference wrapping. No essential changes identified in source review. Reduced-motion support partial; browser and assistive technology behaviour not independently verified.

## Implementation commits (remote reviewed)

- `c3c8e31dbcbe14030f2adcc8dd8148ac59502a18` — test database safety initializer and tests.
- `59b2b83a72c82e410b631418c493e67fb2ed3794` — V6, repository, service, controller, exception handling, frontend key handling and tests.
- `7d48f31d3bf56abff6dca2ec4595e0dfb144f35c` — timeout, unload/edit warnings and API test signal expectation.
- `d15efea33dadc4ba78c93a5886b7bb073d0766c9` — scheduling configuration validation.

## Verification evidence

All runtime evidence below was developer-run; assistant reviewed GitHub source and commit patches, not local runtime.

- CP6.1: 31 targeted guard tests passed; deliberate wrong datasource startup rejected before context refresh; 147 backend tests passed.
- CP6.2: 150 backend tests passed after correcting misplaced new files; frontend API targeted 31 passed after correcting missing key argument. Sequential matching replay, conflict and missing header tests added. Independent concurrent transaction scenario not tested.
- CP6.3: 59 targeted frontend tests and lint passed. Earlier local timeout test reported passing, but remote commit contains only signal expectation change, not timeout-specific test. Do not claim remote timeout regression coverage. Navigation warnings not independently tested.
- CP6.4: 23 AppointmentValidatorTest tests passed at 17:07:54 IST. New invalid configuration cases not independently tested.
- Final backend: Maven clean verify with explicit test profile and datasource/Flyway URLs for pmch_test_db; 150 tests, zero failures/errors/skips, BUILD SUCCESS, 38.299 s, 17:10:25 IST.
- Final frontend: Vitest 220/220 across 10 files, 12.04 s, started 17:09:56 IST; ESLint passed; Vite production build passed (39 modules, 340 ms). Combined 370 tests.
- Connected as pmch_migrator to pmch_test_db: zero appointment requests; Flyway V1–V6 all success. git status --short empty.

## Residual work and limitations

- Add/restore committed timeout-specific regression; verify concurrent idempotency using independent transactions, new configuration rejection, navigation warnings and internal navigation protection. Three existing controller test requests contain duplicate Idempotency-Key headers; correct when revisiting tests. Settings fetch timeout remains absent. Do not claim these scenarios verified by the final regression.
- Idempotency is retention-bound; cleanup can remove key and original request. No permanent registry or mobile persistence. User may intentionally abandon unresolved state and submit another request.
- Actual vendor compatibility and durable import remain unverified; deployment must address cluster restrictions, separate migration execution credentials, retention minimum policy, abuse protection, HTTPS, network restrictions, backups, data location and hospital approval. No production readiness claim.
- CP7: official hospital homepage, branding and confirmed hospital content. No invented contact details. CP8: deployment and security readiness, including outstanding items above.

Documentation commit hash is not known until committed. Review the remote documentation commit and obtain acceptance of residual items before formal closure.
