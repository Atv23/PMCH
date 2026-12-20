# CP8 — Private deployment and public launch prerequisites

**Evidence date:** 20 December 2026. Private deployment complete; public go-live pending. Documentation closure requires remote review. Developer-run evidence and assistant source review are distinguished below.

## 8.1–8.2 Regression and security

- CP7 implementation `486f03123769610f91f857e8d78468d816751709`, documentation `da67a85bf49cace0ffa5a622ca3681fd9ca7fd21` reviewed in prior work; CP7 closed.
- CP8.1 `a8514b7491ff5288b7b4c235c569cdc420d10d7d` restored/expanded tests. Developer confirmed 237 backend and 302 frontend based on suite totals; frontend lint/build passed. Remote review of principal scenarios, not exhaustive assertion equivalence.
- CP8.2 `cce15934dda243d32708ec05a74b9d9c66b25ded` reviewed all 11 changed/new file patches. Public rate limits 120 reads/10 writes per IP/15 min; bounded in-memory limiter, separate buckets; staff limiter before preliminary gate; cleanup startup rejects retention below 12 hours; V15 blocks application false-to-true read_status transition while vendor acknowledgement remains permitted. No applied migration edited. UUID bearer reference risk retained; shared-IP and single-instance limiter limitations remain.
- Developer Maven clean verify on disposable pmch_test_db: 243 tests, 0 failures/errors/skips, BUILD SUCCESS 49.341 s, 19 Dec 03:02:42 IST. Frontend unchanged, 302 previously passed (545 combined across runs). V15 applied locally. npm audit 0 vulnerabilities. No independent assistant runtime tests.

## 8.3–8.4 Hosting and infrastructure

- AIC Cloud Mumbai KVM VPS, Ubuntu 24.04.5 LTS, 1 vCPU, 4 GB RAM, 40 GB NVMe, static IPv4; ₹599 first month, ₹749 renewal quoted, taxes unconfirmed. Domain pragyahospital.in purchased via Spaceship ($5.97 quoted annual price); Cloudflare DNS-only apex A and www CNAME. Existing .com ownership unresolved. Provider reliability, data handling, domain account ownership/2FA/renewal and hospital-controlled contact verification pending.
- Non-root sudo administrator `pmcchadmin`, key-only SSH, root/password/keyboard-interactive login disabled. UFW deny incoming except 22/80/443 IPv4/IPv6. Unattended upgrades enabled; 2 GiB swap, swappiness 10, reboot verified. Java 21.0.13.1, Nginx 1.24.0, PostgreSQL 16.16 (local 19). All 15 migrations applied; V12 intentionally empty.
- Roles postgres, pmch_migrator, pmch_app, pmch_vendor; restricted DB/schema/table/column/function grants. Runtime service user pmcch nologin. Root-only environment files `/etc/pmcch/backend.env` (DB password, stable Patient ID secret, three staff hashes) and `migration.env` (Flyway password). Existing Patient ID secret transferred and hash matched; no secret values recorded. Staff BCrypt cost 12. Potential shell prompt exposure during initial password entry requires rotation of any affected credentials before launch; no values recorded.

## 8.5 Deployment

- Deployed commit `cce15934dda243d32708ec05a74b9d9c66b25ded`; developer clean local HEAD/origin match. Maven package skipped tests after prior verify, BUILD SUCCESS 10.735 s; frontend npm ci/build Vite 8.4.2, 65 modules, JS 545.81 kB (gzip 161.80), bundle warning. JAR SHA-256 `d3952a326ef25ce618293efef0960dcd441ac5d943fd372bab25e13b4d26a1e5`; original frontend archive SHA-256 `b3d64218dcafd31ab55aa85bf41aa7f53beae697b4c7f5eca33270c8f8d8bbe2`; transfer matched. Final individual hashes for all 25 frontend files matched original dist.
- JAR `/opt/pmcch/backend/backend.jar` root:pmcch 640; frontend `/var/www/pmcch` root-owned. Separate transient migration service applied V1–V15; runtime Flyway disabled. `pmcch-backend.service` loopback 8080, Java heap 256–1024 MiB, restart on failure, NoNewPrivileges, PrivateTmp, ProtectSystem=strict, ProtectHome. Nginx `/etc/nginx/sites-available/pmcch` SPA routing, API proxy, 1 MiB body limit, strips Authorization and untrusted forwarded headers, sets actual client IP; Tomcat trusts loopback only. Spoofing test verified same actual IP; write limit produced 429, exact threshold not verified; read bucket independent. Temporary diagnostics removed.
- HTTPS apex/www, ECDSA certificate expires 20 March 2027 08:59:42 UTC, renewal timer and dry run successful. HTTP redirects, HSTS, CSP (inline CSS allowed), nosniff, DENY framing, no-referrer, permissions policy. Basic Auth private gate retained, no public launch. Browser patient checks 7/8 (console not verified), staff 10/10, availability 6/6; dummy cancellation/reschedule and block removal verified. Reboot and service recovery verified. No real data.

## 8.6 Vendor connectivity — partial

PostgreSQL TLS enabled, minimum TLS 1.2, SCRAM; certificate copied by `/etc/letsencrypt/renewal-hooks/deploy/pmcch-postgresql-tls.sh`, root:postgres key 640. Hostname/chain verification and renewal dry run with deploy hooks passed. Shared web/DB private key is a trade-off. Simulated external TCP 5432 test failed; packet capture saw no incoming packets, upstream restriction/NAT suspected but not proven. Actual vendor IP unknown. Temporary firewall/listener/HBA changes reverted; database loopback only, services active. Actual vendor connectivity and durable import/acknowledgement remain mandatory; SSH tunnel alternative not tested.

## 8.7 Verification

### 8.7.1–2 Backup and restore

- PostgreSQL custom-format dump of dummy database (63 KiB) restored to disposable same-cluster pmch_restore_test, 83 archive entries; counts 1 appointment, 1 availability, 15 migrations; object ACLs/functions/triggers checked. Restore DB dropped. Existing cluster roles reused; not full disaster recovery. Dump SHA-256 `d07a1aebea9ef6a9aaebe4f8a1d56798147e2a3a564cdaa0568274eb237075fe` matched Windows decrypted test archive. GPG public key only on VPS, RSA3072 encryption subkey, expiry 19 Dec 2028; private key in dedicated Windows keyring. Offline recovery copy and import test deferred. No key material recorded here.
- `/usr/local/sbin/pmcch-backup.sh` root 700, pipefail, streams pg_dump to GPG, temporary encrypted file then rename, prunes matching backups older than 1440 minutes after successful creation. `/var/backups/pmcch` root 700, files 600. `pmcch-backup.service` root oneshot and timer daily 03:00 Asia/Kolkata, Persistent=true. Syntax/systemd validation and manual execution successful. First scheduled run not observed; pruning not runtime tested. Journal logging only, no proactive alerts. Daily RPO up to 24 hours under successful runs, not guaranteed. Local retention interim, hospital approval pending. AWS signup stopped at billing; no paid off-server storage established. Independent backup and secure recovery of roles, DB ACLs, secrets, configuration and private key remain required.

### 8.7.3 Dependency assessment — deferred

OWASP Dependency-Check 13.1.0 failed NVD HTTP 429 after 11:05. OSV-Scanner 2.8.0 installed, POM scan excluded all 11 packages; DOT dependency tree generated successfully but unsupported by scanner. No valid backend vulnerability clearance. Frontend npm audit zero findings; not a guarantee of security.

### 8.7.4 Resource baseline

3.8 GiB total RAM, 733 MiB used, 3.1 GiB available; swap 2 GiB unused; disk 4.5/38 GiB used (12%); load 0.00, 1 vCPU. Service memory backend 293224448 bytes, Nginx 5332992, PostgreSQL 92270592; all active. No upgrade indicated at baseline; concurrent load untested.

### 8.7.5 Configuration audit

Developer outputs reviewed: SSH effective settings, UFW and sockets, actual systemd units, Nginx site, certificate/timers, backup and TLS hook scripts, sensitive permissions, PostgreSQL effective settings/HBA, role flags, DB/schema/table/column/default ACLs, seven function owners/security modes/ACLs/search paths, four enabled triggers, redacted environment variable names, deployment checksums, enabled services and unattended upgrades. No blocking defect identified within inspected scope. Function bodies not re-extracted from live DB; prior migration source review and metadata verification, not exhaustive security audit. X11 forwarding enabled (optional disable), TCP forwarding retained for potential tunnel. PostgreSQL max_connections 100, shared_buffers 128 MiB, log_statement none, log_min_duration_statement -1. Runtime cannot directly DELETE; vendor SELECT view and execute acknowledgement only; V15 trigger enabled. No secrets displayed in audit. Full effective Nginx include tree and environment values not independently audited. Local Git clean and HEAD/origin match; historical remote implementation review recorded above.

### 8.7.6 Cleanup

Two obsolete pre-vendor-test PostgreSQL configuration copies removed. One identified dummy appointment and one removed availability block deleted by administrator; both table counts zero. New encrypted backup `pmch_db-20261220T154312Z.dump.gpg` 6.7 KiB created successfully; previous dummy backup deleted. Backend, Nginx, PostgreSQL active. Basic Auth file retained intentionally. No repeat restore of final empty backup. No assertion of forensic erasure of logs or storage.

### 8.7.7 Readiness and 8.8 documentation

Private deployment accepted; public launch NOT approved. Outstanding: actual vendor connectivity/import/acknowledgement; successful backend vulnerability scan; independent encrypted backups and offline recovery of stable secret, key, roles and configuration; hospital privacy/security/retention/data location/operations approval; rotate potentially exposed credentials; verify account control and renewal contacts. Scheduled backup/pruning, failure alerts, load testing and remaining CP6/7 verification gaps recorded as unverified. Keep Basic Auth and dummy-only policy until approval. No further planned application changes except genuine defects or approved requirements. Documentation commit to be pushed separately and reviewed remotely; hash not yet available.
