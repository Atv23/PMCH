# PMCH — Current project checkpoint

**Last reviewed:** 20 December 2026
**Repository:** [Atv23/PMCH](https://github.com/Atv23/PMCH), `main`
**Local root:** `A:\Projects\PMCH_web`
**Status:** CP1–5 complete; CP6 historical regression complete (separate documentation closure not independently verified); CP7 closed; CP8 private deployment verified, public launch pending; documentation review pending.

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
| [8](checkpoints/CHECKPOINT-8.md) | Deployment and vendor connectivity | Private deployment complete; public launch pending |

## Current implementation

- Java 21, Spring Boot 4.2.0, React/Vite, PostgreSQL 19 locally / 16.16 on VPS, JPA, Flyway V1–V15. V12 intentionally preserved empty; V13 implements availability retention.
- Temporary appointment requests, stable 16-character HMAC Patient ID, UUID reference and idempotency. No mobile/email persistence or permanent patient registry. Patient cancellation/rescheduling and vendor lifecycle updates; pickup is not confirmation.
- Backend-authoritative Asia/Kolkata scheduling: regular 10–16, Sunday 11–13, 15-minute slots, 30-minute booking lead, 3-day advance setting, 180-minute modification lead. DOC001 Dr. Pragya Pandey; DOC002 Dr. Madhukar Pandey.
- Restricted vendor view and acknowledgement, first pickup preserved, latest acknowledgement controls retention; unread requests never automatically deleted. Read requests must be past appointment time and retention threshold. Minimum 12 hours enforced in database.
- Staff portal: preliminary password gate, separate doctor/reception roles, BCrypt, CSRF, rate limits, server sessions and internal navigation logout. Doctor-only availability writes; both roles view dashboards. Availability blocks affect new booking/rescheduling transactionally; existing appointments highlighted, not changed. Grey unavailable/red booked across screen sizes.
- Availability retention 12 hours after end or removal, controlled cleanup; no vendor access or direct runtime delete. V14 restricts inserts and makes removal irreversible.

- CP8 adds public API rate limiting, earlier staff login rate accounting, startup retention validation and V15 preventing runtime acknowledgement of vendor pickup.
- Private HTTPS deployment at `pragyahospital.in`, Mumbai Ubuntu VPS, Nginx, loopback-only Java/PostgreSQL, separate migration service, Basic Auth gate, encrypted daily local backup. No real patient data.

## Verification

CP8.1 test restoration commit `a8514b7491ff5288b7b4c235c569cdc420d10d7d`; CP8.2 security commit and deployed implementation `cce15934dda243d32708ec05a74b9d9c66b25ded`, both reviewed remotely during implementation. Developer backend clean verify: 243 tests, zero failures/errors/skips; frontend 302 previously passed and unchanged by CP8.2. Frontend lint/build passed, npm audit zero findings; bundle-size warning remains. Backend dependency scan inconclusive (NVD 429; OSV excluded packages/unsupported DOT). No assistant-run runtime tests.

20 December 2026: deployment, HTTPS, proxy IP handling, database ACLs/functions/triggers, service restart/reboot, backup creation and same-cluster restoration verified by developer outputs. Backend SHA-256 and all 25 frontend file hashes match original build. Baseline 733 MiB RAM used, 3.1 GiB available, 12% disk used, zero swap; not a load test. Dummy appointment and availability counts zero; fresh encrypted backup created. See CP8 detailed record.

## Outstanding and next action

Keep private Basic Auth gate. Complete actual vendor connectivity and durable import/acknowledgement verification, backend vulnerability assessment, independent off-server backup and offline recovery (including stable Patient ID secret, roles/ACLs, configuration), hospital approval of privacy/retention/operations before public launch. Verify scheduled backup and pruning behaviour; consider failure alerts and load testing. Rotate any potentially exposed credentials. Carry forward unresolved CP6/7 verification gaps (including accessibility, timeout/navigation recovery, idempotency concurrency where not covered, session isolation and vendor compatibility). No public readiness claim.

Next: commit CP8 documentation separately and review remote commit; then resume outstanding launch prerequisites, not new feature development. Requirements: [Requirement.md](Requirement.md). Historical records remain unchanged.
