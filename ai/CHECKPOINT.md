# PMCH — Current project checkpoint

**Last reviewed:** 10 December 2026
**Repository:** [Atv23/PMCH](https://github.com/Atv23/PMCH), `main`
**Local root:** `A:\Projects\PMCH_web`
**Status:** CP1–5 closed. CP6 local regression and remote implementation review complete; documentation closure pending, with residual verification and deployment items below.

## 1. Roadmap

| Checkpoint | Scope | Status |
|---|---|---|
| [1](checkpoints/CHECKPOINT-1.md) | Infrastructure and initial database | Complete |
| [2](checkpoints/CHECKPOINT-2.md) | Persistence, Patient ID and cleanup | Complete |
| [3](checkpoints/CHECKPOINT-3.md) | Appointment submission backend | Complete |
| [4](checkpoints/CHECKPOINT-4.md) | React frontend and scheduling | Complete |
| [5](checkpoints/CHECKPOINT-5.md) | Restricted vendor database integration | Complete |
| [6](checkpoints/CHECKPOINT-6.md) | End-to-end testing and security | Regression verified; documentation closure pending |
| 7 | Official hospital homepage | Next |
| 8 | Production deployment | Pending |

Requirements: [Requirement.md](Requirement.md). Local dummy data only.

## 2. Implemented capabilities

- Java 21, Spring Boot 4.2.0, Maven Wrapper, JPA, PostgreSQL 19, Flyway V1–V6. Temporary appointment_requests table; no mobile/email persistence or permanent patient registry.
- Deterministic 16-character HMAC Patient ID and unique appointment UUID. POST /api/appointments requires UUID Idempotency-Key; matching retries return original UUID while retained; conflicting payload returns 409. No separate key registry.
- GET /api/appointments/settings exposes six public scheduling values with no-store. Backend authoritative: Asia/Kolkata, 09:00–18:00, 15-minute slots, 30-minute lead, 60-day advance window inclusive. Whole-minute consultation boundaries and slot duration validated at startup. Dummy doctors DOC001/2; no live availability.
- React 19.3.1 / Vite 8.4.2, React Router, Temporal polyfill, native Fetch and local /api proxy. Provisional homepage, responsive form and mobile navigation. Settings failure blocks form. Submission timeout 15 seconds; no automatic retry. In-memory key reused for uncertain retry; warning on browser unload and changes to unresolved details. Internal navigation remains unprotected. Success clears inputs and displays UUID, not confirmation.
- First vendor pickup preserved by trigger; cleanup deletes only read requests after configurable retention (12 hours default; five-minute execution interval). Separate migration, app and vendor roles, restricted vendor view and acknowledgement, controlled cleanup function. Secrets via environment variables.
- Test-only initializer checks disposable database configuration and actual database/role before context refresh and Flyway. See [PostgreSQL guide](../docs/psql.md).

## 3. Latest verification

- CP3: 28 tests passed. CP4: 63 backend and 219 frontend tests passed. CP5: 116 backend and 219 frontend tests passed; vendor permission, concurrent acknowledgement and simulated durable import/retry checks completed. Historical detail in checkpoint records.
- CP6 final developer-run regression, 10 December 2026: 150 backend tests, zero failures/errors/skips, BUILD SUCCESS at 17:10:25 IST (38.299 s); 220 frontend tests across 10 files, zero failures, ESLint and Vite build passed. Total 370 tests.
- Test database pmch_test_db: zero requests, V1–V6 successful. Working tree clean. Implementation commits reviewed remotely. No independent assistant runtime execution.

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
| CP5 documentation | `0549a14bfcf07f41a060c1460ec1ebed7bb5f357` |
| CP6 test safety | `c3c8e31dbcbe14030f2adcc8dd8148ac59502a18` |
| CP6 idempotency | `59b2b83a72c82e410b631418c493e67fb2ed3794` |
| CP6 submission reliability | `7d48f31d3bf56abff6dca2ec4595e0dfb144f35c` |
| CP6 scheduling | `d15efea33dadc4ba78c93a5886b7bb073d0766c9` |

## 5. Outstanding items

- Independent concurrent idempotency transactions not tested; timeout-specific test missing remotely; new configuration rejection and navigation warnings not independently tested. Three controller test requests contain duplicate header values. Internal router navigation can lose in-memory submission state; reload/closure can also lose it if user proceeds. No persistent patient payload recovery. Resolve before production.
- Accessibility/responsiveness reviewed in source only during CP6; actual browser and assistive technology checks remain. Settings fetch timeout not added.
- Rate limiting/abuse protection proposed for CP8, not implemented or approved as a scope change. Actual vendor compatibility, durable vendor import, cluster-wide connection restrictions, migration credential separation, retention lower bound, HTTPS, backups, data location, hospital approval and operational privacy review remain outstanding.
- Real doctor catalogue/availability, official hospital details and final branding pending. No production readiness claim.

## 6. Immediate next step

Commit and push CP6 documentation separately and review remotely. Confirm acceptance of residual CP6 items before formal closure; then plan CP7 homepage without inventing hospital details. Preserve outstanding items for resolution before production.

## 7. Maintenance

Update documentation at major checkpoint closure; preserve historical evidence and distinguish requirements, implementation and verification. Review remote commits after every push.
