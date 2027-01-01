// Public directory only. Online booking IDs and available times come from the API.
export const doctors = [
  { id: "madhukar", ramnagar: true, page: "child-care", qualification: true, registration: "UPMC-47311", online: true },
  { id: "pragya", ramnagar: true, page: "mother-care", qualification: true, registration: "UPMC-59054", online: true, focus: true, fertility: true },
  { id: "amit", page: "orthopaedics", qualification: true },
  { id: "samay", page: "orthopaedics", qualification: true },
  { id: "tiwari", page: "surgery", field: "directory.surgery" },
  { id: "aishwarya", page: "child-care", field: "specialities.neonatal" },
  { id: "rai", appointmentPhone: "94525 64683", page: "psychiatry", qualification: true, registration: "UPMC-92000", focus: true, experience: true },
  { id: "sujata", page: "team", field: "directory.team" },
].map(doctor => ({
  ...doctor,
  centre: doctor.ramnagar ? "directory.both" : "Lanka, Varanasi",
  name: "doctor." + doctor.id,
  field: doctor.field || "doctor." + doctor.id + ".field",
}));

export function matchesSpeciality(doctor, page) {
  return !page || doctor.page === page || (page === "infertility" && doctor.fertility);
}
