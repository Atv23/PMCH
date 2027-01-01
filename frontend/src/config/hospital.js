export const hospital = {
  name: 'Pragya Mother & Child Care Hospital',
  abbreviation: 'PMCCH',
  subtitle: 'Specialised Healthcare for Mothers and Children',
  tagline: 'identity.tagline',
  contact: {
    phone: '8808572123',
    telephone: '0542-2367368',
    email: 'pragyahospitalnew@gmail.com',
    address: 'Rashmi Nagar Colony, Lanka, Varanasi, Uttar Pradesh 221005',
    workingHours: 'hospital.hours',
  },
};

export const branches = [
  {
    id: "lanka", name: "Lanka", address: hospital.contact.address, telephone: hospital.contact.telephone, onlineBooking: true,
    mapCid: "3604211522515974665",
    mapUrl: "https://maps.app.goo.gl/duiT1BAKaCGJLBgf6?g_st=ac",
    photos: [], samples: ["exterior", "reception", "room", "exterior-2"],
  },
  {
    id: "ramnagar", name: "Ramnagar", address: 'Sahitya Naka Mor, Ramnagar, Varanasi, Uttar Pradesh', telephone: '0542-2669222', onlineBooking: false,
    mapCid: "13072568253597297495",
    mapUrl: "https://maps.app.goo.gl/kriJ3JwnHsY5ggtm8?g_st=ac",
    photos: [], samples: ["exterior-4", "reception-2", "room-2", "exterior-5"],
  },
];

export function branchMap(branch) {
  const query = hospital.name + ", " + branch.address;
  return branch.mapUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(query);
}

export const social = {
  facebook: "https://www.facebook.com/pragyahospitalvns",
  instagram: "https://www.instagram.com/pragyahospitalvns/",
};
