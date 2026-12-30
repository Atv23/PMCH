# AI Context — PMCH Hospital Appointment Website

> Read this file first when continuing work on this repository in a new ChatGPT session.
>
> Last reviewed: 30 December 2026

## 1. Repository and project

- GitHub repository: https://github.com/Atv23/PMCH
- Default branch: `main`
- Local Windows project root: `A:\Projects\PMCH_web`
- Project: official PMCCH (Pragya Mother & Child Care Hospital) website, initially focused on appointment requests.
- The developer works primarily in Windows PowerShell and VS Code, and also uses Vim. Keep editor-generated undo, swap and backup files out of Git.
- Prefer concise, practical, one-step-at-a-time guidance. Avoid asking multiple questions or repeating settled decisions.
- Provide each PowerShell and SQL command on a single line.
- When updating documentation, provide complete replacement Markdown files, preferably downloadable, rather than partial edits or appends.

## 2. Read these project documents

Read these in order before making substantial changes:

1. `ai/AI_CONTEXT.md` — session entry point, repository workflow, and working rules.
2. `ai/CHECKPOINT.md` — latest verified implementation status, completed work, open work, and next step.
3. `ai/Requirement.md` — functional/business requirements, confirmed decisions, assumptions, and unresolved questions.
4. `docs/psql.md` — local PostgreSQL, backend, Flyway, and Git commands.
5. Relevant `ai/checkpoints/CHECKPOINT-N.md` files — detailed milestone history; read only those needed for the task.

The checkpoint is the source of truth for **what has actually been implemented**. The requirements document is the source of truth for **what the application is expected to do**. Do not treat a proposed requirement as an implemented feature.

## 3. Project summary

PMCH is the official hospital website under development. Its appointment subsystem is a temporary request collection and forwarding workflow, not a permanent patient registry. UI inputs: first name, last name, mobile number, doctor and requested appointment time. No email. Generate a deterministic HMAC-SHA256 Patient ID from normalized name and mobile; never persist mobile or a permanent mapping. Changed name/mobile may generate a new ID. Identical inputs are not proof of unique medical identity.

Vendor reads PostgreSQL directly through `vendor.appointment_requests`, exposing the approved fields and appointment UUID. Acknowledge only after durable import using `vendor.acknowledge_appointment(uuid)`; deduplicate by UUID. ReadStatus is per request and authorizes deletion after a configurable retention period, minimum 12 hours from latest acknowledgement, and only after appointment time has passed. Unread requests remain. Read is not appointment confirmation.

The implemented design uses a single temporary appointment_requests table, a 16-character Crockford Base32 HMAC-based Patient ID, a database-managed first-read timestamp and scheduled backend cleanup. Staff portal uses preliminary access verification, role-based server sessions and doctor availability blocks with controlled retention.

## 4. Technology and current implementation

| Layer | Technology |
|---|---|
| Frontend | React + Vite |
| Backend | Java 21 + Spring Boot 4.2.1 |
| Build | Maven Wrapper |
| Persistence | Spring Data JPA |
| Database | PostgreSQL 19 locally; 16.16 on VPS |
| Schema migrations | Flyway |
| Source control | GitHub |

Current implementation status is maintained in [CHECKPOINT.md](CHECKPOINT.md). Detailed historical evidence is in `checkpoints/CHECKPOINT-N.md`.

Do not assume the local database is accessible from this session. Verify repository files through GitHub and ask the developer to run local commands when runtime/database state needs checking.

Local database roles: `postgres` administrator, `pmch_migrator` schema owner/Flyway, `pmch_app` runtime, `pmch_vendor` restricted view and acknowledgement. Runtime cleanup calls `public.cleanup_expired_appointments(integer)` without direct DELETE. Use DB_PASSWORD for app, FLYWAY_DB_PASSWORD for migrations and VENDOR_DB_PASSWORD for vendor tests only. See docs/psql.md for provisioning.

## 5. How to inspect the live repository

The developer pushes changes from their local VS Code/PowerShell Git setup. The GitHub integration can inspect the repository after the push.

Repository: `Atv23/PMCH`  
Branch: `main`

When asked to check the latest code:

1. Fetch the current files from the repository's default branch (or the explicitly named branch).
2. Read AI_CONTEXT.md, CHECKPOINT.md and Requirement.md in that order to understand context.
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
- [Developer commands](https://github.com/Atv23/PMCH/blob/main/docs/psql.md)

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

After every developer push, inspect the latest remote commit and report findings before proceeding. Review all relevant additions, modifications, and deletions. Check for accidental secrets, generated files, unrelated changes, migration mistakes, and compatibility issues. Do not ask the developer to paste passwords or real patient information.

## 7. Important development rules

- Work incrementally. Give one practical next step and wait for its result when appropriate. Prefer source review and automated tests over repetitive manual checks. For substantial multi-part file edits provide complete replacements; otherwise give exact search anchors and replacement code. Do not introduce an empty first line in supplied code.
- Do not start frontend or hosting work ahead of the agreed backend milestone unless the developer changes priority.
- CP8 is the production deployment milestone; use dummy data until security, vendor connectivity and hospital approval are verified.
- Use dummy patient data only during development.
- Never commit database passwords, credentials, API keys, or real patient data.
- Keep backend secrets out of frontend code.
- Use least-privilege database access. The vendor must not receive administrator credentials or unrestricted database permissions.
- Use the agreed PostgreSQL read/status contract; interim public IPv4 vendor access is enabled with TLS/SCRAM and restricted permissions; actual integration and hospital risk approval remain pending. See CP9.
- Use deterministic HMAC identity as specified in Requirement.md; no permanent patient lookup or mobile storage. Keep the key private and stable; do not log raw mobile or request payloads.
- Keep vendor pickup/read status separate from hospital appointment confirmation.
- Do not modify a Flyway migration that has already been applied. Add a new versioned migration (V2, V3, etc.) for schema changes.
- Preserve first pickup; cleanup uses latest acknowledgement and past appointment time. V14 enforces minimum 12-hour retention. Availability blocks expire 12 hours after end or removal. Never automatically delete unread requests.
- Never regenerate PATIENT_ID_SECRET casually. Changing the secret or identity normalization algorithm changes generated Patient IDs.
- Run integration tests only against the disposable local `pmch_test_db` containing dummy data; use explicit datasource and Flyway URLs. See docs/psql.md.
- Reducing the configured retention period may make existing read requests immediately eligible for deletion.
- Public go-live requires hospital approval and a review of privacy, security, backups, data location, connectivity, and uptime.

The frontend uses React Router, native Fetch, a Vite development proxy and Temporal polyfill. Scheduling is authoritative in backend application.properties and exposed through GET /api/appointments/settings; no frontend fallback. Production routing uses Nginx and a loopback-only backend; see CP8 for deployment evidence.

## 8. Current next step

Follow the current tracker in `ai/CHECKPOINT.md`; do not duplicate its changing milestone status here.

## 9. Keeping project context current

At the end of each major checkpoint (not at intermediate steps, except an explicitly approved cross-session handover such as CP9):

- Keep `ai/CHECKPOINT.md` concise: roadmap, current implementation, verification summary, outstanding issues and next step.
- Create or finalize `ai/checkpoints/CHECKPOINT-N.md` when a major checkpoint ends; record objective, scope, implementation, files, decisions, verification, commits and limitations there. Preserve completed milestone records; do not append all history to the central tracker.
- Update `ai/Requirement.md` only when a business requirement, confirmed decision, assumption, or open question changes. Do not use it as a running code-progress log.
- Update this `ai/AI_CONTEXT.md` only when repository workflow, project-wide working rules, architecture pointers, or other session-entry information changes.
- Commit and push documentation separately after implementation verification and remote review.

When starting a new session, do not ask the developer to repeat information already documented here or in the latest checkpoint. Verify the live files first.

## 10. Testing and deployed environment

The CP7 testing exception was superseded in CP8.1. Maintain automated regression coverage; use disposable local dummy-data databases. Do not run integration tests against the VPS database. Record actual results and distinguish source review from developer-run tests. Rotate any exposed credentials before public launch; preserve PATIENT_ID_SECRET. Agree purpose, retention and deletion for new persistent fields.

- Private deployment: `https://pragyahospital.in`, Ubuntu 24.04 LTS Mumbai VPS, Nginx, Java 21, PostgreSQL 16, systemd. Keep Basic Auth enabled until public launch approval. No real patient data yet.
- Terminal 1: Windows PowerShell, local repository. Terminal 2: Ubuntu SSH, non-root sudo administrator. Identify terminal and working directory before commands; use single-line executable commands and Vim for server configuration. Prefer consolidated verification and ZIPs for substantial changes.
- Use `pmcch` for new infrastructure identifiers; retain existing repository, package, database and role identifiers. Runtime service `pmcch-backend`, JAR `/opt/pmcch/backend/backend.jar`, frontend `/var/www/pmcch`, site `/etc/nginx/sites-available/pmcch`. Secrets in root-only `/etc/pmcch/backend.env` and `/etc/pmcch/migration.env`; never display values. Flyway runs separately from runtime.
- Local encrypted backup service/timer `pmcch-backup`, daily 03:00 IST, `/var/backups/pmcch`. Offline configuration recovery verified; independent daily data backup deferred by developer, hospital data-loss risk acceptance pending. Full VPS restore untested. See CP8 for evidence and limitations.
- No further planned functional changes unless genuine defects or approved requirements warrant them. Approved parallel static frontend improvements are localhost-only on a separate branch; preserve functional workflows and do not deploy without review. Do not reopen completed work unnecessarily.
