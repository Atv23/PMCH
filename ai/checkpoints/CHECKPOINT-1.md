# Checkpoint 1 — Infrastructure and initial database setup

**Status:** Complete (historical). Reconstructed from the cumulative Checkpoint 3 record; original Checkpoint 1 test logs and commit hash are not separately documented in that record.

Current status: [central tracker](../CHECKPOINT.md). Requirements: [Requirement.md](../Requirement.md).

## 1. Technology stack

| Layer | Technology |
|---|---|
| Backend | Java 21, Spring Boot 4.2.0 |
| Build | Maven Wrapper |
| Persistence | Spring Data JPA |
| Database | PostgreSQL |
| Schema migrations | Flyway |
| Frontend (planned) | React + Vite |
| Source control | GitHub |

## 2. Local development environment

| Tool | Version or configuration |
|---|---|
| Operating system | Windows 11 |
| Java | 21.0.4 LTS |
| Node.js | v20.18.0 |
| npm | 10.8.2 |
| Git | 2.40.1 |
| PostgreSQL | 19.0 |
| Maven | Maven Wrapper |
| Editors | VS Code and Vim |

PostgreSQL service: `postgresql-x64-19`. PostgreSQL 17 is also installed. Do not uninstall it without checking existing dependencies. The PostgreSQL console code-page warning is currently non-blocking.

## 3. Local database configuration

| Setting | Value |
|---|---|
| Database | pmch_db |
| Host | localhost |
| Port | 5432 |
| Development username | postgres |
| Encoding | UTF8 |

Connect using:

`psql -U postgres -h localhost -p 5432 -d pmch_db`

The administrator account is currently used for local development only. Restricted application and vendor accounts remain outstanding.

## Initial schema and outcome

### V1 — Initial schema

File: `backend/src/main/resources/db/migration/V1__create_initial_schema.sql`

Created separate patients and appointments tables using UUID identifiers. This design was superseded after the identity and retention requirements were revised. V1 remains unchanged and must not be edited.

Spring Boot, Maven Wrapper, PostgreSQL and Flyway infrastructure established. V1 success was subsequently verified during Checkpoints 2 and 3. The original schema is obsolete; see [Checkpoint 2](CHECKPOINT-2.md). Local administrator credentials are for development only.
