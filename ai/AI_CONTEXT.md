# AI Context — PMCH Hospital Appointment Website

> Read this file first when continuing work on this repository in a new ChatGPT session.
>
> Last reviewed: 8 December 2026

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

PMCH is a temporary appointment-request collection and forwarding website, not a permanent patient registry. UI inputs: first name, last name, mobile number, doctor and requested appointment time. No email. Generate a deterministic HMAC-SHA256 Patient ID from normalized name and mobile; never persist mobile or a permanent mapping. Changed name/mobile may generate a new ID. Identical inputs are not proof of unique medical identity.

Vendor reads PostgreSQL directly and requires Patient ID, first/last name, appointment time, doctor ID and ReadStatus. ReadStatus is per request and authorizes deletion after a working 12-hour window from first read. Unread requests remain. Read is not appointment confirmation. Target design is a single temporary request table; compact 16-character Base32 ID and timestamp trigger are proposed, not implemented.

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
- The initial Maven test and application startup passed. On 8 December the developer reported two passing tests, including persistence integration testing against V1.
- Patient/Appointment entities and repositories were added locally and tested against V1; their design is now superseded. Revised schema, HMAC generator, cleanup, service, APIs and frontend are not implemented. Local changes have not been independently reviewed or verified on GitHub.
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
- Use the agreed local PostgreSQL read/status contract; defer production connectivity and permissions setup.
- Use deterministic HMAC identity as specified in Requirement.md; no permanent patient lookup or mobile storage. Keep the key private and stable; do not log raw mobile or request payloads.
- Keep vendor pickup/read status separate from hospital appointment confirmation.
- Do not modify a Flyway migration that has already been applied. Add a new versioned migration (V2, V3, etc.) for schema changes.
- V1 updated_at columns remain in the existing schema; the revised design omits them. Cleanup must use first-read time, not submission time.
- Production deployment requires hospital approval and a review of privacy, security, backups, data location, connectivity, and uptime.

## 8. Current next step

Checkpoint 2 remains open. Review local Git status/diff and untracked files; verify V1 tables contain only disposable dummy data before any destructive migration. Then implement V2 and revise the JPA model and tests, followed by HMAC generation and read/cleanup logic. Do not modify V1 or start production work. See Requirement.md for proposed encoding and retention details.

## 9. Keeping project context current

At each meaningful milestone:

- Update `ai/CHECKPOINT.md` with completed work, verification evidence, current status, open issues, and the next step.
- Update `ai/Requirement.md` only when a business requirement, confirmed decision, assumption, or open question changes. Do not use it as a running code-progress log.
- Update this `ai/AI_CONTEXT.md` only when repository workflow, project-wide working rules, architecture pointers, or other session-entry information changes.
- Commit and push the documentation updates along with the relevant project changes.

When starting a new session, do not ask the developer to repeat information already documented here or in the latest checkpoint. Verify the live files first.