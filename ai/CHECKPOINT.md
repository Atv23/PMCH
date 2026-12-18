# PMCH — Current project checkpoint

**Last reviewed:** 18 December 2026
**Repository:** [Atv23/PMCH](https://github.com/Atv23/PMCH), `main`
**Local root:** `A:\Projects\PMCH_web`
**Status:** CP1–5 complete; CP6 historical regression complete (separate documentation closure not independently verified); CP7 implementation accepted, documentation closure pending remote review. CP8 next.

## Roadmap

| Checkpoint | Scope | Status |
|---|---|---|
| [1](checkpoints/CHECKPOINT-1.md) | Infrastructure and database | Complete |
| [2](checkpoints/CHECKPOINT-2.md) | Persistence, Patient ID and cleanup | Complete |
| [3](checkpoints/CHECKPOINT-3.md) | Submission backend | Complete |
| [4](checkpoints/CHECKPOINT-4.md) | React frontend and scheduling | Complete |
| [5](checkpoints/CHECKPOINT-5.md) | Restricted vendor integration | Complete |
| [6](checkpoints/CHECKPOINT-6.md) | End-to-end testing and security | Historical regression verified; residual risks carried forward |
| [7](checkpoints/CHECKPOINT-7.md) | Hospital website, appointment lifecycle and staff portal | Implementation accepted; documentation review pending |
| 8 | Production deployment and vendor connectivity | Next |

## Current implementation

- Java 21, Spring Boot 4.2.0, React/Vite, PostgreSQL 19 locally, JPA, Flyway V1–V14. V12 intentionally preserved empty; V13 implements availability retention.
- Temporary appointment requests, stable 16-character HMAC Patient ID, UUID reference and idempotency. No mobile/email persistence or permanent patient registry. Patient cancellation/rescheduling and vendor lifecycle updates; pickup is not confirmation.
- Backend-authoritative Asia/Kolkata scheduling: regular 10–16, Sunday 11–13, 15-minute slots, 30-minute booking lead, 3-day advance setting, 180-minute modification lead. DOC001 Dr. Pragya Pandey; DOC002 Dr. Madhukar Pandey.
- Restricted vendor view and acknowledgement, first pickup preserved, latest acknowledgement controls retention; unread requests never automatically deleted. Read requests must be past appointment time and retention threshold. Minimum 12 hours enforced in database.
- Staff portal: preliminary password gate, separate doctor/reception roles, BCrypt, CSRF, rate limits, server sessions and internal navigation logout. Doctor-only availability writes; both roles view dashboards. Availability blocks affect new booking/rescheduling transactionally; existing appointments highlighted, not changed. Grey unavailable/red booked across screen sizes.
- Availability retention 12 hours after end or removal, controlled cleanup; no vendor access or direct runtime delete. V14 restricts inserts and makes removal irreversible.

## Verification

Latest implementation commit `486f03123769610f91f857e8d78468d816751709` reviewed remotely. Developer clean backend package 18 December 2026 17:31:30 IST: 46 sources, BUILD SUCCESS, 9.416 s, tests skipped. Latest frontend lint/build passed with bundle-size warning. V14 applied, permissions and minimum retention verified, dummy block creation/removal and irreversible removal verified, cleanup count zero. Git working tree clean. Detailed evidence and commit references in CP7 record.

CP6 historical regression: 150 backend + 220 frontend tests passed on 10 December 2026; not current results. Automated test updates/additions/execution explicitly deferred until production deployment and vendor unblocking; stale backend test compilation remains. No assistant-run runtime verification.

## Outstanding and next action

Commit CP7 documentation separately and review remote. Then CP8: agree hosting and network design, deploy with dummy data, verify secure vendor access and import/acknowledgement, perform deployment smoke checks, obtain hospital approval before real data. Rotate exposed staff credentials, preserve stable Patient ID secret, verify HTTPS/secure cookies, abuse protection, database TLS/network restrictions, backup restoration and retention. Review session races, malformed password rate-limit accounting, date/range validation and other residual verification gaps in CP7 record. Carry forward CP6 unresolved items (idempotency concurrency, timeout/navigation recovery, accessibility, actual vendor compatibility) unless verified resolved. No production readiness claim.

Requirements: [Requirement.md](Requirement.md). Historical checkpoint records remain unchanged.
