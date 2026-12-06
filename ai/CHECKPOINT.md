# PMCH Hospital Appointment Website --- Checkpoint 1

**Checkpoint date:** 6 December 2026\
**Project:** PMCH Hospital Appointment Website\
**Project root (local Windows machine):** `A:\Projects\PMCH_web`

## 1. Project objective

Build a hospital appointment website for PMCH that allows patients to
submit appointment requests. The application stores patient and
appointment information in PostgreSQL.

A third-party vendor will read appointment information directly from the
database. The vendor has explicitly indicated that it does not want
appointment data delivered through a REST API.

The application is being developed locally first. Domain registration,
hosting, and production deployment are intentionally deferred until the
application code and core requirements are established.

## 2. Confirmed vendor requirements

The vendor requires the following information for each appointment:

1.  Patient ID
2.  Patient first name
3.  Patient last name
4.  Appointment time
5.  Doctor ID

Additional integration behaviour established so far:

-   The vendor will read appointment records directly from the database.
-   The vendor will update a database field to indicate that it has read
    or picked up an appointment.
-   A returning patient must retain the same Patient ID across visits.
-   The vendor has not yet confirmed PostgreSQL compatibility or
    supplied its final SQL/integration specification.

### Vendor clarification still required

Obtain the vendor's sample SQL query or integration specification,
including:

-   Confirmation that it supports direct connections to PostgreSQL.
-   Expected table/view and column names.
-   Expected data types.
-   Appointment timestamp format and timezone expectations.
-   The exact field and semantics used to mark an appointment as
    read/picked up.

Do not assume that vendor pickup means the appointment is confirmed.
Pickup/read status and hospital appointment-confirmation status are
separate concepts.

## 3. Agreed architecture and technology stack

  Component           Technology           Purpose
  ------------------- -------------------- -----------------------------------------
  Frontend            React + Vite         Patient-facing website
  Backend             Java + Spring Boot   Application logic and APIs
  Database            PostgreSQL           Patient and appointment records
  ORM/data access     Spring Data JPA      Java-to-database mapping
  Schema migrations   Flyway               Version-controlled database changes
  Build               Maven                Backend dependency management and build
  Version control     Git                  Source control

The backend and frontend will communicate through the application's
APIs. The vendor's integration is separate: it will access the database
directly, subject to appropriately restricted permissions.

## 4. Important design decisions

### Patient identity

-   A patient must have one stable Patient ID, reused for repeat
    appointments.
-   The initial schema uses a UUID as the Patient ID.
-   If the hospital already has an authoritative Medical Record Number
    (MRN), confirm whether that should become the canonical patient
    identifier before production.
-   Phone number is contact/lookup information, not a permanent patient
    identity.
-   Do not derive permanent Patient IDs from names or phone numbers.
-   A phone-number change must not create a new patient record. Identity
    verification and patient matching need to be handled carefully,
    especially where family members share a phone number.

### Patient and appointment separation

-   Patient details and appointment details are stored in separate
    tables.
-   One patient can have multiple appointments.
-   Every appointment has its own unique Appointment ID.
-   Each appointment references its patient through Patient ID.

### Vendor database access and security

-   The vendor should not receive unrestricted database access or
    administrator credentials.
-   Before production integration, create a dedicated vendor database
    role with only the permissions it needs.
-   Prefer a restricted database view exposing only the vendor-required
    fields.
-   Restrict vendor updates to the agreed pickup/read-status field.
-   Confirm network access, TLS, IP allowlisting or private connectivity
    as part of deployment planning.
-   Never expose the database publicly with unrestricted credentials.

### Hosting and cost

-   Development is local; no hosting or domain purchase is required to
    continue writing the application.
-   PostgreSQL itself is free/open-source; hosting, compute, storage,
    backups, and operational support may have costs.
-   Production hosting and vendor connectivity will be decided later.
-   Do not use real patient data during development. Use dummy/test
    records.
-   Production deployment requires hospital approval and appropriate
    review of privacy, security, backups, data location, and uptime.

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

Current backend structure:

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

`backend/src/main/resources/application.properties` currently contains:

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

## 10. Build and migration verification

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

## 11. Current completion status

### Completed

-   [x] Defined the initial project objective and vendor's mandatory
    appointment fields.
-   [x] Established the high-level application architecture and
    technology stack.
-   [x] Created the local project directory structure.
-   [x] Installed/configured Java, Node.js, Git, and PostgreSQL.
-   [x] Created the local PostgreSQL database `pmch_db`.
-   [x] Generated the Spring Boot 4.2.0 Maven backend.
-   [x] Configured the PostgreSQL JDBC datasource.
-   [x] Configured the database password through `DB_PASSWORD`.
-   [x] Added Spring Boot Flyway integration and PostgreSQL Flyway
    support.
-   [x] Created the initial Flyway migration V1.
-   [x] Successfully applied V1 to PostgreSQL.
-   [x] Verified `patients`, `appointments`, and `flyway_schema_history`
    exist.
-   [x] Verified Flyway recorded V1 as successful.
-   [x] Verified the Maven test build succeeds.

### Not yet started

-   [ ] Implement Java Patient and Appointment entities.
-   [ ] Implement Spring Data JPA repositories.
-   [ ] Implement service/business logic for patient matching and
    appointment creation.
-   [ ] Implement backend REST APIs and validation.
-   [ ] Build the React + Vite frontend.
-   [ ] Connect frontend forms to backend APIs.
-   [ ] Add tests for patient identity, repeat visits, and appointment
    creation.
-   [ ] Confirm vendor PostgreSQL compatibility and final SQL
    integration contract.
-   [ ] Create a restricted vendor-facing database view and database
    role.
-   [ ] Define appointment confirmation/cancellation workflow.
-   [ ] Review production privacy, security, backup, and retention
    requirements.
-   [ ] Decide hosting, networking, and domain when the application is
    ready.

## 12. Next planned development step

Start backend domain modelling, one step at a time:

1.  Create the `Patient` JPA entity mapped to `patients`.
2.  Create the `Appointment` JPA entity mapped to `appointments`.
3.  Create their Spring Data repositories.
4.  Add service logic that reuses an existing patient record for a
    returning patient rather than creating a duplicate.
5.  Add appointment creation and retrieval APIs.

Do not begin production hosting or vendor database access yet. First
establish and test the local application flow using dummy data.

------------------------------------------------------------------------

**Checkpoint 1 ends here.**

Update this document at each major milestone. Keep completed work,
important decisions, outstanding questions, and the next planned step so
that development can resume from this checkpoint without repeating
earlier setup.
