export const hospital = {
  name: 'Pragya Mother & Child Care Hospital',
  abbreviation: 'PMCC',
  subtitle: 'Specialised Healthcare for Mothers and Children',
  tagline: 'Caring for Mothers. Nurturing Children.',
  contact: {
    phone: '8808572123',
    telephone: '0542-2367368',
    email: 'pragyahospitalnew@gmail.com',
    address: 'Rashmi Nagar Colony, Lanka, Varanasi, Uttar Pradesh',
    workingHours: null,
  },
};

export const branches = [
  {
    id: "lanka", name: "Lanka", address: hospital.contact.address, onlineBooking: true,
    mapUrl: null, photos: [], samples: ["exterior", "reception", "room", "exterior-2"],
  },
  {
    id: "ramnagar", name: "Ramnagar", address: null, onlineBooking: false,
    mapUrl: null, photos: [], samples: ["exterior-4", "reception-2", "room-2", "exterior-5"],
  },
];
