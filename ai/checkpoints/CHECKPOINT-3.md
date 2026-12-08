# Checkpoint 3 — Appointment submission backend

**Date:** 8 December 2026. **Status:** Implementation and documentation pushed and reviewed; final post-correction verification evidence remains outstanding. Earlier infrastructure and cleanup evidence is in [Checkpoint 1](CHECKPOINT-1.md) and [Checkpoint 2](CHECKPOINT-2.md).

Current status: [central tracker](../CHECKPOINT.md). Requirements: [Requirement.md](../Requirement.md).

## 1. Checkpoint 3 — Appointment submission implementation

Implementation commit: [0b55a5aa59ffe224f2d31188d67216e74e1c092d](https://github.com/Atv23/PMCH/commit/0b55a5aa59ffe224f2d31188d67216e74e1c092d), reviewed on GitHub main on 8 December 2026. All nine changed files were reviewed through the commit diff. No migration, entity, repository or cleanup changes in this commit.

New components (relative to backend/src/main/java/com/pmch/backend):

- dto/AppointmentRequest.java — required fields, name and doctor ID length limits of 100, mobile length limit of 32, OffsetDateTime, redacted toString.
- dto/AppointmentResponse.java — appointment UUID and acknowledgement message only.
- service/AppointmentService.java — transactional submission, existing PatientIdGenerator, approved entity fields and repository save. Original names are stored; normalized names are used for identity generation.
- controller/AppointmentController.java — POST /api/appointments, Jakarta validation, HTTP 201.
- exception/InvalidAppointmentRequestException.java and exception/GlobalExceptionHandler.java — generic HTTP 400 messages for invalid fields, invalid identity inputs and malformed JSON. Broad exception handler removed before push.

application.properties adds server.error.include-message=never, server.error.include-binding-errors=never, server.error.include-stacktrace=never, server.error.include-exception=false and spring.mvc.log-request-details=false. These settings are not a comprehensive logging/privacy guarantee.

### API contract

POST /api/appointments with application/json:

```json
{"firstName":"Dummy","lastName":"Patient","mobileNumber":"9876543210","appointmentTime":"2027-01-15T10:30:00+05:30","doctorId":"DOC001"}
```

HTTP 201 response: appointmentId (UUID) and message (Appointment request submitted successfully.). No patient identity or vendor status is returned. Submission is not appointment confirmation. Invalid inputs return HTTP 400 with a generic message. The vendor continues to use direct PostgreSQL access.

## 2. Checkpoint 3 verification evidence

Developer-reported clean test on 8 December 2026 at 17:02:32 IST: 28 tests, zero failures, errors or skips; BUILD SUCCESS (15.844 seconds). Includes 17 existing tests, 3 AppointmentServiceTest tests and 8 AppointmentControllerTest tests. Packaging succeeded at 17:04:31 IST. These results preceded removal of the broad exception handler. Developer subsequently reported completion of final instructions and pushed; explicit post-correction test output was not supplied. Assistant did not execute local tests.

Manual live API and PostgreSQL results:

- Two valid submissions created distinct UUIDs and the same deterministic Patient ID.
- Invalid mobile and malformed JSON returned HTTP 400; no additional rows persisted. Error message bodies were verified by automated tests, not displayed by manual PowerShell requests.
- Names, requested time and doctor ID persisted correctly; read_status false, created_at populated, picked_up_at NULL.
- Nine expected database columns; no mobile or email columns.
- Flyway V1 and V2 successful.
- Both dummy records deleted; final row count zero.
- Source logging scan found only existing cleanup logger. Runtime console privacy review and shutdown were instructed; developer reported done without detailed evidence.

## 3. Outstanding work and limitations

- Confirm final clean verify output (28 tests), runtime log review, backend shutdown and removal of any temporary cleanup overrides if not already done.
- Checkpoint 3 documentation push verified in commit `01e0546374f70624ff6a127cb9a954205e68a184`.
- Improve test precision later: assert persisted rows by returned UUID rather than broad findAll matches; cover length limits, all required fields and standard HTTP error semantics.
- Doctor configuration, appointment availability and future-date rules remain undefined or unimplemented. Duplicate submissions are allowed; no deduplication requirement has been established.
- Service relies on REST boundary for DTO validation. Production abuse protection, safe operational diagnostics, restricted vendor and application database accounts, connectivity, hosting, backups and hospital approval remain pending.
- No production security or deployment approval is implied.

## 4. Next milestone — Checkpoint 4

React + Vite appointment form, following Requirement.md section 12. Inspect existing frontend repository state first. Plan doctor selection and date/time handling without inventing hospital availability rules. Integrate with POST /api/appointments using local development proxy or appropriately restricted CORS; handle submission acknowledgement and validation errors without implying appointment confirmation. Use dummy data only. Restricted vendor access and local end-to-end testing follow the frontend milestone.

## Conclusion

Implementation complete for local development. No additional feature work required for this milestone. Final test output and runtime privacy confirmation remain unverified. Proceed with frontend development using dummy data.
