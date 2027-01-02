# PMCH — PostgreSQL and local development guide

Updated 10 December 2026 (CP5). Windows PowerShell, PostgreSQL 19, Java 21, Maven Wrapper. Local dummy data only. Do not run provisioning again on an existing configured database without reviewing its state.

## 1. Consoles and connections

PowerShell prompt `PS A:\Projects\PMCH_web>` runs programs; psql prompt `pmch_db=>` runs SQL and backslash commands. `=#` indicates superuser; `=>` non-superuser; `->` typically means unfinished SQL. Prompt names the database, not the user. SQL ends with semicolon; backslash commands do not. Use `\r` to clear an unfinished query, `ROLLBACK;` after a failed transaction, `\q` to exit. Never paste output as commands.

PowerShell:

```powershell
psql -h localhost -p 5432 -U postgres -d postgres -W
```

`-h` host, `-p` port, `-U` role, `-d` database, `-W` prompt for password. Password input is not echoed. `postgres` is the administrative database; `pmch_db` development; `pmch_test_db` disposable integration tests. Verify identity before any modification:

```sql
SELECT current_database(), current_user;
```

| psql command | Meaning |
|---|---|
| `\conninfo` | Connection details |
| `\l` | Databases |
| `\du` | Roles |
| `\c pmch_db pmch_app` | Switch database and role |
| `\dn+` | Schemas and grants |
| `\dt public.*` | Tables |
| `\d public.appointment_requests` | Table definition |
| `\dv vendor.*` | Views |
| `\df+ vendor.*` | Functions |
| `\dp public.*` | Object grants |
| `\ddp` | Default privileges |
| `\q` | Exit |

Windows code-page warning is informational for ASCII commands; use appropriate UTF-8 terminal configuration if needed.

## 2. Roles and access

| Role | Purpose | Permissions |
|---|---|---|
| postgres | Administrator | Provision roles/databases, ownership transfer |
| pmch_migrator | Flyway and schema owner | DDL, migration history, privileged test fixtures |
| pmch_app | Backend runtime | SELECT base table, INSERT six supplied columns, execute cleanup |
| pmch_vendor | Vendor | SELECT seven-column view, execute acknowledgement |

Runtime/vendor cannot directly update/delete appointments, manipulate timestamps, create application objects or read Flyway history. Vendor cannot access base table. Migrator is privileged, never share its credentials with vendor. Local roles share credentials across dev/test databases; other databases may still permit CONNECT via PUBLIC. Network restrictions, TLS, separate deployment migration process and production approval remain outstanding.

## 3. Provision a fresh local installation

Run as postgres in psql connected to postgres. Create roles once per cluster (skip existing roles after verifying attributes). Passwords set interactively; never embed them in SQL files.

```sql
CREATE ROLE pmch_migrator WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
CREATE ROLE pmch_app WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
CREATE ROLE pmch_vendor WITH LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
\password pmch_migrator
\password pmch_app
\password pmch_vendor
CREATE DATABASE pmch_db OWNER postgres;
CREATE DATABASE pmch_test_db OWNER postgres;
```

For each newly created database, configure CONNECT and schema creation as follows (skip CREATE DATABASE if already present):

```sql
REVOKE ALL PRIVILEGES ON DATABASE pmch_db FROM PUBLIC;
GRANT CONNECT ON DATABASE pmch_db TO pmch_migrator, pmch_app, pmch_vendor;
GRANT CREATE ON DATABASE pmch_db TO pmch_migrator;
REVOKE ALL PRIVILEGES ON DATABASE pmch_test_db FROM PUBLIC;
GRANT CONNECT ON DATABASE pmch_test_db TO pmch_migrator, pmch_app, pmch_vendor;
GRANT CREATE ON DATABASE pmch_test_db TO pmch_migrator;
\c pmch_db postgres
REVOKE ALL PRIVILEGES ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO pmch_migrator;
GRANT USAGE ON SCHEMA public TO pmch_app;
ALTER DEFAULT PRIVILEGES FOR ROLE pmch_migrator REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
\c pmch_test_db postgres
REVOKE ALL PRIVILEGES ON SCHEMA public FROM PUBLIC;
GRANT USAGE, CREATE ON SCHEMA public TO pmch_migrator;
GRANT USAGE ON SCHEMA public TO pmch_app;
ALTER DEFAULT PRIVILEGES FOR ROLE pmch_migrator REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
```

Fresh local databases receive V1–V16 through Flyway using migrator credentials. Do not manually create application tables. V1/V2 are historical migrations; V2 replaces the old patients/appointments schema and refuses migration with existing records. Never edit an applied migration.

### Upgrade an existing V2 database owned by postgres

Only for the historical CP5 transition, after backup/review and stopping backend. Connect to pmch_db as postgres; verify identity, V2 state and existing owners. Apply role/database/schema setup above as appropriate, then transfer existing objects in one transaction:

```sql
BEGIN;
ALTER TABLE public.appointment_requests OWNER TO pmch_migrator;
ALTER TABLE public.flyway_schema_history OWNER TO pmch_migrator;
ALTER FUNCTION public.set_appointment_pickup_time() OWNER TO pmch_migrator;
REVOKE EXECUTE ON FUNCTION public.set_appointment_pickup_time() FROM PUBLIC;
COMMIT;
```

Do not use this upgrade block on a fresh database before Flyway creates objects. Start backend with correct credentials to apply V3–V5. Existing CP5 databases already have these migrations.

## 4. Environment variables and backend

PowerShell, backend directory `A:\Projects\PMCH_web\backend`. Session variables are inherited by Maven/Java; do not print their values or commit them.

```powershell
$env:DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Enter pmch_app password' -AsSecureString)).Password
$env:FLYWAY_DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Enter pmch_migrator password' -AsSecureString)).Password
$env:VENDOR_DB_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Enter pmch_vendor password' -AsSecureString)).Password
```

Vendor password is needed only for integration tests. PATIENT_ID_SECRET is the stable private HMAC key, not a DB password. Preserve existing value; never casually regenerate. Check presence without printing values:

```powershell
'DB_PASSWORD','FLYWAY_DB_PASSWORD','VENDOR_DB_PASSWORD','PATIENT_ID_SECRET' | ForEach-Object { [PSCustomObject]@{Variable=$_; Configured=(-not [string]::IsNullOrWhiteSpace([Environment]::GetEnvironmentVariable($_)))} }
```

```powershell
.\mvnw.cmd spring-boot:run
```

Stop with Ctrl+C. Runtime connects as pmch_app; Flyway uses pmch_migrator and same database URL. JPA validates schema. Temporary disable cleanup for local inspection:

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--pmch.cleanup.enabled=false"
```

No persistent config change. Default retention 12 hours, interval 300000 ms, enabled true. Restart to apply changes. Reducing retention can immediately make read records eligible.

## 5. Vendor contract

PowerShell:

```powershell
psql -h localhost -p 5432 -U pmch_vendor -d pmch_db -W
```

SQL (dummy data only):

```sql
SELECT appointment_id, patient_id, first_name, last_name, appointment_time, doctor_id, read_status FROM vendor.appointment_requests WHERE read_status = FALSE;
```

View also exposes acknowledged requests until cleanup. Import durably, deduplicate by appointment UUID, then acknowledge the exact UUID. Example dummy UUID (replace with actual dummy request UUID):

```sql
SELECT vendor.acknowledge_appointment('00000000-0000-4000-8000-000000000501'::UUID);
```

ACKNOWLEDGED = first pickup; ALREADY_ACKNOWLEDGED = previously picked up; NOT_FOUND = missing/cleaned up (also null input). Commit acknowledgement transaction; retry safely after uncertain response. Never acknowledge failed import. No direct UPDATE, INSERT, DELETE or timestamp access. Pickup is not appointment confirmation. Actual vendor implementation still needs verification.

## 6. Cleanup and inspection

Scheduler calls repository SELECT public.cleanup_expired_appointments(retentionHours). SECURITY DEFINER executes with migrator privileges; only read rows with picked_up_at at or before cutoff are deleted. Trigger records first pickup; repeat does not reset it. App has no direct DELETE. Function rejects null/nonpositive hours (22023), but accepts shorter positive periods; this is a known limitation. Never manually invoke cleanup on real data without approval.

As migrator, inspect metadata and aggregate counts rather than patient payloads:

```sql
SELECT current_database(), current_user;
SELECT COUNT(*) AS remaining_appointments FROM public.appointment_requests;
SELECT installed_rank, version, description, success FROM public.flyway_schema_history ORDER BY installed_rank;
SELECT tgname, tgenabled FROM pg_trigger WHERE tgrelid = 'public.appointment_requests'::regclass AND NOT tgisinternal;
SELECT has_table_privilege('pmch_app','public.appointment_requests','DELETE') AS app_direct_delete, has_table_privilege('pmch_vendor','vendor.appointment_requests','SELECT') AS vendor_read;
SELECT has_function_privilege('pmch_app','public.cleanup_expired_appointments(integer)','EXECUTE') AS app_cleanup, has_function_privilege('pmch_vendor','vendor.acknowledge_appointment(uuid)','EXECUTE') AS vendor_ack;
```

Expected app_direct_delete false, other three true. Trigger O means enabled for normal origin sessions. V1–V5 describe the historical CP5 baseline. Check through V16 locally.

## 7. Integration tests

Stop development backend. Use disposable pmch_test_db with dummy data only, sequential tests. Check environment override names before running; do not print values:

```powershell
Get-ChildItem Env: | Where-Object { $_.Name -match '^(SPRING_|PMCH_|DB_|FLYWAY_|VENDOR_|PATIENT_ID_|JAVA_TOOL_OPTIONS$|JDK_JAVA_OPTIONS$|MAVEN_OPTS$|MAVEN_ARGS$)' } | Select-Object -ExpandProperty Name | Sort-Object
```

Review/remove conflicting overrides before continuing. Test profile uses pmch_test_db and disables scheduler except ScheduledCleanupTests. Explicit URLs reduce risk; helper identity checks occur after context startup, not before Flyway. Never run against production or valuable data.

```powershell
.\mvnw.cmd clean verify "-Dspring.profiles.active=test" "-Dspring.datasource.url=jdbc:postgresql://localhost:5432/pmch_test_db" "-Dspring.flyway.url=jdbc:postgresql://localhost:5432/pmch_test_db"
```

Do not globally disable cleanup in full suite; scheduler test enables it locally. Targeted permission tests:

```powershell
.\mvnw.cmd test "-Dtest=DatabasePermissionTests" "-Dspring.profiles.active=test" "-Dspring.datasource.url=jdbc:postgresql://localhost:5432/pmch_test_db" "-Dspring.flyway.url=jdbc:postgresql://localhost:5432/pmch_test_db" "-Dpmch.cleanup.enabled=false"
```

After tests connect as migrator to pmch_test_db, run identity/count/trigger/history checks above. Expect zero appointments, O trigger, five successful migrations. Privileged fixtures backdate timestamps transactionally and restore trigger; do not copy fixture operations to development/production. Remove test-only password when finished:

```powershell
Remove-Item Env:VENDOR_DB_PASSWORD -ErrorAction SilentlyContinue
```

Close terminal or remove session DB credentials when no longer needed; preserve stable Patient ID secret.

## 8. Troubleshooting and service commands

PowerShell (service start/stop may require administrator; stopping interrupts all local databases):

```powershell
Get-Service *postgres*
Start-Service postgresql-x64-19
Stop-Service postgresql-x64-19
```

Password failure: verify role, database, port; reset only intended role using `\password role` as administrator if necessary. Relation not found: verify database and schema; old patients/appointments tables are obsolete. Permission denied (42501): expected for prohibited operations; do not grant broad access to fix it. Undefined column (42703): vendor timestamps intentionally hidden. Failed transaction: ROLLBACK then investigate. Flyway checksum mismatch: investigate history; never edit applied migrations or blindly repair. Missing environment variable: check presence only. Do not expose secrets or patient payloads in logs/screenshots.

## 9. Git and paths

Project root `A:\Projects\PMCH_web`; backend `backend/`; frontend `frontend/`; migrations `backend/src/main/resources/db/migration/`; requirements `ai/Requirement.md`; tracker `ai/CHECKPOINT.md`; detailed history `ai/checkpoints/`.

PowerShell at project root:

```powershell
git status --short
git diff HEAD
git diff --cached --check
git log --oneline -10
git pull --ff-only origin main
git push origin main
```

Stage only intended paths, review staged changes, commit implementation and documentation separately. Never commit secrets, generated files or real patient data. Review remote commit after push.

## Session 13 Flyway V16

Local verification completed 2 January 2027. The Java migration lives in `backend/src/main/java/db/migration/V16__add_appointment_reference.java`. It takes an exclusive table lock through backfill and commit. It enforces unique, non-null eight-character codes with a format check. The restricted vendor view and UUID acknowledgement function are unchanged.

For future release planning only, subject to separate approval:

1. Reconcile active requests, including the pending vendor test. Old UUIDs cannot be used for patient lookup after cutover. Backfill assigns codes without notifying holders. Arrange a verified transition for outstanding requests or wait for their normal lifecycle to finish. Preserve unread rows.
2. Plan a maintenance window, verified recovery point and rollback of the matching application and database versions. Drain old writers before migration. Old inserts cannot satisfy the required column. Avoid mixed frontend/backend versions and refresh cached clients.
3. Run Flyway with migrator privileges. Check history and aggregate counts without exposing codes, then verify booking, retry, management, staff and vendor pickup with dummy data before reopening.

```sql
SELECT count(*) AS total, count(appointment_reference) AS populated, count(DISTINCT appointment_reference) AS distinct_codes FROM public.appointment_requests;
```

All three counts must agree. Run backend integration tests only on disposable local dummy databases with both datasource and Flyway URLs explicitly set. The isolated test harness uses `jdbc:postgresql://127.0.0.1:55432/pmch_test_db`. The upgrade test requires its own fresh empty cluster with `PMCCH_EMPTY_UPGRADE_DB=true`. Never enable it against an existing database.
