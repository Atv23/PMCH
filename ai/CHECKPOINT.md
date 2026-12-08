# PMCH Hospital Appointment Website --- Checkpoint 2 (open)

**Checkpoint date:** 8 December 2026\
**Project:** PMCH Hospital Appointment Website\
**Project root (local Windows machine):** `A:\Projects\PMCH_web`

## 1. Project objective

Temporary appointment collection and forwarding to the vendor through PostgreSQL. No permanent patient registry. See Requirement.md v0.2 for current business requirements.

## 2. Confirmed vendor requirements

Patient ID, first name, last name, appointment time, doctor ID and ReadStatus. Vendor reads directly and marks the individual request read. Read authorizes deletion after the working 12-hour retention window; it does not confirm an appointment. Unread requests are retained.

## 3. Agreed architecture and technology stack

Java 21, Spring Boot 4.2.0, Maven, Spring Data JPA, PostgreSQL, Flyway and planned React + Vite frontend. Local development first; production hosting deferred.

## 4. Revised design decisions (not yet implemented)

No email or stored mobile number. Deterministic HMAC-SHA256 of normalized first name, last name and mobile; changes in name/mobile may generate a new ID. No permanent ID mapping. Proposed 16-character Base32 encoding (80 bits), single temporary request table, first-read timestamp trigger and scheduled cleanup after 12 hours. These technical choices remain proposals; see Requirement.md. V1 remains applied and unchanged. Earlier UUID registry design is superseded, not yet removed. No additional business discovery is required for local development.

## 5. Local development environment

The following environment has been set up on the Windows development
machine:

  Tool         Installed/configured version or detail
  ------------ -------------------------------------------
  OS           Windows 11
  Java         21.0.4 LTS
  Node.js      v20.18.0
  npm          10.8.2
  Git          2.40.1
  PostgreSQL   19.0
  Maven        Maven Wrapper included in backend project

PostgreSQL 19 is running as the Windows service:

`postgresql-x64-19`

The PostgreSQL 19 `bin` directory is on PATH, and `psql --version`
works.

PostgreSQL 17 is also installed on the machine. Do not uninstall it
without checking whether anything depends on it.

A Windows console code-page warning may appear when using `psql`:

`Console code page (437) differs from Windows code page (1252)`

This is currently harmless and does not prevent database operations.

## 6. Project structure

The project root is:

``` text
A:\Projects\PMCH_web\
├── README.md
├── ai\
│   └── Requirement.md
├── backend\
├── database\
├── docs\
└── frontend\
```

The Spring Boot project is located directly inside `backend` (not in a
nested `backend\backend` directory).

Backend structure at Checkpoint 1 (historical):

``` text
backend/
├── .gitattributes
├── .gitignore
├── HELP.md
├── mvnw
├── mvnw.cmd
├── pom.xml
├── .mvn/
│   └── wrapper/
│       └── maven-wrapper.properties
└── src/
    ├── main/
    │   ├── java/
    │   │   └── com/pmch/backend/
    │   │       └── BackendApplication.java
    │   └── resources/
    │       ├── application.properties
    │       └── db/
    │           └── migration/
    │               └── V1__create_initial_schema.sql
    └── test/
        └── java/
            └── com/pmch/backend/
                └── BackendApplicationTests.java
```

The `frontend`, `database`, and `docs` directories exist but have not
yet been developed as part of the application.

## 7. Spring Boot backend setup

The backend was generated using Spring Initializr with:

-   Build system: Maven
-   Language: Java
-   Spring Boot: 4.2.0
-   Group: `com.pmch`
-   Artifact: `backend`
-   Name: `pmch-backend`
-   Package: `com.pmch.backend`
-   Java: 21

Dependencies selected during project generation:

-   Spring Web
-   Spring Data JPA
-   PostgreSQL Driver
-   Validation
-   Spring Boot DevTools

Flyway was added afterwards.

### Flyway dependencies

For Spring Boot 4.2.0, the Flyway integration uses the Spring Boot
Flyway starter, along with PostgreSQL database support:

``` xml
<dependency>
    <groupId>org.springframework.boot</groupId>
    <artifactId>spring-boot-starter-flyway</artifactId>
</dependency>

<dependency>
    <groupId>org.flywaydb</groupId>
    <artifactId>flyway-database-postgresql</artifactId>
    <scope>runtime</scope>
</dependency>
```

The earlier `flyway-core` dependency was replaced by
`spring-boot-starter-flyway` after discovering that the application
started without running migrations. With the starter in place, Flyway
successfully applied the migration.

## 8. PostgreSQL database setup

A local PostgreSQL database has been created with these details:

  Setting              Value
  -------------------- -------------
  Database             `pmch_db`
  Host                 `localhost`
  Port                 `5432`
  Admin username       `postgres`
  Encoding             UTF8
  PostgreSQL version   19.0

The database was created using:

``` sql
CREATE DATABASE pmch_db;
```

Connect to it with:

``` powershell
psql -U postgres -h localhost -p 5432 -d pmch_db
```

### Backend datasource configuration

`backend/src/main/resources/application.properties` contained at Checkpoint 1:

``` properties
spring.application.name=backend

# PostgreSQL Database Configuration
spring.datasource.url=jdbc:postgresql://localhost:5432/pmch_db
spring.datasource.username=postgres
spring.datasource.password=${DB_PASSWORD}
spring.datasource.driver-class-name=org.postgresql.Driver
```

The database password is not stored directly in the properties file. It
is supplied through the `DB_PASSWORD` environment variable.

Set it in the PowerShell session before running the backend or tests
that need the database:

``` powershell
$env:DB_PASSWORD = Read-Host "Enter PostgreSQL password"
```

The environment variable is scoped to that PowerShell session. Set it
again in a new terminal session. Never commit the password to Git or
share it in chat/logs.

## 9. Initial database migration --- V1

### Migration file

Location:

`backend/src/main/resources/db/migration/V1__create_initial_schema.sql`

The migration creates the following schema:

``` sql
-- Stores each unique patient.
CREATE TABLE patients (
    patient_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    phone VARCHAR(20),
    email VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Stores every appointment. A patient can have multiple appointments.
CREATE TABLE appointments (
    appointment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(patient_id),
    doctor_id VARCHAR(100) NOT NULL,
    appointment_time TIMESTAMPTZ NOT NULL,

    -- Indicates whether the vendor has picked up this appointment.
    vendor_picked_up BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Helps retrieve appointments belonging to a patient.
CREATE INDEX idx_appointments_patient_id
    ON appointments(patient_id);

-- Helps the vendor find appointments that have not been picked up.
CREATE INDEX idx_appointments_vendor_picked_up
    ON appointments(vendor_picked_up);
```

### Current tables

The migration has been successfully applied to the `public` schema in
`pmch_db`.

The following command:

``` sql
\dt
```

returned:

``` text
public | appointments          | table
public | flyway_schema_history | table
public | patients              | table
```

Flyway history was verified with:

``` sql
SELECT * FROM flyway_schema_history;
```

Confirmed migration record:

  Field            Value
  ---------------- ---------------------------------
  Version          `1`
  Description      `create initial schema`
  Script           `V1__create_initial_schema.sql`
  Installed by     `postgres`
  Execution time   39 ms
  Success          `t`

This confirms that Flyway successfully applied V1.

### Notes about the current schema

-   `patient_id` and `appointment_id` are UUID primary keys generated by
    PostgreSQL using `gen_random_uuid()`.
-   Appointment time is stored as `TIMESTAMPTZ`, which represents a
    timestamp with timezone awareness.
-   `vendor_picked_up` defaults to `FALSE`.
-   `created_at` and `updated_at` currently have default creation
    timestamps. Automatic updating of `updated_at` on row modifications
    has not yet been implemented.
-   The vendor-facing schema/view and restricted database role have not
    yet been created.
-   Appointment confirmation/cancellation status has not yet been
    designed.
-   The current schema is an initial development schema and may need a
    new Flyway migration when requirements are clarified. Do not edit an
    already-applied V1 migration; add V2 or later for subsequent
    changes.

## 10. Build and migration verification (Checkpoint 1 history)

The backend test command has completed successfully:

``` powershell
.\mvnw.cmd clean test
```

Observed result:

``` text
Tests run: 1, Failures: 0, Errors: 0, Skipped: 0
BUILD SUCCESS
```

The Spring Boot application was also started successfully using:

``` powershell
.\mvnw.cmd spring-boot:run
```

After setting `DB_PASSWORD`, the application remained running and logged
a message similar to:

``` text
Started BackendApplication in 2.946 seconds
(process running for 3.366)
```

The application staying active in that terminal is expected behaviour.
Stop it with `Ctrl+C` when needed.

### Maven repository warnings

During Maven execution, warnings were observed for HTTP 401 responses
while attempting to retrieve metadata from:

-   `https://maven.pkg.github.com/flyway/flyway-community-db-support`
-   `https://red-gate.pkgs.visualstudio.com/MavenFeed/`

These were metadata-transfer warnings. They did not prevent the
successful build or the eventual Flyway migration. Revisit only if
dependency resolution or builds actually fail.

## 11. Current completion status — 8 December 2026

Checkpoint 1 infrastructure remains complete. Developer reported local additions:

- `entity/Patient.java`, `entity/Appointment.java`: UUID entities mapped to V1, JPA timestamp callbacks and many-to-one relationship.
- `repository/PatientRepository.java`, `repository/AppointmentRepository.java`: Spring Data JPA interfaces.
- `PersistenceTests.java`: dummy patient and two appointments, flush, clear and retrieve; transactional rollback by default.
- Configuration changes instructed: `spring.jpa.hibernate.ddl-auto=validate` and `spring.jpa.open-in-view=false`; exact local contents not independently inspected.

Developer's Maven output at 13:57:28 IST on 8 December 2026: `Tests run: 2, Failures: 0, Errors: 0, Skipped: 0`, `BUILD SUCCESS`. Earlier output confirms two repository interfaces discovered. Mockito dynamic-agent and JVM warnings are non-blocking. Test source and local database state have not been independently reviewed. Changes are not verified on GitHub.

The tested V1 implementation is technically functional but does not meet the revised identity and retention requirements. Checkpoint 2 is NOT complete. No V2 migration, HMAC generator, revised request entity, cleanup trigger/job, service, API, frontend or restricted vendor role has been implemented.

## 12. Next planned development step

1. Replace the three project documentation files with this revision and review `git status` and `git diff HEAD` (untracked files need separate inspection).
2. Verify V1 tables contain no records needing preservation before any destructive migration. Keep V1 unchanged; create V2 for the temporary request schema.
3. Revise entity/repository and persistence tests; implement HMAC generation with normalization and a private stable key.
4. Implement and test first-read timestamp and 12-hour cleanup, including unread preservation and repeated read updates.
5. Verify local tests and update this checkpoint before closing and committing the milestone. Then proceed to service/API and frontend.

**Checkpoint 2 remains open.** Documentation revision does not imply implementation or a GitHub commit.
