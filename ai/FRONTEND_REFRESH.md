# Parallel frontend refresh — design and implementation handover

Session 1 completed locally on 30 December 2026. Next is Session 2, About Us. Work on localhost using main under [AGENTS.md](../AGENTS.md). CP9 remains open. No production deployment.

## FR1 — agreed direction
Official PMCCH (Pragya Mother & Child Care Hospital) common website for Lanka and Ramnagar branches. Three specialities: Mother Care, Child Care, Orthopaedics. No promotion of other hospitals. Confirm official names, Hindi branding, logo, tagline, contacts and branch/service details before publication. Existing PMCC abbreviation in frontend needs review against PMCCH. Preserve existing routes `/`, `/appointment`, `/appointment/manage`, `/staff` and all behavior; inspect actual source first. Adding branch/speciality selection to booking is outside scope unless separately approved.

### Navigation and common design
- Above 900px retain the white branding row with Reception and English/Hindi, then the teal navigation row with Staff Login at the far right. Use News as the short label.
- At 900px and below, the bordered hamburger and More share About Us, Doctors, Facilities, Gallery, News, Contact Us and Staff Login. Keep the 56px bar plus safe area with Branches, Book, raised Home, Specialities and More in that order. Both bars and the hamburger menu use #007c85.
- Reuse locally bundled Plus Jakarta Sans, navy headings, pink CTA, pastel speciality colours and compact inner-page layouts.

### FR1.3 — approved homepage concept
Official logo/name, desktop full navigation and compact mobile header; actual hospital building photo on both desktop and phone, welcoming short text/tagline, prominent Book Appointment CTA only. Attractive three speciality cards, pastel pink/blue/mint, desktop icons and short descriptions, mobile three compact side-by-side tiles. No dedicated doctors or branches section; no Manage Appointment button in landing content. Common footer and fixed mobile bottom bar. Final reference image was generated in ChatGPT; it contains illustrative building/logo, not verified assets. Reference received in Session 1. Include compact Why Choose Us highlights below the cards.

### FR1.4 — information architecture (agreed planning baseline; inner-page visual designs pending)
| Page | Content |
|---|---|
| About Us | Common hospital introduction, establishment/history, vision, mission, registrations, accreditations, awards, historical/inauguration photographs, introduction video. |
| Branches overview | Choose Lanka or Ramnagar; dedicated page for each with same structure. |
| Branch detail | Official name, exterior photo, address/landmarks/map, reception/email, hospital and OPD hours, departments/services, doctor profile links, facilities/bed capacity, emergency, pharmacy, parking, photos and optional virtual tour. |
| Specialities overview | Three speciality cards linking to dedicated pages. |
| Speciality detail | Overview, confirmed consultations/treatments/procedures, advanced treatments, equipment, specialists/profile links, branch availability, relevant facilities/photos, applicable consultation/enquiry options. |
| Doctors | Common directory with branch/speciality filters; one profile per doctor even if both branches. Directory: portrait, name, qualifications, speciality, experience, branches. Profile adds expertise, awards, languages and branch-wise OPD timings. |
| Facilities | Accommodation, NICU/PICU/ICU, OT, labour rooms, lab/ultrasound, equipment, emergency/ambulance, pharmacy, waiting/parking, consultation rooms; descriptions/photos/branch availability only if confirmed. |
| Gallery | Premises, interiors, facilities, team, history, events, awards, videos; branch/type filters and enlarged viewer. |
| News & Announcements | New services/technology, official updates and articles with photos; dedicated article pages if useful. |
| Contact Us | Both branches' address, landmarks, reception, email, hours, maps/directions; approved WhatsApp/social channels. |
| Careers | Vacancies and application instructions, footer access. |
| Appointment/staff | Existing booking, manage, login and dashboard; visual consistency only. |

Footer: branding, quick links, branches, patient services (Book/Manage), Careers/News, contacts/social, copyright and approved legal links. The proposed footer Staff Login conflicts with [Requirement.md](Requirement.md) Section 17. Keep the existing header-only placement pending an explicit decision. Use a single underlying source for branch details, doctor profiles/OPD times, contacts, speciality services and facilities; reference rather than duplicate. Do not add unnecessary dependencies or CMS without approval.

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
3. Hindi is marked coming soon. Plan translation of all English copy, navigation, errors, validation, patient and staff screens, metadata and accessible labels. Verify Devanagari typography and responsive layout in both languages.

## Session sequence

1. Shared layout and homepage (complete locally).
2. About Us.
3. Branches overview.
4. Lanka.
5. Ramnagar.
6. Specialities overview.
7. Mother Care.
8. Child Care.
9. Orthopaedics.
10. Doctors directory and profiles (split into separate page sessions as needed).
11. Facilities.
12. Gallery.
13. News and announcements.
14. Contact Us.
15. Careers.
16. Appointment and staff visual consistency.
17. English and Hindi switching and translation review.
18. Final integration, accessibility, responsive and regression checks.

## Next session - About Us only

Read the entry documents, check local status and inspect the shared layout. Obtain the approved ChatGPT desktop/mobile design and verified About Us material listed in FR1.4. Present a short phased plan before edits. Proposed route /about needs agreement. Replace the shared About Us placeholder in DesktopLinks, close the mobile menu on selection and preserve staff logout. Test navigation, active state, keyboard use and mobile clearance. Run the frontend suite, lint and build. Wait for approval between phases. Keep reports concise. The Session 1 commit and push exception does not extend to future sessions.
