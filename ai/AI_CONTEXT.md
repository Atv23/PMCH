# AI Context — PMCH Hospital Appointment Website

> Read this file first when continuing work on this repository in a new ChatGPT session.
>
> Last reviewed: 6 December 2026

## 1. Repository and project

- GitHub repository: https://github.com/Atv23/PMCH
- Default branch: `main`
- Local Windows project root: `A:\Projects\PMCH_web`
- Project: appointment-request website for PMCH hospital.
- The developer works primarily in Windows PowerShell and VS Code.
- The developer prefers concise, practical, one-step-at-a-time guidance. Avoid asking multiple questions or repeating settled decisions.

## 2. Read these project documents

Read these in order before making substantial changes:

1. `ai/AI_CONTEXT.md` — session entry point, repository workflow, and working rules.
2. `ai/CHECKPOINT.md` — latest verified implementation status, completed work, open work, and next step.
3. `ai/Requirement.md` — functional/business requirements, confirmed decisions, assumptions, and unresolved questions.
4. `docs/psql_cmd.md` — local PostgreSQL, backend, Flyway, and Git commands.

The checkpoint is the source of truth for **what has actually been implemented**. The requirements document is the source of truth for **what the application is expected to do**. Do not treat a proposed requirement as an implemented feature.

## 3. Project summary

The application will let patients submit appointment requests. Patient and appointment records are stored in PostgreSQL.

The third-party appointment vendor has requested direct database access rather than receiving appointment data through REST APIs. The vendor's mandatory fields are:

- Patient ID
- Patient first name
- Patient last name
- Appointment time
- Doctor ID

The vendor also needs to mark an appointment/request as read or picked up. This must not be confused with appointment confirmation.

A returning patient must retain the same Patient ID. Patients and appointments are separate records; one patient can have multiple appointments.

## 4. Technology and current implementation

| Layer | Technology |
|---|---|
| Frontend (planned) | React + Vite |
| Backend | Java 21 + Spring Boot 4.2.0 |
| Build | Maven Wrapper |
| Persistence | Spring Data JPA |
| Database | PostgreSQL 19 locally |
| Schema migrations | Flyway |
| Source control | GitHub |

Current repository state, as last inspected:

- Spring Boot backend project exists under `backend/`.
- PostgreSQL datasource is configured in `backend/src/main/resources/application.properties`.
- Database password is read from `DB_PASSWORD`; never hardcode or request the password.
- Flyway migration `V1__create_initial_schema.sql` creates `patients` and `appointments`, with UUID primary keys and a `vendor_picked_up` boolean.
- The local database `pmch_db` was created and V1 was successfully applied.
- The Maven test build passed (one test) and the Spring Boot application started successfully.
- Patient/Appointment Java entities, repositories, service logic, APIs, and frontend have not yet been implemented according to Checkpoint 1.
- `README.md` was empty at the time this context file was created.

Do not assume the local database is accessible from this session. Verify repository files through GitHub and ask the developer to run local commands when runtime/database state needs checking.

## 5. How to inspect the live repository

The developer pushes changes from their local VS Code/PowerShell Git setup. The GitHub integration can inspect the repository after the push.

Repository: `Atv23/PMCH`  
Branch: `main`

When asked to check the latest code:

1. Fetch the current files from the repository's default branch (or the explicitly named branch).
2. Start with `ai/CHECKPOINT.md` and `ai/Requirement.md` to understand context.
3. Fetch the relevant source files, configuration, migrations, and tests. Do not rely on old chat snippets when live files are available.
4. For a change review, inspect the current file contents and, where possible, compare the relevant commit/branch or review the user's `git diff` output.
5. Report concrete findings with file paths and line references where available. Distinguish verified facts from assumptions.
6. Do not claim to monitor GitHub continuously. Re-fetch the repository whenever the developer asks for a live check.

Useful GitHub file links:

- [Repository](https://github.com/Atv23/PMCH)
- [Requirements](https://github.com/Atv23/PMCH/blob/main/ai/Requirement.md)
- [Checkpoint](https://github.com/Atv23/PMCH/blob/main/ai/CHECKPOINT.md)
- [Backend Maven configuration](https://github.com/Atv23/PMCH/blob/main/backend/pom.xml)
- [Datasource configuration](https://github.com/Atv23/PMCH/blob/main/backend/src/main/resources/application.properties)
- [Initial database migration](https://github.com/Atv23/PMCH/blob/main/backend/src/main/resources/db/migration/V1__create_initial_schema.sql)
- [Developer commands](https://github.com/Atv23/PMCH/blob/main/docs/psql_cmd.md)

## 6. Local change-review workflow

The developer edits and tests locally, then shares the current Git state when a review is needed.

Ask for these PowerShell outputs when relevant:

```powershell
git status
git diff HEAD
```

- `git status` identifies modified, added, deleted, and untracked files.
- `git diff HEAD` shows tracked working-tree changes relative to HEAD, including staged changes.
- New untracked files do not appear in `git diff HEAD`; ask for their contents or inspect them from the pushed repository after the developer commits and pushes.
- If needed, use `git diff --cached` for staged-only changes and `git ls-files --others --exclude-standard` to list untracked files.

Review all relevant additions, modifications, and deletions. Check for accidental secrets, generated files, unrelated changes, migration mistakes, and compatibility issues. Do not ask the developer to paste passwords or real patient information.

## 7. Important development rules

- Work incrementally. Give one practical next step and wait for its result when appropriate.
- Do not start frontend or hosting work ahead of the agreed backend milestone unless the developer changes priority.
- Keep development local for now. Domain registration and production hosting are deliberately deferred and do not block coding.
- Use dummy patient data only during development.
- Never commit database passwords, credentials, API keys, or real patient data.
- Keep backend secrets out of frontend code.
- Use least-privilege database access. The vendor must not receive administrator credentials or unrestricted database permissions.
- Vendor PostgreSQL compatibility and its exact SQL/data contract are still unconfirmed. Do not implement the production vendor interface based on guesses.
- Patient matching must not use phone number alone as proof of identity. Phone numbers can change or be shared. Prefer a hospital MRN if the hospital confirms one; otherwise use a stable generated identifier and an approved identity-resolution process.
- Keep vendor pickup/read status separate from hospital appointment confirmation.
- Do not modify a Flyway migration that has already been applied. Add a new versioned migration (V2, V3, etc.) for schema changes.
- The current `updated_at` columns have insert defaults only; automatic update behaviour has not yet been implemented.
- Production deployment requires hospital approval and a review of privacy, security, backups, data location, connectivity, and uptime.

## 8. Current next step

According to Checkpoint 1, the next planned development work is backend domain modelling:

1. Create the `Patient` JPA entity mapped to `patients`.
2. Create the `Appointment` JPA entity mapped to `appointments`.
3. Create Spring Data repositories.
4. Implement patient matching/registration and appointment creation service logic.
5. Add backend APIs and tests.

Before starting, re-read the latest `ai/CHECKPOINT.md` and inspect the live repository so this plan is not followed blindly if the code has since changed.

## 9. Keeping project context current

At each meaningful milestone:

- Update `ai/CHECKPOINT.md` with completed work, verification evidence, current status, open issues, and the next step.
- Update `ai/Requirement.md` only when a business requirement, confirmed decision, assumption, or open question changes. Do not use it as a running code-progress log.
- Update this `ai/AI_CONTEXT.md` only when repository workflow, project-wide working rules, architecture pointers, or other session-entry information changes.
- Commit and push the documentation updates along with the relevant project changes.

When starting a new session, do not ask the developer to repeat information already documented here or in the latest checkpoint. Verify the live files first.