# Checkpoint 5 — Restricted vendor database integration

**Date:** 9–10 December 2026. **Status:** Implementation verified locally and reviewed remotely; documentation closure pending.

## Scope and decisions

Direct PostgreSQL integration, not REST. Separate postgres administrator, pmch_migrator owner/Flyway, pmch_app runtime and pmch_vendor restricted login. Vendor sees seven approved fields including UUID, both statuses until cleanup. Import durably and deduplicate by UUID before acknowledgement. Pickup is not confirmation. No mobile/email persistence or identity algorithm change.

## Implementation

| Step | Outcome |
|---|---|
| 5.1 | Inspected PostgreSQL 19, V1/V2, ownership, trigger, grants and empty development table |
| 5.2 | Approved view, UUID acknowledgement and three return statuses |
| 5.3 | Provisioned restricted roles, database/schema grants and transferred existing objects to migrator |
| 5.4 | V3 vendor read view, seven fields, no direct writes |
| 5.5 | V4 SECURITY DEFINER acknowledgement, row lock, first pickup preserved |
| 5.6 | V5 column INSERT, SELECT and controlled cleanup; separate Flyway credentials; isolated test DB |
| 5.7 | 49 permission and exact retention-boundary tests |
| 5.8 | Three vendor workflow/concurrency tests and one actual scheduler test |
| 5.9 | Final regression, implementation push and remote review; documentation pending push |

V3–V5 applied successfully to pmch_db and pmch_test_db. Both privileged functions use fixed search_path pg_catalog, pg_temp and fully qualified tables; PUBLIC execution revoked. Runtime repository invokes cleanup via SELECT rather than direct DELETE. No production frontend changes or new dependencies. See [PostgreSQL guide](../../docs/psql.md) for provisioning and commands.

## Verification evidence

Developer-run, not assistant-executed:

- Manual restricted role logins and effective privileges verified; vendor view exposes seven fields; direct access and writes rejected. Dummy UUID ending 0501 acknowledged, repeat preserved exact first pickup timestamp, unknown/null returned NOT_FOUND. Dummy deleted by administrator and post-deletion acknowledgement returned NOT_FOUND.
- 9 December: 63 backend tests passed after test isolation; restricted backend started successfully in 4.697 s. Development DB empty at V5 verification.
- 10 December 15:45:23 IST: 49 targeted permission tests passed, 20.037 s. Covers 20 prohibited vendor operations, two hidden columns, 18 prohibited app operations, three invalid retention inputs, permitted operations and exact retention boundary.
- 15:49:05 IST: 112 backend tests passed, 28.346 s; test DB empty, trigger O, V1–V5 successful.
- Initial CP5.8 test compilation failed because supplied fixtures incorrectly assumed public no-arg constructor/setters. Corrected to existing five-argument constructor; no production entity change.
- 16:03:06 IST: final clean verify 116 tests, zero failures/errors/skips, BUILD SUCCESS, 25.878 s; JAR repackaged. Concurrent acknowledgement outcomes, simulated failed import/retry/deduplication and actual scheduled cleanup passed. Final test DB identity pmch_test_db/pmch_migrator, zero appointments, trigger O, five successful migrations and zero failed.
- Frontend 16:06:02 IST: 219 tests across ten files, 9.91 s; ESLint passed; Vite build 39 modules, 317 ms. Combined 335 tests (53 new backend tests).

## Commit and review

Implementation: `a5234cfeba45fa66a8a2df15ff040bb4a24e8df5` — Implement restricted vendor database integration and permission tests. Remote main inventory: 12 backend files (repository, main/test properties, V3–V5, AppointmentCleanupTests, PersistenceTests, DatabasePermissionTests, VendorWorkflowTests, ScheduledCleanupTests, DatabaseTestSupport). No frontend or documentation files included. Reviewed changes for role grants, functions, fixture isolation, secret references and scope. No obvious committed secrets or real patient data in reviewed changes. Documentation commit hash not yet available.

## Limitations and next milestone

Actual vendor compatibility and durable deduplication unverified; in-memory simulation only. Concurrent outcomes passed, but explicit lock contention and timestamp between concurrent calls not measured. Test fixtures use privileged connections and transactional trigger changes; run sequentially only on disposable dummy DB. Identity checks occur after Spring context startup; pre-Flyway guard outstanding. Shared local roles across databases; cluster-wide connection restrictions pending. Runtime process retains migration credentials; separate migration execution before production. Cleanup accepts any positive whole-hour retention, so compromised runtime can shorten retention but cannot delete unread through function. No production security claim. CP6: end-to-end testing and security; CP7 homepage; CP8 deployment. Formal CP5 closure requires documentation push and remote review.
