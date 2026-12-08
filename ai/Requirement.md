# Hospital Appointment Application --- Requirements

> **Document:** `Requirement.md`\
> **Document version:** 0.2\
> **Last updated:** 8 December 2026\
> **Status:** Revised local development requirements\
> **Purpose:** Portable project context for future ChatGPT sessions and
> ongoing requirements updates.

------------------------------------------------------------------------

## 1. Project Overview

The project is a web application for a hospital associated with the
user's maternal uncle.

The immediate goal is to build an appointment-request workflow that
allows patients to submit their details and appointment preferences,
stores the requests in a database, and makes the required information
available to a third-party appointment vendor.

The hospital's informational/static website pages can be added later.
The current priority is the appointment form, database, and vendor
integration.

The application is being developed independently. There is no separate
organisation currently available to pay for infrastructure or
subscriptions, so keeping recurring costs low is an important project
constraint.

## 2. Goals and Priorities

### 2.1 Primary goals

1.  Allow patients to submit appointment requests through a web form.
2.  Store appointment requests temporarily and reliably.
3.  Give the appointment vendor **direct database access** so it can
    query the required data. The vendor has explicitly said it does not
    want to receive the data through REST APIs.
4.  Allow the vendor to indicate when it has read or picked up a
    request.
5.  Reproduce the same Patient ID for identical normalized name and mobile inputs.
6.  Keep the database and application design simple enough to develop
    and maintain independently.

### 2.2 Scope priority

**Initial development priority:** - Deterministic patient identifier generation - Appointment request form - Backend validation and
processing - PostgreSQL database - Restricted direct database
integration for the vendor

**Later scope:** - Static hospital information pages - Additional fields
and features requested by the hospital - Production domain and final
hosting setup

### 2.3 Non-goals / current exclusions

-   Buying a domain is not required to begin development.
-   Selecting or paying for production hosting is not required to begin
    development.
-   A paid managed-database subscription is not required for
    development.
-   REST API delivery of appointment data to the vendor is not the
    intended integration approach.

------------------------------------------------------------------------

## 3. Stakeholders

  -----------------------------------------------------------------------
  Stakeholder                         Known involvement
  ----------------------------------- -----------------------------------
  Project developer                   Building the application
                                      independently

  Hospital / maternal uncle           Provides hospital requirements and
                                      may request additional patient or
                                      appointment fields

  Appointment vendor                  Requires direct database access to
                                      query appointment information and
                                      has specified mandatory fields
  -----------------------------------------------------------------------

The exact technical contact, operational owner, and security/IT approver
at the hospital are not yet known.

------------------------------------------------------------------------

## 4. Vendor Integration Requirements

- Vendor reads PostgreSQL directly, not through REST APIs.
- Required fields: PatientId, first name, last name, AppointmentTime, DoctorId, ReadStatus.
- ReadStatus is a per-request boolean, initially false. Vendor marks it true after reading the request; this authorizes subsequent cleanup, not appointment confirmation.
- Use a restricted database account/view and allow only approved status updates. A unique appointment ID is an internal request key and may be exposed for precise row updates.
- Production connectivity and permissions are deployment tasks, not local development blockers.

## 5. Patient Identity and Patient ID

### Confirmed requirements

- UI collects first name, last name and mobile number, plus doctor and requested appointment date/time. Email is excluded entirely.
- Generate a deterministic HMAC-SHA256 from normalized first name, last name and mobile number using a persistent private server-side key.
- Do not store mobile numbers or permanent patient-to-ID mappings. Exclude mobile numbers from logs, traces and persisted request payloads.
- Same normalized inputs and key yield the same ID, even after deletion. Changed name or mobile number may yield a new ID; this is accepted.
- Different names sharing a phone number yield different IDs except for possible hash collisions. Identical normalized names and phone numbers cannot distinguish different people. The identifier is not proof of medical identity.

### Proposed technical encoding (not yet approved)

Use the first 80 bits of HMAC-SHA256 encoded as 16 uppercase Base32 characters; optional display grouping in fours. Store the ungrouped value. Full hexadecimal output would be 64 characters. Truncation introduces a small nonzero collision risk. Use a fixed alphabet, versioned normalization and unambiguous input encoding. Normalize phone numbers to a canonical international format, names for case and whitespace consistently; preserve meaningful spelling differences. Keep the secret stable across deployments and securely backed up; never commit it. HMAC is pseudonymization, not anonymization.

## 6. Proposed Data Model

Use one temporary `appointment_requests` table, replacing the permanent patient registry. This is a target design, not the current V1 schema.

| Column | Proposed type | Purpose |
|---|---|---|
| appointment_id | UUID primary key | Unique request identifier |
| patient_id | VARCHAR(16) | Proposed compact deterministic ID; not unique across requests |
| first_name | VARCHAR(100) | Required patient name |
| last_name | VARCHAR(100) | Required patient name |
| appointment_time | TIMESTAMPTZ | Requested appointment time |
| doctor_id | VARCHAR(100) | Required doctor identifier |
| read_status | BOOLEAN NOT NULL DEFAULT FALSE | Vendor read flag |
| created_at | TIMESTAMPTZ | Proposed operational submission timestamp |
| picked_up_at | TIMESTAMPTZ nullable | First vendor read timestamp |

No email, mobile, separate patient registry or general updated_at field. All fields except picked_up_at are required in the proposed schema. Vendor receives only required fields and the request key if needed. Use V2 or later; never edit applied V1.

## 7. Data Retention, History, and Database Growth

- Working retention rule: delete each read request after a 12-hour window starting at its first transition to read. The user proposed 12 hours; treat as the development default, adjustable if needed.
- Never delete unread requests under this rule. No permanent patient history or routine CSV archives are required.
- Proposed implementation: database trigger records the first false-to-true transition in picked_up_at; repeated read updates must not restart the clock. Scheduled backend cleanup deletes only rows still marked read with picked_up_at at least 12 hours old. Vendor cannot directly delete rows or alter the timestamp. Index eligible rows and test boundary conditions.
- Deletion from the live table does not instantly erase backups or database recovery logs; minimize retention and avoid patient payloads in application logs. Production backup and security arrangements remain deployment tasks.
- Monitor unread backlog and database growth; volume is not yet quantified.

## 8. Proposed Technology Stack

The following stack is proposed for development. It can be revised if
the vendor or hospital has compatibility requirements.

  -----------------------------------------------------------------------
  Layer                   Proposed technology     Notes
  ----------------------- ----------------------- -----------------------
  Frontend                React + Vite            Patient-facing
                                                  appointment form;
                                                  static pages later

  Backend                 Java + Spring Boot      Form handling,
                                                  validation, patient
                                                  lookup/creation,
                                                  appointment creation

  Database                PostgreSQL              Relational database

  Database connectivity   PostgreSQL JDBC driver  Backend-to-database
                          / Spring data access    connection

  Vendor integration      Direct PostgreSQL       Restricted database
                          connection              account and
                                                  vendor-facing
                                                  view/table permissions

  Source control          GitHub                  Track source code and
                                                  changes
  -----------------------------------------------------------------------

The backend must keep database credentials and application secrets out
of frontend code.

------------------------------------------------------------------------

## 9. Cost and Budget Requirements

### 9.1 Database software cost

**PostgreSQL itself is free and open-source. No PostgreSQL licence,
subscription, or per-patient fee is required.**

If PostgreSQL is installed and managed by the project developer or
hospital on an existing machine/server, there is no PostgreSQL software
subscription to purchase.

### 9.2 Managed database services

Paid managed database services (for example, a cloud provider managing
PostgreSQL) are optional. They are not required to develop the
application or to use PostgreSQL.

A managed service may charge for compute, storage, backups, support, or
other infrastructure. It should not be selected unless its cost and
operational benefits are justified.

### 9.3 Hosting

Production hosting costs are explicitly excluded from the current
database-cost decision.

The frontend, backend, and database can be developed locally before a
domain or hosting provider is selected. Domain and hosting decisions can
be made later; they should primarily affect deployment configuration
rather than the core application logic.

A single server could run the backend and PostgreSQL, avoiding separate
backend-hosting and database-hosting subscriptions. However, this
introduces a single point of failure and must be evaluated before
production use.

### 9.4 Budget constraint

The developer would prefer to keep recurring costs as low as possible. A
tentative overall hosting budget of approximately ₹500--₹1,000 per month
was discussed, but it is not a confirmed production budget or hosting
quote.

The immediate requirement is to avoid unnecessary paid subscriptions,
especially a paid PostgreSQL subscription, when the database software
itself is free.

------------------------------------------------------------------------

## 10. Availability, Scale, and Deployment Expectations

-   Expected appointment volume is described as **high**, but no
    numerical estimate has been provided.
-   The application should be available to patients **at any time
    (24/7)**.
-   The developer's preferred monthly budget for infrastructure, if
    required, is approximately ₹500--₹1,000.
-   The vendor's hosting location is currently unknown.
-   Whether the hospital has an existing always-on server or suitable IT
    infrastructure is unknown.
-   Whether the vendor has a fixed public IP address is unknown.

A free-tier service or a single low-cost VPS may be suitable for
development or a demonstration, but production suitability cannot be
confirmed until traffic, availability, backup, security, and vendor
connectivity requirements are known.

------------------------------------------------------------------------

## 11. Security, Privacy, and Operational Requirements

Because the application will handle patient information:

1.  Use HTTPS for the public website.
2.  Keep database credentials and secrets out of frontend code and
    source control.
3.  Use separate, least-privilege database accounts for the application
    and vendor.
4.  Restrict vendor access to only the approved data and operations.
5.  Secure direct database connectivity using an approved private
    connection or strict network allowlisting and encrypted transport.
6.  Validate and sanitise form input on the backend.
7.  Protect the form against abuse, spam, and unauthorised access.
8.  Maintain minimal operational audit records without retaining patient payloads.
9.  Establish secure backups and test restoration.
10. Apply the temporary request retention rule in Section 7; align backup retention before deployment.
11. Obtain hospital approval for the hosting provider, data location,
    access arrangements, and production use.
12. Use dummy data during development and testing. Do not use real
    patient data until the hospital has approved the security and
    privacy arrangements.

Applicable Indian data-protection and healthcare requirements should be
reviewed with the hospital before production deployment. The application
should not assume that a free hosting plan is suitable for real patient
information.

------------------------------------------------------------------------

## 12. Development Approach

1. Update project documentation and review local Git state.
2. Create a new Flyway migration for the revised temporary request schema; verify old tables contain no data needing preservation before removing them.
3. Revise entities, repositories and persistence tests.
4. Implement deterministic Patient ID generation and normalization tests.
5. Implement request service, validation and APIs, then React form.
6. Implement restricted vendor read/status access, timestamp trigger and scheduled cleanup; test using dummy data.
7. Complete local end-to-end testing before hosting and production setup.

## 13. Confirmed Decisions and Working Assumptions

Sections 4–7 define the current identity, vendor and retention requirements and supersede the earlier random UUID/MRN registry proposal. PostgreSQL, Java 21, Spring Boot 4.2.0, React + Vite, Maven, JPA and Flyway remain the stack. Local development uses dummy data; 24/7 availability and low recurring cost remain goals. Domain and hosting are deferred.

## 14. Remaining Decisions

No further business discovery questions are required to continue local development. The compact 16-character Base32 encoding and operational timestamp/trigger design are proposed technical choices, not yet implemented. The 12-hour window is the working default. Production security, connectivity, backup handling, doctor configuration and hosting are deferred implementation/deployment tasks, not blockers. Do not reopen settled identity, email or mobile-storage decisions.

## 15. Change Log

  -----------------------------------------------------------------------
  Version                 Date                    Changes
  ----------------------- ----------------------- -----------------------
  0.1                     5 December 2026         Initial requirements
                                                  document created from
                                                  project discussions.
                                                  Captures appointment
                                                  workflow, vendor direct
                                                  database access,
                                                  mandatory vendor
                                                  fields, patient ID
                                                  approach, PostgreSQL
                                                  cost, proposed stack,
                                                  security
                                                  considerations, and
                                                  open points.

  -----------------------------------------------------------------------

**0.2 — 8 December 2026:** Adopt deterministic HMAC identity, remove email and mobile storage, replace permanent registry with temporary requests, define read status and proposed 12-hour cleanup, and retire prior discovery questions.

**Document maintenance:** Update the version, date, confirmed decisions,
and change log whenever requirements or design decisions change. Keep
unresolved items in the Open Points section until explicitly confirmed.
