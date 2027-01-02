# Hospital Appointment Application --- Requirements

> **Document:** `Requirement.md`\
> **Document version:** 0.19\
> **Last updated:** 2 January 2027\
> **Status:** Private deployment; public launch pending\
> **Purpose:** Shared requirements for ChatGPT planning and local Codex implementation.

------------------------------------------------------------------------

## Reading the current requirements

Apply Sections 17 through 20 in sequence. Later decisions supersede earlier statements on the same subject. Earlier requirements still apply where unchanged.

- Section 17 covers appointment lifecycle, backend scheduling, staff access and availability. Preserve first pickup. Cleanup requires read status, a past appointment time and at least the configured retention since latest acknowledgement (minimum 12 hours).
- Sections 18 and 19 cover PMCCH branding, private deployment, interim vendor connectivity, recovery risks and the localhost-only frontend refresh. CP9 remains open.
- See [CHECKPOINT.md](CHECKPOINT.md) for implementation evidence and [FRONTEND_REFRESH.md](FRONTEND_REFRESH.md) for proposed sessions and pending design decisions. Resolve conflicts with the developer before implementation.

## 1. Project Overview

The project is the official website for PMCH, a mother and child care hospital. The initial functional priority is appointment requests.

The immediate goal is to build an appointment-request workflow that
allows patients to submit their details and appointment preferences,
stores the requests in a database, and makes the required information
available to a third-party appointment vendor.

The final hospital homepage and informational content are deferred to CP7; the initial homepage is provisional.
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

### Technical encoding

Use the first 80 bits of HMAC-SHA256 encoded as 16 uppercase Crockford Base32 characters.

Alphabet: 0123456789ABCDEFGHJKMNPQRSTVWXYZ

Store the ungrouped value. Optional display grouping may be introduced later.

Normalize names using Unicode NFC, case normalization and whitespace normalization. Preserve meaningful spelling differences.

The initial implementation supports Indian mobile numbers normalized to canonical +91 format.

Use versioned normalization and length-prefixed input encoding to prevent ambiguity.

Use a persistent private server-side secret containing at least 32 bytes. Keep the secret stable across deployments and securely backed up.

Changing the secret or normalization algorithm may change generated Patient IDs.

Truncation introduces a small nonzero collision risk. HMAC provides pseudonymization, not anonymization.

## 6. Data Model

Use one temporary appointment_requests table instead of a permanent patient registry.

| Column | Type | Purpose |
|---|---|---|
| appointment_id | UUID primary key | Internal and vendor request key |
| appointment_reference | varchar(8), unique, required | Patient and staff reference, see section 21 |
| patient_id | VARCHAR(16) | Deterministic Patient ID; not unique across requests |
| first_name | VARCHAR(100) | Required patient name |
| last_name | VARCHAR(100) | Required patient name |
| appointment_time | TIMESTAMPTZ | Requested appointment time |
| doctor_id | VARCHAR(100) | Required doctor identifier |
| read_status | BOOLEAN NOT NULL DEFAULT FALSE | Vendor read flag |
| created_at | TIMESTAMPTZ | Operational submission timestamp |
| picked_up_at | TIMESTAMPTZ nullable | First vendor read timestamp |

No email, mobile number, separate patient registry or general updated_at field.

All fields except picked_up_at are required.

Vendor receives only the required fields and request key where needed.

Schema changes must use new versioned Flyway migrations. Never modify an already-applied migration.

## 7. Data Retention, History, and Database Growth

- Delete read appointment requests after a configurable retention period starting at the first recorded vendor pickup.
- The default retention period is 12 hours.
- Retention must be configurable without changing Java code or database migrations.
- The initial implementation supports positive whole-hour retention values.
- Automatic cleanup execution interval must also be configurable, with a default of 5 minutes.
- Automatic cleanup scheduling must be independently configurable for development and testing.
- Never automatically delete unread requests under this retention rule.
- Repeated vendor read updates must not restart the retention clock.
- A database trigger records and preserves the first pickup timestamp.
- Scheduled backend cleanup deletes only requests still marked read whose pickup timestamp is at least the configured retention period old.
- Vendor must not have permission to delete requests directly or alter pickup timestamps.
- Configuration changes require a backend restart.
- Reducing retention may make existing read requests immediately eligible for deletion.
- No permanent patient history or routine CSV archives are required.
- Deletion from the live table does not instantly erase backups or database recovery logs.
- Avoid patient payloads in application logs.
- Monitor unread backlog and database growth.
- Production backup, security and retention arrangements remain deployment tasks.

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
                                                  validation, deterministic 
                                                  Patient ID generation and
                                                  temporary appointment 
                                                  request creation,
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

1. Establish local backend and database infrastructure.
2. Implement the temporary appointment request schema and persistence layer.
3. Implement deterministic Patient ID generation and normalization.
4. Implement first-read timestamp handling and configurable scheduled cleanup.
5. Implement appointment submission service, backend validation, DTOs and patient-facing REST API.
6. Implement the React appointment form.
7. Implement and verify restricted vendor database access.
8. Complete local end-to-end testing.
9. Address production security, connectivity, hosting, backups and hospital approval.

Refer to CHECKPOINT.md for actual implementation progress.

## 13. Confirmed Decisions and Working Assumptions

Sections 4–7 define the current identity, vendor and retention requirements and supersede the earlier random UUID/MRN registry proposal. PostgreSQL, Java 21, Spring Boot 4.2.0, React + Vite, Maven, JPA and Flyway remain the stack. Local development uses dummy data; 24/7 availability and low recurring cost remain goals. Domain and hosting are deferred.

## 14. Remaining Decisions

No further business discovery questions are required to continue local development.

The current technical design uses a 16-character Crockford Base32 HMAC Patient ID, a temporary appointment request table, first-read timestamp handling and configurable scheduled cleanup.

The retention period defaults to 12 hours and the cleanup execution interval defaults to 5 minutes.

Production security, restricted database permissions, connectivity, backup handling, doctor configuration and hosting remain outstanding implementation or deployment tasks.

International mobile number support may be considered later if required.

Do not reopen settled identity, email or mobile-storage decisions.

## 15. Appointment scheduling and website decisions (v0.4)

- Appointment requests express preferences. Submission does not confirm a reservation. Show the reference defined in section 21 and ask the patient to retain it privately. Hide the Patient ID from patients.
- Provisional scheduling defaults: Asia/Kolkata, 09:00–18:00 consultation window, 15-minute slots (last start 17:45), 30-minute minimum lead time, and 60 calendar days advance booking inclusive. Same-day requests are allowed if eligible. These are development defaults, not hospital-confirmed hours or availability.
- Backend configuration is authoritative; frontend retrieves public settings when the appointment page opens. Changes require backend restart and page reload, not frontend rebuild. No hardcoded fallback if settings are unavailable. Backend validates every request.
- Doctor IDs DOC001 and DOC002 are dummy entries for obstetrics/gynaecology and paediatrics. Real catalogue, schedules, holidays and capacity remain unconfirmed. Slots do not represent live availability. Duplicate requests are currently possible; prevent concurrent clicks and do not automatically retry uncertain submissions. Server-side idempotency remains an open design item.
- Use responsive navigation, sticky header and compact mobile hamburger menu. Temporary branding uses teal and white, with pink/white for mother care and blue/white for child care. Final branding, official details and homepage design are CP7 work; do not invent contact information.
- Do not persist patient inputs in application-managed browser storage or URLs; clear inputs after successful submission. No raw patient payload logging. Production privacy and security review remains mandatory.
- Roadmap: CP5 restricted vendor database integration; CP6 end-to-end testing and security; CP7 final hospital homepage design and implementation; CP8 production deployment. Vendor acknowledgement remains separate from appointment confirmation.

## 16. Change Log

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

**0.3 — 8 December 2026:** Make appointment retention configurable with a default of 12 hours; define configurable cleanup scheduling with a default 5-minute interval; document Crockford Base32 encoding, Indian mobile normalization and the temporary appointment request data model.

**0.4 — 9 December 2026:** Confirm official hospital website scope, provisional configurable scheduling, visible appointment reference, responsive navigation and branding direction, and revised eight-checkpoint roadmap.

**Document maintenance:** Update the version, date, confirmed decisions,
and change log whenever requirements or design decisions change. Keep
unresolved items in the Open Points section until explicitly confirmed.

## 17. Confirmed revisions through CP7 (v0.6)

This section supersedes conflicting earlier requirements. Earlier sections remain historical context.

- Vendor contract confirmed in v0.5 (10 December): restricted vendor view, UUID deduplication and acknowledgement after durable import, separate migration/runtime/vendor roles and controlled cleanup. Current vendor view exposes appointment_id, patient_id, first_name, last_name, appointment_time, doctor_id, read_status, old_appointment_time and appointment_cancelled_time. No internal audit timestamps. Pickup is not confirmation. Patient cancellation/rescheduling changes must be made available to vendor; preserve first pickup, track latest acknowledgement, and reset unread status when applicable. No direct vendor mutation beyond approved acknowledgement.
- Appointment data model extends original table with idempotency key (retry deduplication while retained), original appointment time (initial preference), old appointment time (previous preference), cancellation time (cancellation marker), latest acknowledgement timestamp (retention clock). All share temporary request retention; no separate permanent registry. Cleanup only read requests with past appointment time and latest acknowledgement at least configured retention old; minimum 12 hours. Never automatically delete unread requests.
- Backend scheduling is authoritative: Asia/Kolkata, regular 10:00–16:00, Sunday 11:00–13:00, 15-minute slots, 30-minute booking lead, 3-day advance setting, 180-minute modification lead. DOC001 Dr. Pragya Pandey, obstetrics/gynaecology; DOC002 Dr. Madhukar Pandey, paediatrics. No frontend fallback. Appointment requests are not confirmations.
- Staff Login at far right of header, not footer. Shared preliminary password popup grants five-minute server-side access to role login; separate BCrypt-protected doctor and reception accounts, server sessions with 30-minute inactivity, CSRF and independent rate limits. Not MFA. Logout on navigation outside staff portal within website; both passwords required again. External navigation/closure cannot guarantee logout. Independent sessions must remain isolated.
- Both staff roles view chronological appointments, default today, date/doctor/status filters, manual refresh, patient name/ID and appointment details. Both view availability and staff-only reasons. Reception read-only; doctor creates/removes full-day, partial-day and multi-day blocks for either doctor or hospital-wide, including beyond booking window. Existing affected appointments remain intact and are highlighted by derived indicator. No staff appointment modification, payment management or permanent patient history.
- Availability table fields: id UUID (block identity), doctor_id nullable (null hospital-wide), start_time/end_time (blocked interval), optional reason (staff-only explanation), created_by/created_at (creation audit), removed_by/removed_at (irreversible removal audit). Retain active future/ongoing blocks; permanently delete expired blocks 12 hours after end and removed blocks 12 hours after removal, even for future scheduled blocks. Controlled cleanup only; no direct runtime DELETE or vendor access. No indefinite history.
- Prevent booking/rescheduling into overlapping blocks including concurrent writes. Unavailable grey and disabled, booked red and disabled; unavailable takes precedence if both. Cancellation remains possible.
- CP8 production deployment and actual vendor connectivity next. Hospital approval, encrypted transport, network restrictions, backups, privacy and abuse protection remain mandatory before real patient data.

**Change log 0.5 — 10 December 2026:** Restricted vendor contract, separate roles and controlled cleanup.

**Change log 0.6 — 18 December 2026:** Appointment lifecycle, updated scheduling and retention, staff portal, availability management and audit/retention rules.

## 18. Confirmed deployment decisions (v0.7)

This section supersedes conflicting earlier hosting and testing assumptions; prior sections remain historical context.

- Official hospital name: Pragya Mother & Child Care Hospital (PMCCH). Existing repository and application identifiers remain unchanged.
- Restore automated regression tests before deployment; use dummy data until public launch prerequisites are met.
- Selected single Mumbai Linux VPS with Nginx, Java 21 and PostgreSQL, and hospital website domain `pragyahospital.in`. Low recurring cost remains a constraint; monthly VPS billing, no AWS billing commitment at present. Private testing uses HTTPS and Basic Auth.
- Separate migration and runtime credentials; backend and database listen only on loopback until approved vendor connectivity is established. Vendor access must be restricted to the existing view and acknowledgement function, encrypted and network-restricted. Actual import/acknowledgement compatibility must be verified before public launch.
- Public appointment API abuse protection and staff login rate limiting are required. Initial public limits are configurable (120 read and 10 write requests per IP per 15 minutes); tune against real shared-IP usage. Application must not acknowledge vendor pickup; minimum retention remains 12 hours. No change to identity or patient storage contract.
- Automated encrypted local database backups are configured daily at 03:00 IST; current local retention target 24 hours, pruning only after successful backup. This is an interim operational choice, not hospital approval of production backup retention. Independent off-server backup and secure recovery of keys, stable Patient ID secret, credentials and configuration are required before public launch. AWS is not mandatory; paid storage deferred. Backup retention must not create a permanent patient registry. Hospital must approve retention and operational responsibilities.
- Public launch requires actual vendor connectivity, successful backend dependency assessment, independent recovery capability and hospital approval of privacy, security, retention, data location and operations. No real patient data or removal of private testing gate before approval.

**Change log 0.7 — 20 December 2026:** Private deployment architecture, restored testing requirement, abuse protection, interim backup approach and outstanding launch prerequisites.

## 19. Interim production readiness decisions (v0.8)

This section supersedes conflicting network, backup and development-scope decisions in earlier sections. Hospital approval is not implied.

- Developer approved interim public IPv4 PostgreSQL vendor access because a fixed vendor public IP is unavailable. TLS/SCRAM required, hostname verification recommended, restricted view/acknowledgement only, five authenticated connections and password-failure banning. Private networking/VPN or allowlisting remains preferred and deferred for investigation. Hospital must approve the interim exposure before real patient data.
- Developer selected VPS-only daily encrypted database backups (03:00 IST, pruning older than 24 hours after successful backup); no routine laptop downloads or paid off-server storage at present. Offline encrypted configuration/schema recovery package and key custody are maintained separately. Complete VPS loss may lose all appointment data including unread requests. Hospital must explicitly accept this risk or require independent data backup before launch. Full replacement VPS restoration is untested.
- Actual vendor durable import, acknowledgement and lifecycle verification remain mandatory. Resolve the stale-read acknowledgement race before public launch; no revised contract has yet been approved. Existing identity, retention, scheduling and staff requirements remain unchanged.
- Static hospital content and visual improvements may proceed locally on `main` while vendor testing is pending. No invented hospital facts, functional changes or production deployment without separate approval. Preserve existing appointment/staff workflows and regression coverage.
- Keep private website authentication and dummy-only policy until launch prerequisites and hospital approval are satisfied. Current backend stack uses Spring Boot 4.2.1; see CHECKPOINT.md for implementation evidence.

**Change log 0.8 - 30 December 2026:** Interim vendor network and backup decisions, pending hospital risk acceptance, parallel local static frontend scope.

## 20. Frontend refresh decisions (v0.18)

- Retain the two-tier desktop header with Reception and language selection, Staff Login in navigation only and Updates as the short label. On phones use exactly five fixed items in order: Branches, Book, raised Home, Specialities and More. The hamburger and More share secondary links.
- The homepage features a single booking CTA, three speciality cards and a compact Why Choose Us section. Keep Manage Appointment in the shared footer. See [frontend handover](FRONTEND_REFRESH.md) for layout details.
- Provide English and Hindi together for all existing and future pages, including patient and staff workflows, validation, errors and accessible labels. Use the shared dictionaries and switch without losing the route, entered data or staff session. Default to English and store only the language preference for this feature. Existing scheduling, privacy and authentication contracts remain unchanged.
- The common `/about` page shows the hospital introduction, exterior photograph, vision and mission. The remaining information uses expandable sections in order of introduction video, story, historical and inauguration photos, registrations, accreditations and awards. Keep unverified text and media clearly marked for local review only. Omit unsupported sections before publication.

- Specialities includes Mother Care with obstetrics, gynaecology and a dedicated infertility treatment page, Child Care and Orthopaedics. Each view includes Planning Your Visit followed by Meet Your Specialists. Keep unverified specialist profiles clearly marked locally with booking disabled. Verify service availability before publication.
- The bilingual Lanka and Ramnagar guides share hospital facilities and reception contacts. Include separate branch galleries, clearly labelled map searches until pins are verified and branch-aware Contact Us links. Use local samples only in development. Online booking remains Lanka-only. Direct Ramnagar enquiries to reception.
- The bilingual Doctors directory at `/doctors` uses searchable cards with speciality filters. Show centre and qualifications on directory and speciality cards. Place experience in the detailed profile. Mark sample profiles clearly and keep booking disabled for them.
- The shared English/Hindi Facilities page at `/facilities` uses colour-coded icons throughout, without photos or centre-specific listings. Support search, category filters, feature tags and optional facility-specific details. Link ambulance enquiries to reception for now. Preserve the existing booking flow.
- The bilingual Gallery at `/gallery` uses mosaic album covers with photo counts, category filters and a segmented All media / Photos / Videos switch. Each album opens its own grid with an enlarged viewer. Keep the selected filters on return. Local sample illustrations and video placeholders require replacement before publication.
- Updates at `/news` features the newest matching item, filters for notices, services and articles, and an expanded reader. The recruitment banner links to `/careers`. Footer Quick Links contains only Mother Care, Child Care and Careers.
- Careers uses expandable roles and one application form for listed and future roles. Preselect a listed job title or allow a custom title for future roles. Require name and callback number. Skills and a PDF CV up to 1 MiB are optional. Review before sending to the hospital with the role in the subject and body. Sample roles are development-only.

- Contact Us at `/contact` provides bilingual branch information, Enquiry and Feedback. Require a callback number for enquiries. Allow anonymous feedback and keep visitor email optional for both. Exclude medical records and emergencies.
- Send contact submissions and job applications via authenticated backend SMTP to the configured hospital recipient. Validate and limit submissions server-side. Keep drafts in memory and report success only after SMTP acceptance. No form database, appointment email or credentials in the frontend. Mailbox access, attachment handling and retention require review before launch.

## 21. Short appointment references (v0.19)

- Generate eight independent Crockford Base32 characters with Java SecureRandom using `0123456789ABCDEFGHJKMNPQRSTVWXYZ`. Store uppercase without separators. Enforce uniqueness across retained requests in PostgreSQL. Retry reference collisions up to eight total booking attempts. Preserve the independent UUID Idempotency-Key and return the original reference on a matching retry.
- Return `appointmentReference` on creation, management and staff rows. Use it in the JSON body for lookup, cancellation and rescheduling. Keep it stable through changes. Display and copy in groups of four, for example `K7M4-X9P2`. Accept ASCII input in either case with an optional middle hyphen and trim surrounding whitespace. Treat O as 0 and I or L as 1. Reject U, other malformed values and legacy UUIDs.
- A reference alone authorizes patient management. The hospital accepts the reduced guessing resistance of 40 random bits (32⁸ possibilities) compared with UUID v4. Anyone holding a valid code can view or change an eligible request. Keep rate limiting, private handling guidance and no-store responses. Keep codes out of URLs, logs and persistent browser storage. Retention limits uniqueness to existing rows.
- Keep the HMAC Patient ID separate. Use the internal appointment UUID for vendor deduplication and acknowledgement. Preserve vendor permissions, scheduling, first pickup and unread-request protection.
- Option A requires coordinated migration, backend and frontend release. Backfill existing records without providing legacy UUID lookup. Resolve outstanding old references before switching. See [cutover checks](../docs/psql.md#session-13-flyway-v16).

**Change log 0.19 - 2 January 2027** — Approved short patient and staff references, the 40-bit trade-off and coordinated cutover.

**Change log 0.18 - 31 December 2026:** Approved both branch guides. Appointment design selection follows.

**Change log 0.17 - 31 December 2026:** Approved bilingual Careers and application email. Branch design selection follows with shared facilities.

**Change log 0.16 - 31 December 2026:** Approved Contact Us and contact-only email. Careers design selection follows.

**Change log 0.15 - 31 December 2026:** Approved Updates, Careers entry points and revised footer links. Contact Us design selection follows.

**Change log 0.14 - 31 December 2026:** Approved Gallery albums and the segmented media switch. News design selection follows.

**Change log 0.13 - 31 December 2026:** Approved the 23-card Facilities page and selected Gallery for the next design review.

**Change log 0.12 - 31 December 2026:** Approved Doctors layout A with centre on cards and experience in profiles.

**Change log 0.11 - 31 December 2026:** Approved bilingual Specialities and deferred Branches.

**Change log 0.10 - 31 December 2026:** Approved bilingual switching and the combined About Us design. Future pages include both languages from the start.

**Change log 0.9 - 30 December 2026:** Confirmed shared navigation, homepage, footer and site-wide bilingual scope.
