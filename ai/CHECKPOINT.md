# PMCH — Current project checkpoint

**Last reviewed:** 2 January 2027
**Repository:** [Atv23/PMCH](https://github.com/Atv23/PMCH), `main`
**Local root:** `A:\Projects\PMCH_web`
**Status:** CP1–5 complete; CP6 historical regression complete (separate documentation closure not independently verified); CP7 closed; CP8 private deployment closed; CP9 in progress, vendor confirmation and public launch pending.

## Roadmap

| Checkpoint | Scope | Status |
|---|---|---|
| [1](checkpoints/CHECKPOINT-1.md) | Infrastructure and database | Complete |
| [2](checkpoints/CHECKPOINT-2.md) | Persistence, Patient ID and cleanup | Complete |
| [3](checkpoints/CHECKPOINT-3.md) | Submission backend | Complete |
| [4](checkpoints/CHECKPOINT-4.md) | React frontend and scheduling | Complete |
| [5](checkpoints/CHECKPOINT-5.md) | Restricted vendor integration | Complete |
| [6](checkpoints/CHECKPOINT-6.md) | End-to-end testing and security | Historical regression verified; residual risks carried forward |
| [7](checkpoints/CHECKPOINT-7.md) | Hospital website, appointment lifecycle and staff portal | Complete |
| [8](checkpoints/CHECKPOINT-8.md) | Deployment and vendor connectivity | Private deployment closed |
| [9](checkpoints/CHECKPOINT-9.md) | Production readiness and public launch | In progress; awaiting vendor integration |

## Current implementation

- Java 21, Spring Boot 4.2.1, React/Vite, PostgreSQL 19 locally / 16.16 on VPS, JPA, local Flyway V1–V16. V12 intentionally preserved empty; V13 implements availability retention.
- Temporary appointment requests, stable 16-character HMAC Patient ID, eight-character patient reference, internal UUID and independent idempotency key. No mobile/email persistence or permanent patient registry. Patient cancellation/rescheduling and vendor lifecycle updates; pickup is not confirmation.
- Backend-authoritative Asia/Kolkata scheduling: regular 10–16, Sunday 11–13, 15-minute slots, 30-minute booking lead, 3-day advance setting, 180-minute modification lead. DOC001 Dr. Pragya Pandey; DOC002 Dr. Madhukar Pandey.
- Restricted vendor view and acknowledgement, first pickup preserved, latest acknowledgement controls retention; unread requests never automatically deleted. Read requests must be past appointment time and retention threshold. Minimum 12 hours enforced in database.
- Staff portal: preliminary password gate, separate doctor/reception roles, BCrypt, CSRF, rate limits, server sessions and internal navigation logout. Doctor-only availability writes; both roles view dashboards. Availability blocks affect new booking/rescheduling transactionally; existing appointments highlighted, not changed. Grey unavailable/red booked across screen sizes.
- Availability retention 12 hours after end or removal, controlled cleanup; no vendor access or direct runtime delete. V14 restricts inserts and makes removal irreversible.

- CP8 adds public API rate limiting, earlier staff login rate accounting, startup retention validation and V15 preventing runtime acknowledgement of vendor pickup.
- Private HTTPS deployment at `pragyahospital.in`, Mumbai Ubuntu VPS, Nginx, loopback-only Java; PostgreSQL loopback/internal IPv4 with interim public vendor access, separate migration service, Basic Auth gate, encrypted daily local backup. No real patient data.

## Verification

CP8.1 test restoration commit `a8514b7491ff5288b7b4c235c569cdc420d10d7d`; CP8.2 security commit and deployed implementation `cce15934dda243d32708ec05a74b9d9c66b25ded`, both reviewed remotely during implementation. Developer backend clean verify: 243 tests, zero failures/errors/skips; frontend 302 previously passed and unchanged by CP8.2. Frontend lint/build passed, npm audit zero findings; bundle-size warning remains. Earlier dependency scans inconclusive; CP9 runtime OSV assessment and remediation completed (90/90, zero findings after upgrade). No assistant-run runtime tests.

20 December 2026: deployment, HTTPS, proxy IP handling, database ACLs/functions/triggers, service restart/reboot, backup creation and same-cluster restoration verified by developer outputs. Backend SHA-256 and all 25 frontend file hashes match original build. Baseline 733 MiB RAM used, 3.1 GiB available, 12% disk used, zero swap; not a load test. Dummy appointment and availability counts zero; fresh encrypted backup created. See CP8 detailed record.

## CP9 progress (30 December 2026)

- CP8 documentation closure commit `3bc8488698ef7f2350dd47d59216f45b0f372bff` reviewed. Backend upgrade commit `8ce58e8279f7a677bc201278c26b2fa064f84a5f` reviewed; 243 backend tests passed on 23 December; updated JAR deployed 30 December and startup/settings API/website loading verified. Frontend unchanged.
- Public IPv4 vendor PostgreSQL access enabled with TLS/SCRAM, restricted view/acknowledgement, five authenticated connections and Fail2Ban. Developer external TLS verify-full and automatic ban/unban verified; actual vendor integration pending.
- Vendor connection details shared; dummy appointment available. Offline recovery archive updated and verified on laptop/USB. Daily encrypted backups remain VPS-only by developer choice; full replacement VPS restore untested. Hospital acceptance pending.

## Outstanding and next action

Keep Basic Auth and dummy-only policy. Resume conversation Step 2.7 when vendor responds: actual durable import/acknowledgement, reschedule/cancel and reconciliation, resolve stale-read acknowledgement race. Hospital approval of privacy/security/retention/data location/operations, public DB exposure and VPS-only data-loss risk remains outstanding. Rotate potentially exposed credentials; verify account control/renewals, backup failure monitoring, load and remaining CP6-8 verification gaps. No public readiness claim.

Sessions 1–12 were approved locally. See the [frontend handover](FRONTEND_REFRESH.md) for historical checks and outstanding content, and [mail configuration](../docs/contact-mail.md) for delivery setup.

## Session 13 — closed locally, 2 January 2027

Implementation `a1444c8` adds V16, short references, bilingual booking and management, and staff display. All 275 backend and 387 frontend tests passed, including the separate empty-database migration run. The built frontend completed a dummy booking, lookup, reschedule and cancellation against local Spring and PostgreSQL. See [CP9 §9.8](checkpoints/CHECKPOINT-9.md#98-session-13-local-verification) for scope and remaining release gates. No deployment or vendor-side changes.
