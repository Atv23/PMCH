# Hospital Appointment Application --- Requirements

> **Document:** `Requirement.md`\
> **Document version:** 0.1\
> **Last updated:** 5 December 2026\
> **Status:** Initial requirements baseline --- discovery and design
> still in progress\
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
2.  Store patient and appointment information reliably.
3.  Give the appointment vendor **direct database access** so it can
    query the required data. The vendor has explicitly said it does not
    want to receive the data through REST APIs.
4.  Allow the vendor to indicate when it has read or picked up a
    request.
5.  Reuse the same patient ID when the same patient returns for another
    appointment.
6.  Keep the database and application design simple enough to develop
    and maintain independently.

### 2.2 Scope priority

**Initial development priority:** - Patient registration /
identification - Appointment request form - Backend validation and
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

### 4.1 Integration method

-   The vendor requires **direct access to the database**.
-   The vendor intends to execute database queries to retrieve
    appointment information.
-   The vendor has said it does not want the data delivered through REST
    APIs.
-   The database engine and connection requirements supported by the
    vendor have not yet been confirmed.

### 4.2 Mandatory fields required by the vendor

The vendor has identified these fields as mandatory:

  Required field       Meaning
  -------------------- -------------------------------------------
  Patient ID           Stable identifier for the patient
  Patient first name   Patient's first name
  Patient last name    Patient's last name
  Appointment time     Date and time of the appointment request
  Doctor ID            Hospital/vendor identifier for the doctor

Additional fields may be included based on the hospital's requirements
and the vendor's confirmation.

### 4.3 Vendor request pickup / read status

The vendor needs a way to indicate that it has read or picked up a
patient request.

A database field such as `vendor_status` or an equivalent integration
status is being considered. The exact values and transition rules have
not been confirmed.

A possible status workflow for discussion is:

-   `PENDING` --- request is available for the vendor to retrieve.
-   `PROCESSING` --- vendor has picked up the request.
-   `COMPLETED` --- vendor has completed its work, if this status is in
    scope.
-   `FAILED` --- vendor could not process the request, if this status is
    in scope.

The distinction between "read/picked up" and "appointment
confirmed/booked" must be preserved. Reading a request does not
necessarily mean that an appointment has been successfully booked.

### 4.4 Database permissions and isolation

The intended approach is to give the vendor a dedicated database account
with only the permissions required for the integration.

Proposed approach: - Allow the vendor to read only the required patient
and appointment fields. - Allow updates only to explicitly approved
integration/status fields. - Do not give the vendor administrator
credentials. - Do not allow unrestricted access to unrelated hospital
data. - Do not allow deletion of patient or appointment records unless
explicitly approved and justified.

A database view can expose the mandatory fields without exposing every
column in the underlying tables. PostgreSQL permissions can be used to
restrict which fields/tables the vendor can update.

Direct database access must still be secured. The database should not be
exposed openly to the internet. The connection method may involve a
private network/VPN or firewall allowlisting of the vendor's fixed IP,
together with encrypted database connections. The actual method depends
on the vendor's infrastructure and the hospital's IT/security approval.

------------------------------------------------------------------------

## 5. Patient Identity and Patient ID

### 5.1 Requirement

If the same patient visits again, the vendor should receive the **same
patient ID** for that patient.

A new appointment should not create a new patient identity when the
patient is already known to the hospital.

### 5.2 Phone number considerations

Phone number was considered as a way to identify returning patients.
However, a phone number is not a permanent or unique identity because:

-   A patient may change their phone number.
-   A phone number may later be reassigned to another person.
-   Multiple family members may share one phone number.
-   A phone number alone does not prove the identity of the person
    submitting the form.

A hash of the phone number, or a hash of phone number plus patient name,
is **not selected as the permanent patient ID**. Such a hash changes
when the input changes and does not reliably resolve shared or
reassigned phone numbers. Hashing a phone number also does not make it
anonymous.

### 5.3 Proposed patient identification approach

Preferred order:

1.  If the hospital already has an established Medical Record Number
    (MRN) or patient identifier, confirm whether that should be the
    authoritative patient ID.
2.  Otherwise, generate a random, non-meaningful, stable patient ID when
    a patient is first registered.
3.  Store that ID in the database and reuse it for subsequent
    appointments.
4.  Treat phone number as changeable contact information and one
    possible lookup field, not as the permanent identity.
5.  When a phone number changes, verify the patient's identity using a
    hospital-approved process before updating the existing patient
    record.
6.  Keep appropriate audit/history information for changes where
    required.
7.  Provide a process for resolving duplicate patient registrations.

Example only: `PAT-8F31A92`. The final format and whether the ID is
generated by this application or supplied by the hospital are open
decisions.

Phone-number verification alone may not distinguish family members
sharing a number. The hospital must decide what identity verification is
appropriate before automatically linking a submission to an existing
patient.

------------------------------------------------------------------------

## 6. Proposed Data Model

The following is an initial design proposal, not a final schema.

### 6.1 `patients`

  Proposed column   Purpose
  ----------------- -----------------------------------
  `patient_id`      Stable unique patient identifier
  `first_name`      Patient's first name
  `last_name`       Patient's last name
  `phone_number`    Current contact number
  `created_at`      Patient record creation timestamp
  `updated_at`      Last update timestamp

Additional fields may be added after the hospital confirms its
requirements. Previous phone numbers, identity-verification records, and
audit history may require separate tables rather than overwriting
information without trace.

### 6.2 `appointments`

  Proposed column      Purpose
  -------------------- ---------------------------------------------------
  `appointment_id`     Unique appointment/request identifier
  `patient_id`         Reference to the patient
  `doctor_id`          Hospital/vendor doctor identifier
  `appointment_time`   Requested appointment date and time
  `status`             Hospital appointment workflow status, if required
  `vendor_status`      Vendor pickup/integration status
  `created_at`         Request creation timestamp
  `updated_at`         Last update timestamp

The exact appointment statuses, whether the patient selects a doctor or
department, and whether the time is requested or confirmed are open
decisions.

### 6.3 Vendor-facing data

A restricted view or equivalent database interface may expose at least:

-   Patient ID
-   Patient first name
-   Patient last name
-   Appointment time
-   Doctor ID

The vendor's ability to update pickup status should be restricted to the
approved integration field(s).

------------------------------------------------------------------------

## 7. Data Retention, History, and Database Growth

### 7.1 Retaining records

The database should preserve patient identity across repeat visits.
Appointment history may also be useful to the hospital and vendor.

There is no requirement established so far to keep every record forever.
The hospital must define retention, archival, and deletion rules, taking
applicable legal and operational requirements into account.

### 7.2 Archiving and CSV exports

Exporting records to CSV before archiving or deleting them is a possible
operational feature.

However: - CSV is useful for reports, exports, and data migration. - CSV
is not a complete substitute for a relational database backup. -
Exported files contain patient information and require access control,
secure storage, and retention rules. - Any deletion must follow the
hospital's approved retention policy. - Backups should be managed
separately from ordinary CSV exports.

### 7.3 Capacity

PostgreSQL does not impose a per-patient or per-row licence charge.
Database size is ultimately constrained by the storage and resources of
the machine or hosting service running it.

Actual storage usage depends on row sizes, indexes, audit history,
backups, and future features. Capacity should be monitored rather than
assuming the database can grow without limit.

------------------------------------------------------------------------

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
8.  Maintain appropriate audit records for important changes and vendor
    status updates.
9.  Establish secure backups and test restoration.
10. Define patient-data retention, archival, export, and deletion
    policies with the hospital.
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

The domain and production hosting provider do not need to be purchased
or finalised before coding begins.

Suggested development sequence:

1.  Confirm vendor database compatibility and exact data contract.
2.  Finalise patient identity rules and the initial database schema.
3.  Set up PostgreSQL locally.
4.  Implement backend patient lookup/registration and appointment
    creation.
5.  Implement the appointment form in React.
6.  Create the vendor-facing database view/account and restricted update
    permissions.
7.  Test vendor queries and pickup/status updates using dummy data.
8.  Add validation, error handling, audit logging, and automated tests.
9.  Review security, backup, retention, and operational requirements
    with the hospital.
10. Select and configure production hosting, domain, network
    connectivity, and backups.
11. Add static hospital information pages and other approved features.

------------------------------------------------------------------------

## 13. Confirmed Decisions and Working Assumptions

The following captures the current understanding. Items marked as
proposed still require confirmation.

  -----------------------------------------------------------------------
  Topic                               Current understanding
  ----------------------------------- -----------------------------------
  Main purpose                        Hospital appointment-request
                                      application

  Immediate priority                  Appointment form, backend,
                                      database, vendor integration

  Vendor integration                  Direct database access; vendor does
                                      not want REST API delivery

  Vendor mandatory fields             Patient ID, first name, last name,
                                      appointment time, doctor ID

  Vendor pickup indication            Vendor must be able to indicate
                                      that it has read/picked up a
                                      request

  Patient ID                          Must remain the same for the same
                                      patient across repeat visits

  Phone number                        Contact/lookup information, not a
                                      permanent identity

  Patient ID strategy                 Prefer hospital MRN if available;
                                      otherwise generate and store a
                                      stable random ID

  Database                            PostgreSQL proposed

  PostgreSQL licence/subscription     Not required; software is free

  Backend                             Java + Spring Boot proposed

  Frontend                            React + Vite proposed

  Domain                              Can be purchased later

  Hosting                             Can be selected later; excluded
                                      from the current database
                                      licence-cost decision

  Availability                        24/7 expected

  Appointment volume                  High, exact number unknown

  Monthly infrastructure budget       Tentative ₹500--₹1,000

  Development data                    Dummy data until production
                                      approvals are in place
  -----------------------------------------------------------------------

------------------------------------------------------------------------

## 14. Open Points

These items must be clarified before the relevant design or production
decisions are finalised.

### 14.1 Vendor requirements

-   [ ] Which database engines does the vendor support: PostgreSQL,
    MySQL, SQL Server, Oracle, or others?
-   [ ] Does the vendor require a particular PostgreSQL version or
    connection/SSL configuration?
-   [ ] What exact patient ID format does the vendor accept (UUID,
    string, numeric, or a hospital MRN)?
-   [ ] What exact date/time format and timezone does the vendor expect?
-   [ ] Does the vendor need only to read requests and mark them as
    picked up, or must it also update appointment confirmation,
    rejection, rescheduling, and other statuses?
-   [ ] Which exact column(s) does the vendor need to update?
-   [ ] How does the vendor avoid processing the same request more than
    once? Is a pickup/claim mechanism required?
-   [ ] Where is the vendor's application hosted?
-   [ ] Does the vendor have a fixed public IP, VPN, or another
    supported secure connection method?
-   [ ] Can the vendor provide a sample SQL query or a written database
    integration specification?

### 14.2 Hospital and patient identity

-   [ ] Does the hospital already have a patient ID or Medical Record
    Number (MRN) that must be reused?
-   [ ] If no MRN exists, what patient ID format should this application
    generate?
-   [ ] What process will verify a patient's identity when their phone
    number changes?
-   [ ] How should the application handle family members sharing one
    phone number?
-   [ ] How should duplicate patient records be reviewed and merged?
-   [ ] Which additional patient fields does the hospital require?
-   [ ] Which doctor IDs are valid, and who maintains the doctor list?
-   [ ] Is the appointment time selected by the patient a requested time
    or a confirmed booking time?
-   [ ] Does the hospital want an appointment confirmation or
    notification sent to the patient?

### 14.3 Data retention and privacy

-   [ ] What is the hospital's approved patient-data retention period?
-   [ ] Which appointment records must remain available for operational
    or legal reasons?
-   [ ] Who may export patient and appointment data?
-   [ ] Where should archived exports and backups be stored, and for how
    long?
-   [ ] Who at the hospital will approve privacy, security, and
    production data-handling arrangements?

### 14.4 Infrastructure and cost

-   [ ] Does the hospital already have an always-on server or approved
    hosting arrangement?
-   [ ] What is the numerical expected appointment volume per day/month
    and the expected peak traffic?
-   [ ] What uptime and recovery expectations does the hospital have?
-   [ ] Is the tentative ₹500--₹1,000/month infrastructure budget
    acceptable to the hospital, or is ₹0 still required?
-   [ ] Which hosting provider and data region are approved for real
    patient data?
-   [ ] What backup frequency and recovery requirements are needed?

### 14.5 Application scope

-   [ ] What hospital information pages are required?
-   [ ] Which departments and doctors should appear in the form?
-   [ ] What additional fields should be included in the first release?
-   [ ] Is an administrative interface needed for hospital staff to
    view/manage requests?
-   [ ] Who will maintain doctor details and other hospital information?

------------------------------------------------------------------------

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

**Document maintenance:** Update the version, date, confirmed decisions,
and change log whenever requirements or design decisions change. Keep
unresolved items in the Open Points section until explicitly confirmed.
