# PMCH Hospital Appointment Website — Checkpoint 2

**Checkpoint date:** 8 December 2026  
**Project:** PMCH Hospital Appointment Website  
**Project root:** `A:\Projects\PMCH_web`  
**Status:** Complete — source reviewed on GitHub and locally verified; final documentation commit pending.

## 1. Project objective

Temporary appointment request collection and forwarding to a third-party vendor through PostgreSQL. The application is not a permanent patient registry. Mobile numbers are used only to generate deterministic Patient IDs and must not be persisted. See Requirement.md v0.3 for current requirements.

## 2. Confirmed vendor requirements

- Patient ID
- First name
- Last name
- Appointment time
- Doctor ID
- ReadStatus

The vendor reads PostgreSQL directly and marks individual appointment requests as read. ReadStatus authorizes subsequent cleanup. It does not indicate hospital appointment confirmation. Unread requests must not be automatically deleted.

## 3. Technology stack

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 4.2.0 |
| Build | Maven Wrapper |
| Persistence | Spring Data JPA |
| Database | PostgreSQL |
| Schema migrations | Flyway |
| Frontend (planned) | React + Vite |
| Source control | GitHub |

## 4. Local development environment

| Tool | Version or configuration |
|---|---|
| Operating system | Windows 11 |
| Java | 21.0.4 LTS |
| Node.js | v20.18.0 |
| npm | 10.8.2 |
| Git | 2.40.1 |
| PostgreSQL | 19.0 |
| Maven | Maven Wrapper |
| Editors | VS Code and Vim |

PostgreSQL service: `postgresql-x64-19`. PostgreSQL 17 is also installed. Do not uninstall it without checking existing dependencies. The PostgreSQL console code-page warning is currently non-blocking.

## 5. Local database configuration

| Setting | Value |
|---|---|
| Database | pmch_db |
| Host | localhost |
| Port | 5432 |
| Development username | postgres |
| Encoding | UTF8 |

Connect using:

`psql -U postgres -h localhost -p 5432 -d pmch_db`

The administrator account is currently used for local development only. Restricted application and vendor accounts remain outstanding.

## 6. Database migration history

### V1 — Initial schema

File: `backend/src/main/resources/db/migration/V1__create_initial_schema.sql`

Created separate patients and appointments tables using UUID identifiers. This design was superseded after the identity and retention requirements were revised. V1 remains unchanged and must not be edited.

### V2 — Revised temporary appointment schema

File: `backend/src/main/resources/db/migration/V2__revise_appointment_schema.sql`

Before applying V2, both original tables were verified to contain zero records. V2 includes a safety check that aborts migration if existing patient or appointment records are present. V2 removes the obsolete patients and appointments tables and creates appointment_requests.

V2 was successfully applied on 8 December 2026 at 14:46:44 IST. Migration execution time: 184 milliseconds.

## 7. Current database schema

Table: `appointment_requests`

| Column | Type | Constraints/default |
|---|---|---|
| appointment_id | UUID | Primary key, gen_random_uuid() |
| patient_id | VARCHAR(16) | NOT NULL |
| first_name | VARCHAR(100) | NOT NULL |
| last_name | VARCHAR(100) | NOT NULL |
| appointment_time | TIMESTAMPTZ | NOT NULL |
| doctor_id | VARCHAR(100) | NOT NULL |
| read_status | BOOLEAN | NOT NULL, FALSE |
| created_at | TIMESTAMPTZ | NOT NULL, CURRENT_TIMESTAMP |
| picked_up_at | TIMESTAMPTZ | Nullable |

No mobile number, email, permanent patient registry or general updated_at column exists in the current schema. Patient ID is not unique across requests. Each appointment request has its own UUID.

### Indexes

- appointment_requests_pkey
- idx_appointment_requests_unread
- idx_appointment_requests_cleanup

### Check constraint

`chk_read_timestamp` requires a non-null pickup timestamp whenever read_status is true.

### Trigger

`trg_appointment_pickup_time`

Trigger function: `set_appointment_pickup_time()`

The trigger initializes new requests as unread, records the first transition to read and preserves the original pickup timestamp during subsequent updates.

## 8. Implemented backend components

Paths below are relative to `backend/src/main/java/com/pmch/backend/`.

| Component | Responsibility |
|---|---|
| BackendApplication.java | Spring Boot entry point |
| entity/Appointment.java | JPA mapping for appointment_requests |
| repository/AppointmentRepository.java | Persistence and expired-request deletion |
| service/PatientIdGenerator.java | Deterministic HMAC Patient ID generation |
| service/AppointmentCleanupService.java | Scheduled cleanup |
| config/SchedulingConfig.java | Conditional scheduling configuration |

Database-managed read status and timestamps are mapped as non-insertable and non-updatable in the JPA entity. The obsolete Patient entity and PatientRepository were removed from the local implementation.

## 9. Deterministic Patient ID generation

The generator uses:

- HMAC-SHA256.
- A persistent private server-side secret of at least 32 bytes.
- Unicode NFC name normalization.
- Case normalization using Locale.ROOT.
- Whitespace normalization.
- Indian mobile number normalization to +91 format.
- Versioned input prefix PMCH-PATIENT-V1.
- Length-prefixed input fields.
- First 80 bits of the HMAC output.
- 16-character Crockford Base32 encoding.

Identical normalized inputs and the same secret produce the same ID. Changed names or mobile numbers may produce different IDs. The ID is pseudonymous, not anonymous, and is not guaranteed to be collision-free or proof of medical identity.

The generator has been implemented and unit tested. Integration into the appointment submission workflow remains pending.

## 10. Secret management

Required environment variables:

| Variable | Purpose |
|---|---|
| DB_PASSWORD | PostgreSQL authentication |
| PATIENT_ID_SECRET | Deterministic Patient ID generation |

DB_PASSWORD is configured per PowerShell session. PATIENT_ID_SECRET was generated using a cryptographically secure random number generator and persisted as a Windows user environment variable for local development.

Verification confirmed a decoded secret length of 32 bytes and that the current terminal secret matched the persistent user-level secret.

Never commit or display actual secrets. The Patient ID secret must remain stable and be securely backed up. Windows user environment variables are not an encrypted production secret vault.

## 11. Application configuration

Configuration file: `backend/src/main/resources/application.properties`

```properties
spring.application.name=backend
spring.datasource.url=jdbc:postgresql://localhost:5432/pmch_db
spring.datasource.username=postgres
spring.datasource.password=${DB_PASSWORD}
spring.datasource.driver-class-name=org.postgresql.Driver

spring.jpa.hibernate.ddl-auto=validate
spring.jpa.open-in-view=false

pmch.patient-id.secret=${PATIENT_ID_SECRET}

pmch.cleanup.enabled=true
pmch.cleanup.retention-hours=12
pmch.cleanup.interval-ms=300000
```

Test configuration: `backend/src/test/resources/application-test.properties`

```properties
pmch.cleanup.enabled=false
```

The initial GitHub review found duplicate cleanup.enabled properties in the main file and an empty test configuration. These were corrected by rebasing the implementation commit; the corrected files and removal of an unused EnableScheduling import were verified on GitHub.

## 12. Automatic appointment cleanup

The cleanup service deletes requests only when read_status is true and picked_up_at is at least the configured retention period old.

Default retention: 12 hours. Default cleanup execution delay: 5 minutes.

Retention is configurable in positive whole hours. Configuration changes require a backend restart. The cleanup query uses PostgreSQL time and executes directly in the database. Only aggregate deletion counts are logged. Unread requests are retained regardless of age. Reducing retention can make existing read requests immediately eligible for deletion. Deletion from the live database does not guarantee immediate removal from backups or recovery logs.

### Actual scheduler verification — 8 December 2026

The developer started the backend with temporary application arguments specifying one-hour retention and a five-second cleanup delay. No committed configuration or migration changes were required.

Three dummy requests were inserted: unread, recently read, and expired read. The expired request's pickup timestamp was backdated by two hours with the trigger temporarily disabled and re-enabled within a transaction.

| Request | Expected | Observed |
|---|---|---|
| Unread | Retained | Retained |
| Recently read | Retained | Retained |
| Expired read | Deleted | Deleted |

Developer-reported backend log at 16:25:10.076 IST:

```text
[scheduling-1] Appointment cleanup completed. Deleted requests: 1
```

The scheduling thread and subsequent SQL results confirm actual automatic cleanup in the local test. This verifies the shortened runtime configuration, not a full 12-hour production-duration test.

The two remaining dummy requests were manually deleted. Final row count was zero and the trigger was enabled (O). Backend shutdown and removal of temporary environment overrides were instructed but not explicitly confirmed. Ensure these are done before further development; committed defaults remain unchanged.

## 13. Automated testing

Test files are located under `backend/src/test/java/com/pmch/backend/`.

| Test class | Tests passed |
|---|---:|
| BackendApplicationTests | 1 |
| PersistenceTests | 2 |
| PatientIdGeneratorTests | 11 |
| AppointmentCleanupTests | 3 |
| Total | 17 |

Test coverage includes:

- Spring Boot application context initialization.
- Appointment persistence and retrieval.
- Multiple requests sharing the same Patient ID.
- Unique appointment UUIDs.
- Database-generated timestamps.
- First vendor pickup timestamp preservation.
- Deterministic HMAC generation and known Patient ID test vector.
- Name and mobile normalization.
- Invalid input and short secret rejection.
- Cleanup retention boundary and unread request preservation.
- Alternate retention value through the repository method (24 hours).

Automatic scheduling is disabled under the test profile. Cleanup tests temporarily disable and re-enable the pickup trigger inside a rollback-only test transaction to create historical pickup timestamps. Run these integration tests only against a disposable local development database with dummy data.

## 14. Final build verification

Command: `.\mvnw.cmd clean test`

Initial successful run on 8 December 2026 at 15:06:24 IST: 17 tests passed, total time 12.915 seconds.

Developer-reported post-correction result on 8 December 2026 at 16:17:58 IST:

```text
Tests run: 17, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
Total time: 14.025 s
```

A previous test execution failed because DB_PASSWORD was missing in a different PowerShell session. The issue was resolved by setting the environment variable. Mockito dynamic-agent warnings and earlier Maven repository metadata HTTP 401 warnings were non-blocking.

Tests were executed by the developer locally, not independently rerun by the assistant.

## 15. Final PostgreSQL verification

Developer-reported results following the successful tests and scheduler verification:

- appointment_requests exists.
- flyway_schema_history exists.
- Obsolete patients and appointments tables are absent.
- Final appointment request count: 0.
- Pickup timestamp trigger enabled: O.

Previously verified Flyway migration history:

| Version | Description | Success |
|---|---|---|
| 1 | create initial schema | true |
| 2 | revise appointment schema | true |

The final zero count and enabled trigger were confirmed after manual removal of the remaining scheduler-test records.

## 16. Git status

Repository: https://github.com/Atv23/PMCH — branch main.

Both implementation and documentation commits were pushed and reviewed. The scheduling correction was incorporated by rebasing, without an additional correction commit.

| Commit | SHA |
|---|---|
| Implementation (rebased) | 217bc3e87616e3668c99ae85eb78d496bcdcb422 |
| Documentation (rebased) | a8c8043520fae5286ffb6b1ffdbf14408d5591b4 |

The previous hashes 5f930cf and 1e2d519 were superseded by the rebase. The corrected configuration was verified on GitHub. Vim-generated undo files are excluded from Git through the updated ignore configuration.

Final checkpoint closure documentation is pending commit and push. No new implementation commit or migration is required for the scheduler verification.

## 17. Outstanding work and limitations

- Restricted vendor database role and permissions are not implemented.
- Separate least-privilege application database account is pending.
- Appointment submission service and API are not implemented.
- Backend request validation and DTOs are pending.
- Doctor configuration is pending.
- React frontend is pending.
- Production hosting, connectivity, backup policy, security and hospital approval are deferred.
- Local runtime shutdown and temporary override removal have not been explicitly confirmed.

No current functional or local build blockers for Checkpoint 2. GitHub source review and developer-reported runtime verification are complete; this is not a production security or deployment approval.

## 18. Next milestone — Checkpoint 3

1. Implement appointment request DTOs.
2. Implement backend input validation.
3. Implement the appointment submission service.
4. Integrate PatientIdGenerator with appointment persistence.
5. Implement the patient-facing REST API.
6. Add service and API integration tests.
7. Verify that mobile numbers are not persisted or logged.

The vendor will continue to use direct PostgreSQL access, not the patient-facing REST API. Frontend development follows the backend appointment submission milestone.

## 19. Checkpoint conclusion

Checkpoint 1: Complete — backend infrastructure and initial database setup.

Checkpoint 2: Complete — revised persistence, deterministic Patient ID generation, configurable cleanup, GitHub source review, 17 passing tests and actual local scheduled cleanup verification.

Checkpoint 3: Not started — appointment submission service and API.
