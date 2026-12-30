# PMCCH repository instructions for Codex

After this file, read `ai/AI_CONTEXT.md`, `ai/CHECKPOINT.md`, `ai/Requirement.md`, then `ai/FRONTEND_REFRESH.md` for frontend work, `docs/psql.md` and relevant detailed checkpoints. Report conflicts before changing behavior.

## Local workflow
- Windows repository: `A:\Projects\PMCH_web`; GitHub: Atv23/PMCH; default branch main.
- Codex may run read-only local Git commands to inspect the branch, status, history and diffs. Do not change Git state or track remotes. Only the developer commits and pushes.
- The ChatGPT Project handles requirements, UI design and planning. Codex works from approved handovers and local files for implementation, testing, debugging and documentation. Preserve existing edits and compare files directly.
- Plan every implementation in numbered phases. Present each phase's scope, expected files, verification and acceptance criteria before editing. Work only on the approved phase, one numbered substep at a time. Report changed paths, checks, blockers and assumptions, then wait for approval before advancing. Use single-line PowerShell and SQL commands.
- Prefer automated regression tests; distinguish actual test results from historical evidence. Do not install dependencies or change configuration unnecessarily.
- Keep documentation and implementation commits separate. Update checkpoint documents at milestone closure or approved handover; record actual hashes and results only.

## Safety and scope
- CP9 remains open. Keep production Basic Auth and dummy-only policy. Deployment requires explicit approval. No VPS changes or deployment during frontend refresh.
- Work directly on local `main` for the frontend refresh. Check the branch and working tree before editing. Preserve appointment booking, cancellation, rescheduling, staff authentication/dashboard, availability, API and backend scheduling behavior.
- No secrets, real patient data, mobile persistence, permanent patient registry, or appointment email. Never print credentials or regenerate PATIENT_ID_SECRET. Preserve deterministic identity, restricted vendor access, first pickup, retention and unread-request protection.
- Never edit applied Flyway migrations. Backend integration tests only against disposable local dummy database with explicit datasource/Flyway URLs. Do not touch production databases.
- No invented hospital facts, qualifications, services, photographs or claims. Use clearly marked placeholders locally only. Do not publish patient/staff images without appropriate permission.
