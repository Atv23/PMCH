# PMCH — Current project checkpoint

**Last reviewed:** 10 December 2026
**Repository:** [Atv23/PMCH](https://github.com/Atv23/PMCH), `main`
**Local root:** `A:\Projects\PMCH_web`
**Status:** CP1–4 closed. CP5 implementation verified locally and reviewed remotely; documentation closure pending.

## 1. Roadmap

| Checkpoint | Scope | Status |
|---|---|---|
| [1](checkpoints/CHECKPOINT-1.md) | Infrastructure and initial database | Complete |
| [2](checkpoints/CHECKPOINT-2.md) | Persistence, Patient ID and cleanup | Complete |
| [3](checkpoints/CHECKPOINT-3.md) | Appointment submission backend | Complete |
| [4](checkpoints/CHECKPOINT-4.md) | React frontend, scheduling and appointment integration | Complete |
| [5](checkpoints/CHECKPOINT-5.md) | Restricted vendor database integration | Verified; documentation closure pending |
| 6 | End-to-end testing and security | Pending |
| 7 | Official hospital homepage design and implementation | Pending |
| 8 | Production deployment | Pending |

Requirements: [Requirement.md](Requirement.md), v0.5. Local dummy data only.

## 2. Implemented capabilities

- Java 21, Spring Boot 4.2.0, Maven Wrapper, JPA, PostgreSQL 19, Flyway V1–V5. Nine-column temporary appointment_requests table; no mobile/email storage or permanent patient registry.
- Deterministic 16-character HMAC Patient ID; unique UUID per request. POST /api/appointments returns HTTP 201 and acknowledgement, not confirmation. Backend validates names, mobile, doctor and requested time.
- GET /api/appointments/settings exposes six public scheduling values with no-store. Backend application.properties is authoritative: Asia/Kolkata, 09:00–18:00, 15-minute slots, 30-minute lead, 60-day advance window inclusive. Provisional dummy doctors DOC001/2; no live availability.
- React 19.3.1 / Vite 8.4.2, React Router, Temporal polyfill, native Fetch and local /api proxy. Temporary homepage, responsive appointment form, sticky header and mobile hamburger menu. Settings failure blocks form; success displays UUID and clears inputs; uncertain submission warns against immediate retry. No automatic POST retry.
- Database trigger preserves first vendor pickup; scheduled cleanup deletes read requests after configurable retention (12 hours default, five-minute execution interval). Unread retained. Secrets supplied via environment variables.

- Separate migration, application and vendor roles; vendor seven-column view and UUID acknowledgement function; controlled cleanup function; dedicated test database. See [PostgreSQL guide](../docs/psql.md).

## 3. Latest verification

- CP3 final baseline: 28 tests passed, build success, developer confirmed log review, shutdown and override removal.
- CP4 final: 219 frontend tests across 10 files passed; ESLint and production build passed. Backend clean verify: 63 tests passed, zero failures/errors/skips, BUILD SUCCESS in 21.451 seconds on 9 December 2026 at 19:16:25 IST. Combined 282 tests passed.
- Local submission and database persistence, rejection, concurrent-click prevention, network failure, dynamic settings and responsive/keyboard behaviour verified during development. Three known dummy records deleted; count zero before final backend test run.
- Latest implementation commit reviewed remotely; no blocking defects or obvious privacy exposure identified in reviewed code. Runtime privacy checks not exhaustively repeated. Tests developer-run, not independently executed by assistant.

- CP5 final: 116 backend tests, zero failures/errors/skips, BUILD SUCCESS 25.878 s, 10 December 2026 16:03:06 IST; 219 frontend tests, lint and build passed. Combined 335 tests. Test DB empty, pickup trigger O, five successful migrations, zero failed. Developer-run evidence.

## 4. Commit references

| Milestone | Commit |
|---|---|
| CP2 implementation | `217bc3e87616e3668c99ae85eb78d496bcdcb422` |
| CP2 documentation | `8478ebbab397794c0e141046fee859bcc085b286` |
| CP3 implementation | `0b55a5aa59ffe224f2d31188d67216e74e1c092d` |
| CP3 documentation | `01e0546374f70624ff6a127cb9a954205e68a184` |
| CP4 form | `07ccc518f82316343d80af98302f5868fa7a8c9a` |
| CP4 backend scheduling | `2d19be23a9e5f80924b705b0ca5f22b1c8a9a7b6` |
| CP4 final frontend integration | `d1ba8f25fce3e8f6a05da0d9e3dd1b4e58b15e45` |

| CP4 documentation | `289aa478b0bc7da620cf91f3551b238c5a7098a5` |
| CP5 implementation | `a5234cfeba45fa66a8a2df15ff040bb4a24e8df5` |

## 5. Outstanding items

- Actual vendor compatibility and durable deduplication unverified; concurrent outcomes tested but explicit lock contention not measured. Cluster-wide connection restrictions and pre-Flyway test safety guard pending. Runtime process still has migration credentials; deployment must separate migration execution. Cleanup accepts any positive retention.
- CP6: server-side idempotency decision, request timeouts, scheduling configuration boundary validation, safe diagnostics, abuse protection, security and accessibility review. Sticky header focus visibility and navigation during pending submission need consideration.
- Real doctor catalogue/availability, official hospital details and final branding pending; CP7 homepage. CP8 hosting, HTTPS, connectivity, backups, data location and hospital approval.
- No production readiness claim.

## 6. Immediate next step

Commit and push CP5 documentation separately and review remote changes before formally closing CP5. Then plan CP6 end-to-end testing and security. Do not modify applied Flyway migrations. Use dummy data only.

## 7. Maintenance

Update documentation at major checkpoint closure, not intermediate steps. Preserve historical evidence; distinguish requirements, implementation and verification. Review remote commits after every push.
