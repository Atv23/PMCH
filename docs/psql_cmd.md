# PMCH Web – Developer Commands

Quick reference for local development using Windows PowerShell, PostgreSQL, and Spring Boot.

## 1. PostgreSQL

### Connect to PostgreSQL

Connect to the default `postgres` database:

```powershell
psql -U postgres -h localhost -p 5432 -d postgres
```

Connect directly to the PMCH database:

```powershell
psql -U postgres -h localhost -p 5432 -d pmch_db
```

### Set database password

Set the password as an environment variable for the current PowerShell session:

```powershell
$env:DB_PASSWORD = Read-Host "Enter PostgreSQL password"
```

This is required before starting the Spring Boot application.

### Useful psql commands

| Command | Description |
|---|---|
| `\l` | List databases |
| `\c pmch_db` | Connect to PMCH database |
| `\dt` | List tables |
| `\d patients` | Describe patients table |
| `\d appointments` | Describe appointments table |
| `\dn` | List schemas |
| `\du` | List database users and roles |
| `\q` | Exit psql |

### Useful SQL queries

Check the current database:

```sql
SELECT current_database();
```

List application tables:

```sql
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;
```

Check Flyway migration history:

```sql
SELECT *
FROM flyway_schema_history
ORDER BY installed_rank;
```

Check patients:

```sql
SELECT * FROM patients;
```

Check appointments:

```sql
SELECT * FROM appointments;
```

Check appointments along with patient details:

```sql
SELECT
    a.appointment_id,
    p.patient_id,
    p.first_name,
    p.last_name,
    a.doctor_id,
    a.appointment_time,
    a.vendor_picked_up
FROM appointments a
JOIN patients p ON p.patient_id = a.patient_id
ORDER BY a.appointment_time;
```

## 2. PostgreSQL Windows Service

Check PostgreSQL services:

```powershell
Get-Service *postgres*
```

Start PostgreSQL 19:

```powershell
Start-Service postgresql-x64-19
```

Stop PostgreSQL 19:

```powershell
Stop-Service postgresql-x64-19
```

## 3. Spring Boot Backend

Navigate to the backend directory:

```powershell
cd A:\Projects\PMCH_web\backend
```

Set the database password:

```powershell
$env:DB_PASSWORD = Read-Host "Enter PostgreSQL password"
```

Run the application:

```powershell
.\mvnw.cmd spring-boot:run
```

Stop the running application:

```text
Ctrl + C
```

Run tests:

```powershell
.\mvnw.cmd test
```

Clean and run tests:

```powershell
.\mvnw.cmd clean test
```

Package the application:

```powershell
.\mvnw.cmd clean package
```

## 4. Flyway Database Migrations

Migration files are located at:

```text
backend/src/main/resources/db/migration/
```

Naming convention:

```text
V1__create_initial_schema.sql
V2__migration_description.sql
V3__another_migration.sql
```

Important:
- Never modify a migration that has already been successfully applied.
- Create a new migration file (`V2`, `V3`, etc.) for subsequent schema changes.
- Flyway automatically detects and applies pending migrations when the application starts.

## 5. Git Commands

Check working tree status:

```powershell
git status
```

View changes:

```powershell
git diff
```

Stage all changes:

```powershell
git add -A
```

Commit changes:

```powershell
git commit -m "Describe your changes"
```

Push changes:

```powershell
git push
```

Pull latest changes:

```powershell
git pull
```

View recent commits:

```powershell
git log --oneline -10
```

## 6. Project Paths

| Component | Path |
|---|---|
| Project root | `A:\Projects\PMCH_web` |
| Backend | `backend/` |
| Database migrations | `backend/src/main/resources/db/migration/` |
| Frontend | `frontend/` |
| Documentation | `docs/` |
| Requirements | `ai/Requirement.md` |
| Project checkpoint | `ai/CHECKPOINT.md` |

## 7. Important Notes

- Never hardcode database passwords in configuration files.
- Never commit passwords, API keys, or other secrets to Git.
- `DB_PASSWORD` is set only for the current PowerShell session.
- Use dummy patient data during development. Do not use real patient information in local testing.
- Keep database schema changes version-controlled through Flyway migrations.
