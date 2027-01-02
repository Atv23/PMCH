# Parallel frontend refresh — design and implementation handover

Session 13 closed locally on 2 January 2027. See the final section for verification. Work on localhost using main under [AGENTS.md](../AGENTS.md). CP9 remains open. No production deployment.

## FR1 — agreed direction
Official PMCCH (Pragya Mother & Child Care Hospital) common website for Lanka and Ramnagar branches. Three specialities: Mother Care, Child Care, Orthopaedics. No promotion of other hospitals. Confirm official names, Hindi branding, logo, tagline, contacts and branch/service details before publication. Existing PMCC abbreviation in frontend needs review against PMCCH. Preserve existing routes `/`, `/appointment`, `/appointment/manage`, `/staff` and all behavior; inspect actual source first. Adding branch/speciality selection to booking is outside scope unless separately approved.

### Navigation and common design
- Above 900px retain the white branding row with Reception and English/Hindi, then the teal navigation row with Staff Login at the far right. Use Updates as the short label.
- At 900px and below, the bordered hamburger and More share About Us, Doctors, Facilities, Gallery, Updates, Contact Us and Staff Login. Keep the 56px bar plus safe area with Branches, Book, raised Home, Specialities and More in that order. Both bars and the hamburger menu use #007c85.
- Reuse locally bundled Plus Jakarta Sans, navy headings, pink CTA, pastel speciality colours and compact inner-page layouts.

### FR1.3 — approved homepage concept
Official logo/name, desktop full navigation and compact mobile header; actual hospital building photo on both desktop and phone, welcoming short text/tagline, prominent Book Appointment CTA only. Attractive three speciality cards, pastel pink/blue/mint, desktop icons and short descriptions, mobile three compact side-by-side tiles. No dedicated doctors or branches section; no Manage Appointment button in landing content. Common footer and fixed mobile bottom bar. Final reference image was generated in ChatGPT; it contains illustrative building/logo, not verified assets. Reference received in Session 1. Include compact Why Choose Us highlights below the cards.

### FR1.4 — information architecture (agreed planning baseline; inner-page visual designs pending)
| Page | Content |
|---|---|
| About Us | Common hospital introduction, establishment/history, vision, mission, registrations, accreditations, awards, historical/inauguration photographs, introduction video. |
| Branches overview | Choose Lanka or Ramnagar; dedicated page for each with same structure. |
| Branch detail | Official name, approved exterior photo, address, landmarks, directions, reception, hours, confirmed consultations and doctor profile links. Link to shared Facilities. |
| Specialities overview | Three speciality cards linking to dedicated pages. |
| Speciality detail | Overview, confirmed consultations/treatments/procedures, advanced treatments, equipment, specialists/profile links, branch availability, relevant facilities/photos, applicable consultation/enquiry options. |
| Doctors | Common directory with branch/speciality filters; one profile per doctor even if both branches. Directory: portrait, name, qualifications, speciality, centre. Profile adds experience, expertise, awards, languages and branch-wise OPD timings. |
| Facilities | Shared bilingual icon gallery with 23 cards, five categories, search and selective expandable details. No photographs or branch breakdown. |
| Gallery | Bilingual mosaic, topic filters, segmented media switch, albums with photo counts and enlarged viewer. Branch filters deferred. |
| Updates & Announcements | New services/technology, official updates and articles with photos; dedicated article pages if useful. |
| Contact Us | Both branches' address, landmarks, reception, email, hours, maps/directions; approved WhatsApp/social channels. |
| Careers | Expandable roles and one application form for listed and future roles. Access from Updates and the footer. |
| Appointment/staff | Existing booking, manage, login and dashboard; visual consistency only. |

Footer: branding, quick links, branches, patient services (Book/Manage), Careers, contacts/social, copyright and approved legal links. The proposed footer Staff Login conflicts with [Requirement.md](Requirement.md) Section 17. Keep the existing header-only placement pending an explicit decision. Use a single underlying source for branch details, doctor profiles/OPD times, contacts, speciality services and facilities; reference rather than duplicate. Do not add unnecessary dependencies or CMS without approval.

## Content collection and verification
Await hospital-provided official identity, high-resolution logo, tagline, establishment year, vision/mission, registrations/accreditations/awards; both branches' contact/address/maps/hours/OPD, departments, services, doctors, facilities, emergency/pharmacy/parking/bed capacity; doctor qualifications, experience, expertise, awards, languages, branch schedules; careers, WhatsApp/social links. Collect authentic exterior, signage, interiors, consultation rooms, wards, critical care, OT/labour rooms, lab/ultrasound/equipment, pharmacy/emergency/ambulance, staff portraits/group, historical/events/awards photos and videos. Only consented media. Infertility consultation does not imply IVF. Orthopaedics poster names Dr Amit Jaiswal and Dr Samay Jaiswal and VELYS Hip Navigation; verify actual PMCCH association, branch and in-house availability before publishing; do not copy other hospital claims or statistics. Existing source lists Dr Pragya Pandey and Dr Madhukar Pandey; verify current details. Do not invent missing facts. Generated mockups are illustrative, not evidence.

## Session 1 handover - 30 December 2026

Implementation 442f5c249b25d0d8c9363b3dfa98bd188b638b8e follows workflow baseline ad65130. Phases 1-8 covered audit, design review, styles, desktop and mobile navigation, homepage, footer and verification. Phase 9 records this handover. No backend, database or production changes.

- Start in frontend/src with App.jsx, styles/design-system.css and components Header, DesktopLinks, MobileBar and Footer. Preserve the preliminary staff gate and StaffSessionGuard. The footer owns /#contact and links to booking and management.
- Cards use /#mother-care, /#child-care and /#orthopaedics for inline summaries. Preserve the anchors as dedicated pages replace them. Branches, News, Careers and other future pages are placeholders.
- Local frontend checks in frontend/: npm.cmd test passed 312/312 across 16 files (baseline 302/14), npm.cmd run lint and npm.cmd run build passed. JS 549.44 kB (163.35 kB gzip) exceeds the 500 kB warning threshold. Consider route splitting as pages grow.
- Browser checks at 20 widths from 320 to 1920px found no page-level horizontal overflow. Checked representative phone, landscape, tablet and desktop layouts, menus, anchors, footer and management entry. Physical-device and full accessibility checks remain outstanding.

### Follow-up before release

1. Local settings request returned HTTP 502 with no listener observed on port 8080. Recheck booking, cancellation, rescheduling, availability and staff login/logout with a configured local backend and dummy data. No backend tests or live workflow clearance in this session.
2. Replace the 360px square hero with an approved high-resolution photo. Verify rights for all supplied icons, especially the watermarked Mother Care image. Verify claims, logo, PMCC/PMCCH title, branch contacts, social and legal links before publication.
3. Session 2 activated Hindi. Review translations with the hospital and verify Devanagari rendering on physical devices.

## Session 2 handover - 31 December 2026

Approved local implementation `06d655e0bb02cfcd0df78e5a670a7e3236aec45a`. The developer authorized two local commits for Session 2 only. No push or deployment. The usual developer-only Git rule applies again in Session 3.

- The shared provider in `frontend/src/i18n/` defaults to English and remembers only `pmcch.language` for language selection. Use `useLanguage()` with paired `en.js` and `hi.js` entries for every new page, including accessible labels. Keep identifiers, patient input and API values intact. Desktop and mobile selectors update branding, title and document language. The PMCC title suffix still needs confirmation.
- The approved A + C design at `/about` combines the introduction and exterior image with side-by-side icon and heading rows for Vision and Mission. Native disclosures cover Introduction Video first, Our Story, Historical & Inauguration Photos, Registrations, Accreditations and Awards & Recognition. The video has no supplied captions. The local gallery has five numbered placeholders, horizontal scrolling, previous/next controls and an enlarged view.
- Approval covers layout only. Replace all draft copy and media with verified, permitted material before publication. No historical photos currently supplied. Hide unavailable sections for release. Verify permissions, accessibility of the actual media and touch scrolling on physical devices.
- Closure run in `frontend/`: `npm.cmd test` passed 323/323 across 19 files, `npm.cmd run lint` and `npm.cmd run build` passed. JavaScript 622.10 kB (178.43 kB gzip) exceeded the 500 kB warning threshold. Consider splitting routes as the site grows.
- Local browser checks covered switching, retained dummy input, responsive layouts, keyboard disclosures, gallery arrows, enlargement and Escape. Automated tests cover booking draft and staff filter preservation. No live backend workflow clearance or production changes.

## Session 3 - Specialities approved locally, 31 December 2026

Frontend commit `496da2d57cba20e0ed8462d00d472254efad0c98`. The developer authorized two local Session 3 commits only.

Design A is approved in English and Hindi. Home cards, header, mobile navigation and footer link to the lazy-loaded speciality views. Preserve the previous home anchors.

- `/specialities` defaults to Mother Care. `/specialities/mother-care` includes obstetrics and gynaecology. The dedicated `/specialities/mother-care/infertility` view includes consultation, IVF, IUI, ICSI and embryo, egg and semen preservation supplied by the developer.
- `/specialities/child-care` covers newborn through adolescent care. `/specialities/orthopaedics` covers joint replacement and robotic treatment. Confirm all services, locations and in-house versus referral arrangements before publication. No equipment claims are approved.
- Pink, blue and teal lotus artwork sits beside the heading on small screens. Planning Your Visit retains its step when changing language. Meet Your Specialists uses nine marked local slots in `frontend/src/config/specialists.js`. No staff identifiers, real portraits or active booking/profile actions.
- 333/333 tests passed across 20 files. Lint and build passed. Vite warned about the 637.06 kB main bundle (183.31 kB gzip). Local browser checks covered navigation, language switching, keyboard scrolling and desktop and 320 px layouts. Physical devices and live backend workflows remain unverified.

## Session 4 - Doctors approved locally, 31 December 2026

Frontend commit `a9b634f8096c30c351e9fdae1e05e6ca7296baf3`. Two local commits authorized for Session 4 only.

- Layout A at `/doctors` uses nine local specialist placeholders, English/Hindi search, speciality filters and responsive cards. The directory and speciality cards show qualifications and centre. Confirm centre assignments before publication. Experience appears inside the directory profile with expertise, languages, awards and OPD details. Booking remains disabled for placeholders.
- 335/335 tests passed across 21 files. Lint and build passed with the existing Vite warning (638.61 kB main bundle). Browser checks covered filters, profile opening and dismissal. The SVG cross is centred in its 44 px button with zero measured offset on both axes. Physical devices and live backend workflows remain unverified.

## Session 5 - Facilities approved locally, 31 December 2026

Frontend commit `70a8f88c7530d56310802490707f75d881f2a340`. Two local commits authorized for Session 5 only.

- Desktop and mobile navigation open `/facilities`. Layout A uses permanent colour-coded icons, searchable bilingual names and tags, and centred plus/minus controls only where additional information is available. Keep the common listing independent of branch decisions.
- The 21 supplied facilities plus robotic-assisted surgery and fertility preservation are grouped in `frontend/src/config/facilities.js`. Reuse existing booking, Orthopaedics and infertility routes. The developer confirmed Level III NICU, 24/7 pharmacy and VELYS-assisted orthopaedic surgery. Ambulance enquiries temporarily use the shared reception phone, labelled accordingly. Do not infer dedicated dispatch, specific robotic procedures, on-site IVF labs or storage rooms.
- 338/338 frontend tests passed across 22 files. Lint, build and Git whitespace checks passed. Vite warned about the 651.79 kB main bundle (187.10 kB gzip). Local browser checks covered the responsive gallery, filters, disclosure controls and updated service labels. Live backend workflows and physical devices remain unverified.

## Session 6 - Gallery approved locally, 31 December 2026

Frontend commit `21e8f0d95e1bfe490fc2bbe498972db7de3a029c`. Two local commits authorized for Session 6 only.

- Desktop and mobile navigation open `/gallery`. Design A uses a mosaic with six categories and a segmented All media / Photos / Videos switch. Album links such as `/gallery?album=exterior` open a photo grid. Returning preserves filters during navigation. The enlarged viewer supports previous, next, arrow keys and Escape.
- `frontend/src/config/gallery.js` defines ten albums and two video placeholders. The exterior has six sample views and the other albums have three each. All 35 SVGs in `frontend/public/gallery/samples` are local illustrations. Video playback is not implemented. Replace samples with approved media, verify consent, captions and accessibility, and omit empty categories before publication.
- 341/341 tests passed across 23 files. Lint, build and whitespace checks passed. Vite warned about the 656.05 kB main bundle (188.22 kB gzip). Local browser checks covered desktop and narrow layouts, language switching, albums, media selection and keyboard navigation. Physical devices and live backend workflows remain unverified.

## Session 7 - Updates approved locally, 31 December 2026

Frontend commit `f8961c730ea3dbaaeb2582de6422fc7cc1e460a2`. Two local commits authorized for Session 7 only.

- Desktop and mobile menus show Updates / अपडेट at `/news`. Design A features the latest matching story, category filters and an article dialog. The six entries in `frontend/src/config/news.js`, dates and illustrations are samples only. Require approved bilingual copy, dates and media before publication.
- The recruitment banner below the featured story and the footer link to `/careers`, a bilingual coming-soon page. Full Careers work remains pending. Footer Quick Links contains Mother Care, Child Care and Careers only. Orthopaedics remains under Specialities and Updates remains in the main navigation.
- 343/343 tests passed across 24 files after the footer change. Lint, build and Git whitespace checks passed. Vite warned about the 662.23 kB main bundle (189.59 kB gzip). Browser checks covered the viewer, Hindi filters and Careers navigation. Physical devices and live backend workflows remain unverified.

## Session 8 - Contact Us approved locally, 31 December 2026

Implementation `5c41830a23d8b2e6bcff1c72c24b3bcc9320d1e3`. Two local commits authorized for Session 8 only.

- Design A at `/contact` includes English/Hindi branch details, enquiry with required phone and feedback with optional identity. Confirm missing branch details, hours, landmarks, map pins and social channels before publication.
- `POST /api/contact` validates submissions, checks a hidden field and limits both forms together to five attempts per IP and 60 overall per 15 minutes per process, with three concurrent sends. Check proxy client addresses before rollout. No database or appointment changes.
- Start from `backend` for the ignored `.env.contact.properties` file. Configure `contact.mail.` keys enabled, host, port, from, username, password and to privately. Defaults to disabled. Restart after changes. The developer confirmed both dummy messages in a personal inbox via the controller and Gmail. The subsequent hospital recipient has not been tested. Use loopback SMTP for regression tests. Keep dummy-only restrictions despite removal of the preview banner.
- Closure checks passed for lint, build (668.91 kB main bundle warning), 347 frontend tests in 25 files, three isolated ContactControllerTest tests and Git whitespace. No database integration suite or deployment.

## Session 9 - Careers approved locally, 31 December 2026

Implementation `d51c54a73bd18f2ec9953154f0b2dbb00535e291`. Two local commits authorized for Session 9 only.

- Bilingual design A at `/careers`. Local samples only. Public builds show an empty state with future applications until vacancies are confirmed. Collect role, eligibility, location, shifts and deadlines before listing jobs.
- Apply selects the role in a shared form. Future applicants enter a title. Name and phone required, skills and PDF CV optional. Review precedes explicit sending. No separate application instructions section.
- `POST /api/careers/applications` shares contact SMTP settings, recipient, rate limits and concurrency controls. Title appears in subject and body. PDF limit 1 MiB, basic type and boundary checks, fixed CV.pdf filename and base64 transfer. No malware scan. Review mailbox access, retention and attachment safety before launch.
- Local sending can reach the hospital even from sample roles. Use dummy data and mock or loopback mail for tests. No live job applications sent. No appointment or database changes.
- Session checks passed for 353 frontend tests in 26 files, lint, build (673.91 kB bundle warning) and four isolated ContactControllerTest tests including Hindi subject and byte-for-byte attachment checks.

## Session 10 - Branches approved locally, 31 December 2026

Implementation `3b0bf97887561494023e29d678ff8fb51842f1c7`. Two local commits authorized for Session 10 only.

- Branch guide A at `/branches/lanka` and `/branches/ramnagar` links from desktop, mobile and footer. Contact Us reads the selected branch from the query string. Shared reception and email appear on separate lines. Facilities remain hospital-wide.
- Lanka has an address and online booking. Ramnagar directs patients to reception. Both Google Maps links run searches. Replace with verified pins and add approved photos to `frontend/src/config/hospital.js`. Four sample illustrations per branch appear in development only. Obtain Ramnagar address, landmarks, entrances, transport, hours and consultant schedules. Branch filters remain deferred.
- 357/357 frontend tests in 27 files, lint, build and Git whitespace checks passed. Vite warned about the 677.51 kB main bundle (193.24 kB gzip). Browser checks covered switching branches and Hindi reception text. No backend changes or deployment.

## Session 11 - Website audit and Psychiatry approved locally, 2 January 2027

Implementation `3e812dec308ea4d79febe6354b42dfc22d197d03`. The developer authorized two local Session 11 commits only. The normal developer-only Git rule resumes after documentation.

- Retained the approved appointment, management, staff login and dashboard designs. Scheduling, eligibility and staff APIs are unchanged. Improved route loading, translated titles, keyboard navigation, forms and mobile layout. Production pages hide development samples.
- Updated hospital details, OPD hours, About, social links and doctor profiles in English and Hindi. The approved homepage tagline is “Caring for Every Heartbeat, at Every Stage of Life.” The headline shares Child Care blue in both languages.
- Added violet Psychiatry at `/specialities/psychiatry`, including the homepage artwork, side-view speciality icon, menus, doctor filter and profile, About, Lanka and Updates. Dr. Vivek Rai offers child psychiatry at Lanka by phone enquiry. No adult service or online eligibility inferred.
- Both branch guides use supplied pins inside Getting here. Contact Us switches embedded maps and directions. Both Pandeys consult at both centres. Only Lanka accepts online requests for those two doctors. Ramnagar hours require a call. Lanka facilities are separate from OPD.
- See [contact mail](../docs/contact-mail.md) for the new live opt-in and isolated test recipient. Keep CP9 private and dummy-only. No deployment or hospital mail during this audit.

### Verification and remaining work

- Phase 3 passed 363 frontend tests across 27 files. Both dictionaries matched across 757 keys and interpolation variables. Browser checks covered English and Hindi home and Psychiatry at 320, 390, 768, 901 and 1280 px, plus branch map switching. After the final colour adjustment, lint, build, both homepage tests and browser colour checks passed.
- Five isolated backend contact tests passed. Disposable database credentials were unavailable for the full backend suite. Live booking, staff workflows and hospital delivery remain unverified.
- Before public release confirm remaining media permissions, registrations, accreditation, awards, missing doctor details, Ramnagar hours and mailbox handling. Keep CP9 open pending vendor confirmation and explicit release approval. Await the next approved scope.

## Session 12 - Service details and homepage artwork approved locally, 2 January 2027

Implementation `81fa7bddf6e79f7070ed9a7b27ce246a8e4950b5`. The two-commit authorization ends with the documentation commit. Future Git changes remain developer-only unless explicitly authorized.

- Mother Care includes endometriosis and laparoscopic gynaecological surgery. Child Psychiatry lists ten confirmed consultation topics in English and Hindi. Dr. Vivek Rai's appointment number comes from `frontend/src/config/specialists.js` and is used on Psychiatry, his profile, Lanka reception and the Updates article. His appointments are by direct phone. Online eligibility and backend scheduling are unchanged.
- The Doctors directory now shows a filtered count in both languages. Keep sample labels for unconfirmed media, demo jobs and example updates.
- The homepage uses the supplied Mother Care JPEG. The earlier PNG and alternate SVG are archived in `frontend/src/assets` outside public assets. The other three icons are unchanged. Confirm publication rights before launch.
- Verification passed for lint, production build, all 365 tests across 27 frontend files, 773 matching bilingual keys and interpolation variables, and implementation whitespace checks. Only the JPEG was present among the built Mother Care icons. No backend tests or deployment in Session 12.
- Follow the outstanding Session 11 release checks. Collect final vision and mission, approved branch and doctor photos, remaining profile details and schedules, credentials and approved media. Gallery and About video playback still need implementation. CP9 remains open.

## Session 13 — Short appointment references, 2 January 2027

- Implementation `a1444c8`. Booking confirmation shows and copies the formatted code. Manage Appointment accepts either format, sends the canonical code in POST bodies and preserves entered data across language changes. Staff rows show the same formatted code beneath the separate Patient ID. Shared formatting lives in `frontend/src/utils/appointmentReference.js`.
- Lint, production build and 387 tests in 29 frontend files passed. Clipboard behaviour was covered by automated tests. A browser run against the isolated backend verified English booking, Hindi confirmation at 375 px, lowercase unhyphenated lookup, rescheduling, cancellation and the final English status. An isolated dummy dashboard verified bilingual rendering. Authenticated reception checks used HTTP.
- Coordinate frontend and backend versions with V16. The UUID-based frontend is incompatible. Earlier content, media and launch checks remain open. See [CP9](checkpoints/CHECKPOINT-9.md).
