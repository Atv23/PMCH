# PMCH — Current project checkpoint

**Last reviewed:** 8 December 2026
**Repository:** [Atv23/PMCH](https://github.com/Atv23/PMCH), `main`
**Local root:** `A:\Projects\PMCH_web`
**Current status:** Checkpoint 3 implemented and documented; Checkpoint 4 next. Local development only.

## 1. Roadmap

| Checkpoint | Scope | Status |
|---|---|---|
| [1](checkpoints/CHECKPOINT-1.md) | Infrastructure and initial database | Complete |
| [2](checkpoints/CHECKPOINT-2.md) | Revised persistence, Patient ID and cleanup | Complete |
| [3](checkpoints/CHECKPOINT-3.md) | Appointment submission backend | Implemented; final verification evidence outstanding |
| 4 | React + Vite appointment form | Next |
| 5 | Restricted vendor database integration | Pending |
| 6 | End-to-end testing and security | Pending |
| 7 | Production deployment | Pending |

The seven-checkpoint grouping is a working roadmap, not a fixed effort estimate. Hospital informational pages remain later scope. Business requirements: [Requirement.md](Requirement.md), v0.3.

## 2. Implemented capabilities

- Java 21 / Spring Boot 4.2.0 backend, Maven Wrapper, JPA, local PostgreSQL 19 and Flyway.
- V1 and V2 applied; current table `appointment_requests` contains nine approved fields, no mobile or email storage and no permanent patient registry.
- `POST /api/appointments` validates required inputs, generates a deterministic 16-character HMAC Patient ID and saves a request with a unique UUID. HTTP 201 acknowledges submission; invalid inputs return HTTP 400.
- Vendor read flag and database trigger preserve the first pickup timestamp. Read does not mean appointment confirmation.
- Scheduled cleanup deletes eligible read requests after configurable retention (default 12 hours); default execution delay five minutes. Unread requests are retained.
- Secrets supplied via `DB_PASSWORD` and stable `PATIENT_ID_SECRET` environment variables.

## 3. Latest verification

- 28 local tests passed, zero failures/errors/skips; executable JAR packaging succeeded before final exception-handler correction.
- Live API and PostgreSQL checks passed; two submissions had distinct UUIDs and identical Patient IDs. Invalid requests rejected. Dummy rows removed; final count zero.
- Scheduler verified with shortened test settings; expired read removed, recent read and unread retained.
- Final exception-handler correction reviewed on GitHub. Local tests were developer-run, not independently rerun by assistant.

## 4. Commit references

| Milestone | Commit |
|---|---|
| Checkpoint 2 implementation | `217bc3e87616e3668c99ae85eb78d496bcdcb422` |
| Checkpoint 2 documentation | `8478ebbab397794c0e141046fee859bcc085b286` |
| Checkpoint 3 implementation | `0b55a5aa59ffe224f2d31188d67216e74e1c092d` |
| Checkpoint 3 documentation | `01e0546374f70624ff6a127cb9a954205e68a184` |

## 5. Outstanding items

- Explicit post-correction `clean verify` result, runtime privacy review, backend shutdown and temporary cleanup override removal remain unconfirmed in detail; developer reported completion.
- Improve test precision and validation boundaries; verify default HTTP error semantics and safe operational diagnostics.
- Doctor catalogue, availability and future-date rules not established; duplicate submissions permitted.
- Restricted application/vendor accounts, abuse protection, production connectivity, backups, hosting and hospital approval pending.
- `docs/psql_cmd.md` contains obsolete table examples; update in a later documentation milestone.

## 6. Immediate next step

Begin Checkpoint 4: inspect existing frontend repository state, create `checkpoints/CHECKPOINT-4.md` when work begins, and implement the React + Vite form integrated with the existing POST endpoint. Use dummy data, a local proxy or restricted CORS, and acknowledgement wording that does not imply confirmation. Do not invent doctor availability rules.

## 7. Maintenance

Keep this tracker concise and current. Record detailed implementation, tests, decisions and commits in the relevant numbered checkpoint file. Preserve completed files as historical records; correct factual errors transparently. Read detailed files only when relevant. Update requirements only when requirements or decisions change.
