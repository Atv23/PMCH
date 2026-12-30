# Parallel frontend refresh — design and implementation handover

Status: planning only; no implementation or tests verified in this workstream. CP9 production readiness remains open. Baseline remote documentation commit previously reviewed: `b43cf4298ceb8be140958a5cf710a82221992da0`; this is historical evidence. Work directly on local `main`. Codex may run read-only local Git commands to inspect the branch, status, history and diffs. Do not change Git state or track remotes. Only the developer commits and pushes. No production deployment or functional changes.

## FR1 — agreed direction
Official PMCCH (Pragya Mother & Child Care Hospital) common website for Lanka and Ramnagar branches. Three specialities: Mother Care, Child Care, Orthopaedics. No promotion of other hospitals. Confirm official names, Hindi branding, logo, tagline, contacts and branch/service details before publication. Existing PMCC abbreviation in frontend needs review against PMCCH. Preserve existing routes `/`, `/appointment`, `/appointment/manage`, `/staff` and all behavior; inspect actual source first. Adding branch/speciality selection to booking is outside scope unless separately approved.

### Navigation and common design
Home, About Us, Branches, Specialities, Doctors, Facilities, Gallery, News & Announcements, Contact Us. Branches dropdown: Lanka/Ramnagar; Specialities dropdown: Mother Care/Child Care/Orthopaedics. Book Appointment prominent CTA; Staff Login utility retaining existing access flow. Careers and Manage Appointment accessible from footer; privacy/terms subject to approval. Mobile compact header with hamburger and mandatory fixed bottom navigation, maximum five items, active state, safe-area/content spacing. Exact items undecided (Home/Book/Branches/Care/More illustrative only). Warm family healthcare aesthetic, white header, navy text, pink CTA, pink/blue/mint speciality accents; exact palette and typography pending. Authentic hospital imagery, responsive mobile-first layout, compact inner pages rather than oversized heroes.

### FR1.3 — approved homepage concept
Official logo/name, desktop full navigation and compact mobile header; actual hospital building photo on both desktop and phone, welcoming short text/tagline, prominent Book Appointment CTA only. Attractive three speciality cards, pastel pink/blue/mint, desktop icons and short descriptions, mobile three compact side-by-side tiles. No dedicated doctors or branches section; no Manage Appointment button in landing content. Common footer and fixed mobile bottom bar. Final reference image was generated in ChatGPT; it contains illustrative building/logo, not verified assets. Obtain the approved reference from the developer before visual implementation; do not recreate factual imagery from mockup.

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

## Session plan (proposed sequence)
1. Shared design system, header, footer and mobile navigation.
2. Home.
3. About Us.
4. Branches overview and branch detail template/pages.
5. Specialities overview.
6. Mother Care.
7. Child Care.
8. Orthopaedics.
9. Doctors directory and profiles.
10. Facilities.
11. Gallery.
12. News & Announcements.
13. Contact Us.
14. Careers.
15. Appointment/staff visual consistency.
16. Integration, responsive/accessibility and regression verification.

Each session covers one page or a coherent set of shared components. The ChatGPT Project supplies approved content, layout and desktop/mobile designs. Codex plans the implementation in numbered phases with affected files, checks and acceptance criteria. Implement and test only the approved phase on localhost. Report results for local review and wait for approval before advancing to another phase or session.

Existing 302 frontend tests are historical evidence only; run relevant tests and full regression before final acceptance. Record actual progress separately from CP9. Deployment is outside this workstream.

## Next action
Before editing application code, obtain the approved homepage reference and confirm the first session scope with the developer. Exact mobile bottom items, typography, colors, final legal links and factual hospital content remain pending.
