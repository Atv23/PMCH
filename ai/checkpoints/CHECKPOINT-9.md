# CP9 — Production readiness and public launch

**Evidence date:** 30 December 2026. **Status:** In progress; private website remains protected by Basic Auth. This interim record supports a parallel localhost-only frontend workstream; it is not checkpoint closure.

## 9.1 Baseline and recovery policy (conversation Step 1)

- CP8 documentation commit `3bc8488698ef7f2350dd47d59216f45b0f372bff` was reviewed remotely and CP8 private deployment closed. Original frontend deployment remains `cce15934dda243d32708ec05a74b9d9c66b25ded`.
- Developer verified scheduled encrypted database backups and pruning on VPS. Daily 03:00 IST, pruning older than 24 hours after successful backup. Developer declined routine laptop downloads and paid off-server storage for now. Complete VPS loss can lose all appointment data; hospital acceptance remains pending. No proactive backup failure alerts verified.
- Offline encrypted configuration/schema recovery archive and independent USB private-key import/decryption were verified for the 23 December snapshot. No full replacement VPS restore rehearsed. Keep private operational documents and recovery material outside Git.

## 9.2 Dependency remediation (conversation Step 2.3)

- Runtime Maven inventory: OSV batch assessment 90/90, one affected component (Tomcat embed core 11.0.27, GHSA-hjgg-fgrg-v37h). Spring Boot parent upgraded 4.2.0 to 4.2.1; Tomcat embed core/el/websocket 11.0.30. Repeat inventory assessment 90/90, zero findings. This is not a comprehensive security guarantee.
- Developer Maven clean verify against disposable local pmch_test_db: 243 tests, zero failures/errors/skips, BUILD SUCCESS 37.709 s, 23 December. Initial run failed due to incorrect local DB credentials; corrected and rerun. Frontend unchanged, prior 302 tests remain historical evidence.
- Remote commit `8ce58e8279f7a677bc201278c26b2fa064f84a5f` reviewed again 30 December: only backend/pom.xml parent version changed. No migrations or frontend changes.
- Updated JAR deployed 30 December, SHA-256 `19c0a020e18bac5ba13eff13c5fe87b22629acdb883772ff97453a678a622ce4`; local/remote hash matched. Startup, settings API, active services and website loading verified by developer; rollback/upload staging removed. No assistant-run runtime tests.

## 9.3 Vendor network access (conversation Step 2.4)

- Provider confirmed dedicated IPv4 forwarding for all TCP/UDP ports, preserving source IP. Developer chose interim public IPv4 TCP 5432 because fixed vendor public IP is unavailable; VPN/allowlisting deferred. Vendor application reportedly runs on hospital local server. Hospital approval of this exposure is outstanding.
- PostgreSQL listens on loopback and VPS internal IPv4; HBA permits only TLS/SCRAM vendor role/database from public IPv4 before reject rule. UFW permits IPv4 TCP 5432; no corresponding IPv6 opening. Vendor connection limit 5 authenticated sessions. Existing TLS renewal hook retained.
- Fail2Ban PostgreSQL jail enabled: five password failures within 600 seconds, ban 3600 seconds; PostgreSQL log prefix includes remote address via ALTER SYSTEM. Filter and jail under /etc/fail2ban; PostgreSQL override in data directory. Synthetic regex and reserved-IP manual ban/unban checked. Five external wrong-password attempts triggered automatic ban; legitimate TLS connection worked after unban. Actual blocked traffic during ban not tested. Does not eliminate distributed abuse or connection exhaustion.
- Developer Windows psql verified external TLS verify-full using trusted CA bundle, TLS 1.3, vendor role/database, view SELECT, no direct view INSERT/UPDATE/DELETE, no public schema access, acknowledgement EXECUTE; non-TLS connection rejected. This is developer connectivity, not vendor application verification.

## 9.4 Vendor handover (conversation Step 2.5)

Connection details shared 30 December; one dummy appointment created for vendor testing. Await actual vendor connection, durable UUID-based import and acknowledgement, reschedule/cancel propagation and reconciliation. Keep dummy request until test completion, then clean up both systems. No real patient data.

Known race: vendor reads a request, patient modifies it, then vendor acknowledges UUID and may mark the newer state read despite importing the older state. Re-reading/reconciliation reduces but does not eliminate risk. Decide on version-aware acknowledgement or another verified mitigation before launch; no contract change implemented. Pickup is not confirmation.

## 9.5 Recovery update (conversation Step 2.6 — complete)

- 30 December encrypted recovery archive (58,438,052 bytes), SHA-256 `79f8111f0721357798b20dd39028a95dabdb42ebc79f3b03acf911d3e6410bb2`. Laptop and USB hashes matched; decryption/tar listing exit 0; verified backend JAR, Fail2Ban filter/jail and postgresql.auto.conf paths. Includes configuration, roles and schema only, not appointment data or Flyway history rows.
- USB key exports retained, checksum reference and private recovery runbook replaced, old archives removed from laptop/USB, temporary server exports/staging removed. All five services active (backend, nginx, PostgreSQL, backup timer, Fail2Ban). Independent USB key import test was on earlier archive with same key; not repeated for latest archive. Full restore remains untested.

## 9.6 Next: actual vendor integration (conversation Step 2.7)

Keep Basic Auth and dummy-only policy. Await vendor confirmation, verify actual import/acknowledgement/lifecycle and resolve concurrency issue. Hospital approval of privacy, security, public DB exposure, VPS-only backup/data-loss risk, retention, data location and operational ownership remains outstanding. Verify credential rotation where needed, account control/renewals, remaining CP6–8 test gaps, backup failure monitoring and load/accessibility risks. No public readiness claim. Update recovery material after significant deployment/configuration changes, including removal of Basic Auth as appropriate.

## 9.7 Parallel frontend workstream (approved scope)

While vendor testing is pending, review and improve static hospital content, branding, layout and responsive styling on localhost using `main`. Read current local documentation and source. Codex may run read-only local Git commands to inspect the branch, status, history and diffs. Do not change Git state or track remotes. Only the developer commits and pushes. Preserve appointment, staff, API, scheduling, identity, retention, database and vendor functionality. No production changes, real patient data, invented hospital details or deployment. Review the approved design, plan numbered implementation phases and run relevant automated regression tests locally. Report results and wait for approval before each subsequent phase. Keep CP9 production readiness open. Record frontend progress separately and reconcile documentation at handover. The [frontend handover](../FRONTEND_REFRESH.md) records prior review of interim documentation commit `b43cf42`. This review does not close CP9.

## 9.8 Session 13 local verification

2 January 2027 · Implementation `a1444c8` · Local only. Session 13 is complete. CP9 remains open.

- The backend suite passed 274 tests with the empty-upgrade case gated. That case passed separately on a fresh disposable database, giving 275 distinct passes. Coverage includes V15 backfill to V16, collisions, concurrent retries, management, staff access, rate limiting, vendor permissions and acknowledgement, retention and cleanup. Excluded the stale live-contact report.
- Frontend lint, production build and 387 tests passed. The built site completed the bilingual dummy lifecycle. HTTP checks confirmed idempotent retry, UUID rejection, stable references and reception visibility before and after cancellation. The isolated test database and test listeners were removed.
- Existing vendor software still needs live acceptance under §9.6. Local contract tests do not establish external connectivity or resolve the acknowledgement race. Preserve the pending vendor dummy request. Before any separately authorized release, reconcile existing UUID holders and plan the [coordinated cutover](../../docs/psql.md#session-13-flyway-v16). Keep Basic Auth and dummy-only restrictions.
