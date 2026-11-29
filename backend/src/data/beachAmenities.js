// Beach amenities, checked by hand against official county, city and state
// park pages (plus the county tourism office where the park page was silent).
//
// Rules for this file:
//   - Only write what a listed source actually says.
//   - If no source says it, the status is "unknown". Never guess.
//   - Every beach lists the pages its facts came from, so they can be
//     re-checked. Amenities change (construction, storms, new fees), so
//     re-verify before launch and update CHECKED_ON.
//
// Status values:
//   parking:  "free" | "paid" | "unknown"
//   others:   "yes" | "limited" | "no" | "unknown"
//   food:     "yes" (on site) | "nearby" | "no" | "unknown"

const CHECKED_ON = "2026-11-29";

const SRC = {
  sarasotaLifeguards: {
    label: "Sarasota County lifeguard operations",
    url: "https://www.scgov.net/government/emergency-services/lifeguard-operations",
  },
  sarasotaAccess: {
    label: "Visit Sarasota: wheelchair accessibility at beaches",
    url: "https://www.visitsarasota.com/article/access-all-wheelchair-accessibility-beach-parks-and-attractions-sarasota-county",
  },
  sarasotaBeaches: {
    label: "Visit Sarasota: county beaches information",
    url: "https://www.visitsarasota.com/article/sarasota-county-beaches-information",
  },
  manateeAccess: {
    label: "Manatee County recreation accessibility",
    url: "https://www.mymanatee.org/services-and-amenities/service-listing/service-details/recreation-accessibility",
  },
};

const SARASOTA_DOGS = {
  status: "no",
  note: "Sarasota County's only dog-friendly beach is Brohard Paw Park in Venice.",
};

const SARASOTA_WHEELCHAIRS = "Free beach wheelchairs at the lifeguard towers, daily 10 am to 4 pm.";

const amenities = {
  "siesta-key": {
    parking: { status: "free", note: "About 950 free spaces. Fills fast in season." },
    restrooms: { status: "yes", note: null },
    showers: { status: "unknown", note: null },
    lifeguards: { status: "yes", note: "One of Sarasota County's six lifeguarded beaches." },
    dogs: SARASOTA_DOGS,
    accessibility: {
      status: "yes",
      note: "Mobi-Mat over 450 ft long. Beach wheelchairs at the concession, 9 am to 4 pm.",
    },
    food: {
      status: "yes",
      note: "Sun Deck and Sand Pavilion on site, plus a beach shop and rentals.",
    },
    sources: [
      {
        label: "Sarasota County Parks: Siesta Beach",
        url: "https://www.sarasotacountyparks.com/parks-and-facilities/discover-a-park/destination-parks/siesta-beach",
      },
      SRC.sarasotaLifeguards,
      SRC.sarasotaAccess,
      SRC.sarasotaBeaches,
    ],
  },

  "lido-key": {
    parking: {
      status: "unknown",
      note: "Lot is run by the City of Sarasota. No fee information found.",
    },
    restrooms: { status: "yes", note: null },
    showers: { status: "unknown", note: null },
    lifeguards: { status: "yes", note: "One of Sarasota County's lifeguarded beaches." },
    dogs: SARASOTA_DOGS,
    accessibility: { status: "yes", note: SARASOTA_WHEELCHAIRS },
    food: { status: "yes", note: "Concession / restaurant on site." },
    sources: [
      {
        label: "Sarasota County Parks: Lido Beach",
        url: "https://www.sarasotacountyparks.com/Home/Components/FacilityDirectory/FacilityDirectory/569/6738",
      },
      SRC.sarasotaLifeguards,
      SRC.sarasotaAccess,
      SRC.sarasotaBeaches,
    ],
  },

  "longboat-key": {
    parking: {
      status: "unknown",
      note: "Limited spaces at beach access points along Gulf of Mexico Dr.",
    },
    restrooms: {
      status: "limited",
      note: "Most access points have none. A few have portable toilets.",
    },
    showers: { status: "unknown", note: null },
    lifeguards: { status: "unknown", note: null },
    dogs: {
      status: "no",
      note: "Town code bans pets (except service animals) on beaches and beach accesses. Fines from $100.",
    },
    accessibility: { status: "limited", note: "Some accessible parking spots at access points." },
    food: { status: "no", note: "No concessions at the beach accesses." },
    sources: [
      {
        label: "Longboat Observer: no dogs on Longboat beaches",
        url: "https://yourobserver.com/news/2024/mar/23/longboat-beach-no-dogs/",
      },
      {
        label: "MustDo: Longboat Key beaches",
        url: "https://www.mustdo.com/fl/sarasota-gulf-islands-venice-bradenton/beaches/longboat-key-beaches/",
      },
    ],
  },

  "anna-maria-island": {
    parking: { status: "unknown", note: "Lot at Manatee Public Beach. No fee information found." },
    restrooms: { status: "yes", note: null },
    showers: { status: "yes", note: "Shower stations." },
    lifeguards: {
      status: "yes",
      note: "Every day of the year at Manatee Public Beach: 9 am to 5 pm, 9 am to 7 pm in summer.",
    },
    dogs: { status: "no", note: "Pets are prohibited." },
    accessibility: {
      status: "yes",
      note: "Free beach wheelchairs (call 941-587-4902, first come, first served) and a beach mat.",
    },
    food: { status: "yes", note: "Anna Maria Island Beach Cafe on site." },
    sources: [
      {
        label: "Manatee County: Manatee Public Beach",
        url: "https://www.mymanatee.org/connect/locations/location-details/manatee-public-beach",
      },
      {
        label: "Bradenton Gulf Islands: Manatee Beach",
        url: "https://www.bradentongulfislands.com/listing/manatee-beach/",
      },
      SRC.manateeAccess,
    ],
  },

  "bradenton-beach": {
    parking: {
      status: "unknown",
      note: "Parking available at Cortez Beach. No fee information found.",
    },
    restrooms: { status: "unknown", note: null },
    showers: { status: "unknown", note: null },
    lifeguards: { status: "unknown", note: null },
    dogs: { status: "unknown", note: "Not confirmed for this stretch. Check posted signs." },
    accessibility: { status: "unknown", note: null },
    food: { status: "nearby", note: "Restaurants along Bridge Street." },
    sources: [
      {
        label: "Bradenton Gulf Islands: Cortez Beach",
        url: "https://www.bradentongulfislands.com/listing/cortez-beach/",
      },
    ],
  },

  "coquina-beach": {
    parking: { status: "unknown", note: "Large county lot. No fee information found." },
    restrooms: { status: "yes", note: null },
    showers: { status: "yes", note: "Shower stations and changing cabanas." },
    lifeguards: { status: "unknown", note: "Not confirmed for Coquina. Check for staffed towers." },
    dogs: { status: "no", note: "Pets are prohibited." },
    accessibility: {
      status: "yes",
      note: "Free beach wheelchairs and a walker at the concession stand. Beach mat.",
    },
    food: { status: "yes", note: "Concession stand. Grills allowed only in the provided grills." },
    sources: [
      {
        label: "Manatee County: Coquina Beach",
        url: "https://www.mymanatee.org/connect/locations/location-details/coquina-beach",
      },
      SRC.manateeAccess,
    ],
  },

  "venice-beach": {
    parking: {
      status: "free",
      note: "Free lot, with overflow parking at Graser Park across the street.",
    },
    restrooms: { status: "yes", note: null },
    showers: { status: "unknown", note: null },
    lifeguards: { status: "yes", note: "Year round, daily 10 am to 4:45 pm." },
    dogs: {
      status: "no",
      note: "No dogs allowed. Brohard Paw Park nearby is the area's dog beach.",
    },
    accessibility: {
      status: "yes",
      note: "Beach access mat (76 ft) with a platform. " + SARASOTA_WHEELCHAIRS,
    },
    food: { status: "yes", note: "Food concession / cafe on site." },
    sources: [
      { label: "City of Venice: Venice Beach", url: "https://venicegov.com/visiting/venice-beach" },
      {
        label: "Visit Sarasota: Venice Beach",
        url: "https://www.visitsarasota.com/beaches-parks/venice-beach",
      },
      SRC.sarasotaAccess,
    ],
  },

  "nokomis-beach": {
    parking: { status: "unknown", note: null },
    restrooms: { status: "yes", note: null },
    showers: { status: "unknown", note: null },
    lifeguards: { status: "yes", note: "One of Sarasota County's lifeguarded beaches." },
    dogs: SARASOTA_DOGS,
    accessibility: {
      status: "yes",
      note: SARASOTA_WHEELCHAIRS + " Accessible restrooms and boardwalks.",
    },
    food: { status: "yes", note: "Concession on site." },
    sources: [
      {
        label: "Sarasota County Parks: Nokomis Beach",
        url: "https://www.sarasotacountyparks.com/Home/Components/FacilityDirectory/FacilityDirectory/553/6738",
      },
      SRC.sarasotaLifeguards,
      SRC.sarasotaAccess,
      SRC.sarasotaBeaches,
    ],
  },

  "manasota-key": {
    parking: { status: "unknown", note: "Lot at Manasota Beach. No fee information found." },
    restrooms: { status: "yes", note: null },
    showers: { status: "unknown", note: null },
    lifeguards: { status: "yes", note: "At Manasota Beach." },
    dogs: SARASOTA_DOGS,
    accessibility: {
      status: "yes",
      note: SARASOTA_WHEELCHAIRS + " Accessible restrooms and boardwalks.",
    },
    food: { status: "unknown", note: null },
    sources: [
      {
        label: "Visit Sarasota: Manasota Beach",
        url: "https://www.visitsarasota.com/beaches-parks/manasota-beach",
      },
      SRC.sarasotaLifeguards,
      SRC.sarasotaAccess,
      SRC.sarasotaBeaches,
    ],
  },

  "englewood-beach": {
    parking: {
      status: "paid",
      note: "75 cents an hour, limited spaces. Free park-and-ride from Tringali Park, Mon to Sat, 10 am to 4 pm.",
    },
    restrooms: { status: "yes", note: null },
    showers: { status: "yes", note: null },
    lifeguards: { status: "unknown", note: null },
    dogs: {
      status: "no",
      note: "Dogs are not permitted on Charlotte County beaches or fishing piers.",
    },
    accessibility: {
      status: "yes",
      note: "Help-yourself beach wheelchairs daily from 7:30 am, back by 3:30 pm.",
    },
    food: { status: "unknown", note: "Grills and picnic tables. No concession listed." },
    sources: [
      {
        label: "Charlotte County: Englewood Beach at Chadwick Park",
        url: "https://www.charlottecountyfl.gov/departments/community-services/parks/all-parks/englewood-beach-at-chadwick-park.stml",
      },
      {
        label: "Charlotte County: Beaches",
        url: "https://www.charlottecountyfl.gov/departments/community-services/parks/beaches.stml",
      },
    ],
  },

  "boca-grande": {
    parking: {
      status: "paid",
      note: "Gasparilla Island State Park: $3 per vehicle, five parking areas at the south tip.",
    },
    restrooms: { status: "yes", note: null },
    showers: { status: "yes", note: "Shower station." },
    lifeguards: { status: "unknown", note: null },
    dogs: {
      status: "unknown",
      note: "Park rules not confirmed. Check with the park before bringing a pet.",
    },
    accessibility: {
      status: "unknown",
      note: "The park lists accessible amenities without details.",
    },
    food: { status: "unknown", note: null },
    sources: [
      {
        label: "Florida State Parks: Gasparilla Island",
        url: "https://www.floridastateparks.org/parks-and-trails/gasparilla-island-state-park",
      },
    ],
  },

  "fort-myers-beach": {
    parking: {
      status: "paid",
      note: "Lynn Hall Memorial Park: $2 an hour. Lot closed for construction since Sept 6, 2026.",
    },
    restrooms: { status: "yes", note: null },
    showers: { status: "unknown", note: null },
    lifeguards: { status: "unknown", note: null },
    dogs: { status: "no", note: "No pets allowed at Lynn Hall Memorial Park." },
    accessibility: { status: "yes", note: "Accessible beach access." },
    food: { status: "nearby", note: "Next to shops and restaurants." },
    sources: [
      {
        label: "Lee County: Lynn Hall Memorial Park",
        url: "https://www.leegov.com/parks/beaches/lynnhall",
      },
      { label: "Lee County: beach parking", url: "https://www.leegov.com/parking" },
    ],
  },

  "naples-pier": {
    parking: {
      status: "paid",
      note: "Beach permit or pay-by-space, year round. City lists $5 an hour. Free with a disabled placard.",
    },
    restrooms: { status: "yes", note: null },
    showers: { status: "yes", note: null },
    lifeguards: { status: "unknown", note: null },
    dogs: { status: "no", note: "City ordinance prohibits pets on the beach." },
    accessibility: { status: "yes", note: "ADA beach access mat." },
    food: { status: "no", note: "The city lists the pier concession as closed." },
    sources: [
      {
        label: "City of Naples: Naples Pier",
        url: "https://naplesgov.com/parksrec/page/naples-pier",
      },
      {
        label: "City of Naples: beach parking",
        url: "https://www.naplesgov.com/finance/page/beach-parking-information",
      },
      {
        label: "City of Naples: beach patrol",
        url: "https://naplesgov.com/police/page/beach-patrol",
      },
    ],
  },

  "vanderbilt-beach": {
    parking: {
      status: "paid",
      note: "$10 without a Collier County resident permit. Best before 10 am, January to March.",
    },
    restrooms: { status: "yes", note: null },
    showers: { status: "limited", note: "Foot showers." },
    lifeguards: { status: "unknown", note: null },
    dogs: { status: "no", note: "No dogs permitted." },
    accessibility: { status: "yes", note: "Beach wheelchair available." },
    food: {
      status: "yes",
      note: "Concession with snacks and drinks, plus chair and cabana rentals.",
    },
    sources: [
      {
        label: "Collier County Parks: Vanderbilt Beach Park",
        url: "https://www.collierparks.com/Parks-and-Beaches/Beaches/Vanderbilt-Beach-Park",
      },
      {
        label: "Paradise Coast: beach parking and amenities",
        url: "https://www.paradisecoast.com/article/guide-parking-amenities-experiences-paradise-coast-beaches",
      },
    ],
  },

  "clearwater-beach": {
    parking: { status: "unknown", note: "See the city's beach parking page." },
    restrooms: { status: "yes", note: "At Pier 60, open during park hours." },
    showers: { status: "unknown", note: null },
    lifeguards: {
      status: "yes",
      note: "Daily 10 am to 5 pm. Towers are staffed based on season and weather.",
    },
    dogs: {
      status: "limited",
      note: "Not on the public beach south of Somerset St. Leashed dogs allowed north of it (not a dog beach).",
    },
    accessibility: {
      status: "yes",
      note: "Free beach wheelchairs at Lifeguard Tower 0, daily 9:30 am to 4:30 pm.",
    },
    food: { status: "yes", note: "Snack shop at Pier 60." },
    sources: [
      {
        label: "City of Clearwater: Pier 60 Park",
        url: "https://www.myclearwaterparks.com/Parks-and-Trails/Pier-60-Park",
      },
      {
        label: "City of Clearwater: Pier 60",
        url: "https://www.myclearwater.com/government/city-departments/marine-aviation/pier-60",
      },
      {
        label: "City of Clearwater: pets on the beach",
        url: "https://www.myclearwater.com/Visit-Clearwater-Beach/Pets-on-Clearwater-Beach",
      },
      {
        label: "City of Clearwater: beach wheelchairs",
        url: "https://www.myclearwater.com/Visit-Clearwater-Beach/Beach-Accessibility/Check-Out-a-Beach-Wheelchair",
      },
      {
        label: "City of Clearwater: beach parking",
        url: "https://www.myclearwater.com/Visit-Clearwater-Beach/Beach-Parking",
      },
    ],
  },

  "st-pete-beach": {
    parking: { status: "paid", note: "Paid lots at beach accesses, plus street parking." },
    restrooms: { status: "yes", note: null },
    showers: { status: "yes", note: null },
    lifeguards: { status: "unknown", note: null },
    dogs: {
      status: "unknown",
      note: "Pinellas County bans dogs on its beaches except Fort De Soto's dog beach. City rules not confirmed.",
    },
    accessibility: { status: "limited", note: "Wheelchair-friendly walkways." },
    food: { status: "unknown", note: null },
    sources: [
      {
        label: "Visit St. Pete/Clearwater: St. Pete Beach",
        url: "https://www.visitstpeteclearwater.com/profile/st-pete-beach/139899",
      },
      { label: "Pinellas County: beaches and beach access", url: "https://pinellas.gov/beaches/" },
    ],
  },

  "fort-de-soto": {
    parking: {
      status: "paid",
      note: "From Dec 1, 2026: $3.50 an hour, capped at $12 a day. Cashless (app, text or pay station).",
    },
    restrooms: { status: "yes", note: null },
    showers: { status: "yes", note: null },
    lifeguards: { status: "limited", note: "Seasonal. Check posted signs for availability." },
    dogs: {
      status: "limited",
      note: "Only at the fenced dog beach (Paw Playground). Pets are not allowed on the other beaches.",
    },
    accessibility: {
      status: "limited",
      note: "2,200 ft barrier-free nature trail. Beach wheelchairs not confirmed.",
    },
    food: { status: "yes", note: "Concessions at North Beach and the Gulf pier. Cashless." },
    sources: [
      {
        label: "Pinellas County: Fort De Soto Park",
        url: "https://pinellas.gov/parks/fort-de-soto-park",
      },
      { label: "Pinellas County: beaches and parking fees", url: "https://pinellas.gov/beaches/" },
      {
        label: "Pinellas County: parks FAQ",
        url: "https://pinellas.gov/parks-and-preserves-frequently-asked-questions",
      },
      { label: "Pinellas County: park rules", url: "https://pinellas.gov/park-rules/" },
    ],
  },
};

const UNKNOWN = { status: "unknown", note: null };
const FIELDS = ["parking", "restrooms", "showers", "lifeguards", "dogs", "accessibility", "food"];

// Always returns every field, so the UI never has to guess what a gap means.
function amenitiesFor(beachId) {
  const entry = amenities[beachId] || {};
  const out = { checkedOn: CHECKED_ON, sources: entry.sources || [] };
  for (const f of FIELDS) out[f] = entry[f] || UNKNOWN;
  return out;
}

module.exports = { amenities, amenitiesFor, AMENITY_FIELDS: FIELDS, CHECKED_ON };
