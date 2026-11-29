// Static beach reference data.
//
// Condition fields are deliberately split:
//   - LIVE (added at request time by services/weatherService.js from Open-Meteo):
//     airTemperature, waterTemperature, windSpeed, uvIndex, weatherCondition
//   - LIVE (added at request time by services/alertsService.js from NWS):
//     ripCurrentRisk (from Rip Current / Beach Hazards Statements), alerts
//   - DEMO (hardcoded below, not connected to any feed):
//     redTideStatus
//
// `latitude`/`longitude` are the coordinates used for the Open-Meteo lookups.
//
// Each beach has an `imageUrl` pointing at a local photo at
// frontend/public/images/beaches/<id>.jpg (sourced via the Pexels API –
// free for commercial use, no attribution required).
// To change a beach's photo, drop a new landscape (~16:10) image at that path,
// or point imageUrl at a different URL.
const beaches = [
  // --- SARASOTA & MANATEE COUNTY ---
  {
    id: "siesta-key",
    latitude: 27.2668,
    longitude: -82.5545,
    imageUrl: "/images/beaches/siesta-key.jpg",
    name: "Siesta Key Beach",
    region: "Sarasota County",
    cityOrArea: "Sarasota",
    shortDescription:
      "World-famous powdery white quartz sand, consistently ranked one of the best beaches in the US.",
    familyFriendly: true,
    parkingNotes:
      "About 950 free spaces in the county lot off Beach Road. Fills fast in season, so arrive before 9 am on weekends.",
    accessNotes:
      "Accessible via two bridges from mainland Sarasota – Stickney Point Road (south) or Siesta Drive (north). No toll. Beach Road runs along the main beach area.",
    bestFor: ["Families", "Swimmers", "Sand volleyball", "Sunset watching"],
    cautionNotes:
      "[DEMO] Always check current rip current flags and official advisories before entering the water.",
    nearbyFoodIdeas: [
      "Siesta Key Village restaurants",
      "Snack shacks near main pavilion",
      "The Old Salty Dog (10 min)",
    ],
    nearbyActivityIdeas: [
      "Beach volleyball courts",
      "Kayak and paddleboard rentals",
      "Siesta Key Village shops",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Arrive early – parking fills fast",
      "UV typically high, use SPF 50+",
      "Check flag colors at the water's edge for safety status",
    ],
  },
  {
    id: "lido-key",
    latitude: 27.3095,
    longitude: -82.5755,
    imageUrl: "/images/beaches/lido-key.jpg",
    name: "Lido Key Beach",
    region: "Sarasota County",
    cityOrArea: "Sarasota",
    shortDescription:
      "Calm, accessible Gulf beach just across from downtown Sarasota with clear shallow water.",
    familyFriendly: true,
    parkingNotes:
      "Lot at the Lido Beach pavilion, run by the City of Sarasota. Additional street parking on Ben Franklin Drive.",
    accessNotes:
      "Cross the Ringling Causeway from downtown Sarasota (no toll) to St. Armands Circle, then follow signs to Lido Beach. Walkable from St. Armands dining and shops.",
    bestFor: ["Families", "Calm swimmers", "Snorkeling", "Day-trippers from downtown"],
    cautionNotes: "[DEMO] Water conditions change – check local flag system before swimming.",
    nearbyFoodIdeas: [
      "Columbia Restaurant on St. Armands Circle",
      "Crab & Fin",
      "The Daiquiri Deck",
    ],
    nearbyActivityIdeas: ["St. Armands Circle shops", "Mote Marine Laboratory", "Kayak rentals"],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "St. Armands Circle is walkable for dining",
      "Shallow water good for small children",
      "Check official advisories for current conditions",
    ],
  },
  {
    id: "longboat-key",
    latitude: 27.4,
    longitude: -82.65,
    imageUrl: "/images/beaches/longboat-key.jpg",
    name: "Longboat Key Beach",
    region: "Sarasota / Manatee County",
    cityOrArea: "Longboat Key",
    shortDescription:
      "Quiet, upscale barrier island beach with wide stretches of sand and calm Gulf waters.",
    familyFriendly: true,
    parkingNotes:
      "Limited public parking at beach access points along Gulf of Mexico Drive. Arrive early.",
    accessNotes:
      "Reached via New Pass Bridge from Sarasota (south end) or Longboat Pass Bridge from Anna Maria Island (north end). No toll on either route. Public access points are spread along Gulf of Mexico Drive – check a map before arriving.",
    bestFor: ["Quiet beach days", "Shell collecting", "Couples", "Nature walks"],
    cautionNotes:
      "[DEMO] No lifeguards at most access points – exercise caution. Check current conditions before swimming.",
    nearbyFoodIdeas: ["Mar Vista Dockside Restaurant", "Euphemia Haye", "Whitney's Longboat Key"],
    nearbyActivityIdeas: [
      "Fishing charters",
      "Kayak and paddleboard rental",
      "Longboat Key Club golf",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "No lifeguards – stay aware of conditions",
      "Public access points can be hard to find – check maps beforehand",
      "Excellent shelling early morning",
    ],
  },
  {
    id: "anna-maria-island",
    latitude: 27.531,
    longitude: -82.733,
    imageUrl: "/images/beaches/anna-maria-island.jpg",
    name: "Anna Maria Island Beach",
    region: "Manatee County",
    cityOrArea: "Anna Maria",
    shortDescription:
      "Old-Florida charm on a laid-back barrier island with soft sand and crystal-clear Gulf water.",
    familyFriendly: true,
    parkingNotes:
      "Limited public parking – use the free island trolley. It stops at all major beach areas.",
    accessNotes:
      "Three bridges connect to the island from the Bradenton area: Manatee Avenue (SR-64), Cortez Road, and Gulf Drive. No toll. The free Island Trolley runs the length of the island and is the easiest way to get around without worrying about parking.",
    bestFor: ["Families", "Old-Florida atmosphere", "Dolphin watching", "Laid-back beach days"],
    cautionNotes:
      "[DEMO] Check flag conditions at the beach before swimming. Water can have boat traffic near passes.",
    nearbyFoodIdeas: ["The Sandbar Restaurant", "Anna Maria Oyster Bar", "Beach Bistro"],
    nearbyActivityIdeas: ["Island trolley tour", "Fishing pier", "Kayak and boat rentals"],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Use the free island trolley – parking is very limited",
      "Dolphins frequently spotted near the pier",
      "Check official conditions before swimming",
    ],
  },
  {
    id: "bradenton-beach",
    latitude: 27.4673,
    longitude: -82.7003,
    imageUrl: "/images/beaches/bradenton-beach.jpg",
    name: "Bradenton Beach",
    region: "Manatee County",
    cityOrArea: "Anna Maria Island",
    shortDescription:
      "Relaxed Gulf-front beach on the south end of Anna Maria Island with a walkable historic Bridge Street.",
    familyFriendly: true,
    parkingNotes:
      "Street parking and small lots on Bridge Street. The free island trolley stops nearby.",
    accessNotes:
      "Located on the south end of Anna Maria Island. Reach via Cortez Road (SR-684) bridge – no toll. The free Island Trolley stops on Bridge Street and connects the full length of the island.",
    bestFor: ["Families", "Casual beach days", "Bridge Street dining", "Sunsets"],
    cautionNotes:
      "[DEMO] Check local flag system for current swim safety. Boat traffic near the pass.",
    nearbyFoodIdeas: ["Bridge Street Bistro", "Eat Here", "Sato Japanese Cuisine"],
    nearbyActivityIdeas: [
      "Bridge Street shops and galleries",
      "Fishing off the historic bridge",
      "Boat tours",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Bridge Street has great small restaurants",
      "Use the island trolley for parking ease",
      "Good sunset spot",
    ],
  },
  {
    id: "coquina-beach",
    latitude: 27.4548,
    longitude: -82.6952,
    imageUrl: "/images/beaches/coquina-beach.jpg",
    name: "Coquina Beach",
    region: "Manatee County",
    cityOrArea: "Anna Maria Island",
    shortDescription:
      "The most amenity-rich beach on Anna Maria Island – largest parking lot, pavilion, and volleyball courts.",
    familyFriendly: true,
    parkingNotes:
      "Largest public parking lot on the island. Can still fill on peak weekends by mid-morning.",
    accessNotes:
      "At the south tip of Anna Maria Island via Cortez Road (SR-684) – no toll. Free Island Trolley stops here. The Coquina Beach lot is the best parking on the island but still fills on busy days.",
    bestFor: ["Families", "Picnics", "Swimmers", "Volleyball"],
    cautionNotes:
      "[DEMO] Always check the current flag system displayed at the beach before entering the water.",
    nearbyFoodIdeas: [
      "Snack bar at Coquina Beach pavilion",
      "Anna Maria Oyster Bar (5 min)",
      "The Waterfront Restaurant",
    ],
    nearbyActivityIdeas: ["Picnic pavilions", "Beach volleyball", "Kayak launch access"],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Best parking on the island",
      "Pavilion has covered picnic areas",
      "Gradual water entry good for children",
    ],
  },
  {
    id: "venice-beach",
    latitude: 27.1,
    longitude: -82.455,
    imageUrl: "/images/beaches/venice-beach.jpg",
    name: "Venice Beach",
    region: "Sarasota County",
    cityOrArea: "Venice",
    shortDescription:
      "The 'Shark Tooth Capital of the World' – great for fossil hunting along with classic Gulf swimming.",
    familyFriendly: true,
    parkingNotes:
      "Free beach lot, with overflow parking at Graser Park across the street. Can still fill on busy weekends.",
    accessNotes:
      "On the mainland – no causeway or toll required. Accessible via US-41 (Tamiami Trail) or Jacaranda Boulevard. The Venice Fishing Pier and main beach area are easy to find from Harbor Drive.",
    bestFor: ["Fossil hunting", "Families", "Snorkeling", "Shell collecting"],
    cautionNotes: "[DEMO] Check conditions before swimming. Always observe posted flag warnings.",
    nearbyFoodIdeas: ["Sharky's on the Pier", "Fins at Sharky's", "Snook Haven"],
    nearbyActivityIdeas: [
      "Shark tooth hunting along the shoreline",
      "Venice Fishing Pier",
      "Historic Venice Ave downtown",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Bring a mesh sifting scoop for shark tooth hunting",
      "Sharky's pier restaurant right on the beach",
      "Arrive early on weekends",
    ],
  },
  {
    id: "nokomis-beach",
    latitude: 27.122,
    longitude: -82.4738,
    imageUrl: "/images/beaches/nokomis-beach.jpg",
    name: "Nokomis Beach",
    region: "Sarasota County",
    cityOrArea: "Nokomis",
    shortDescription:
      "Low-key local favorite with reliable drum circles on Tuesday and Friday evenings at sunset.",
    familyFriendly: true,
    parkingNotes:
      "Parking lot on Albee Farm Road. Fills fast before drum circles, so arrive 30 min early.",
    accessNotes:
      "On Casey Key, reached via the small Albee Road bridge from Nokomis – no toll. The island is narrow with one road. No public transit serves the area, so a car is needed.",
    bestFor: ["Drum circles", "Locals", "Sunset events", "Casual beach days"],
    cautionNotes: "[DEMO] Swim near a staffed lifeguard tower and check the flags before swimming.",
    nearbyFoodIdeas: ["Pop's Sunset Grill", "Nokomis Beach Snack Shack", "Casey Key Fish House"],
    nearbyActivityIdeas: ["Tuesday & Friday drum circles at sunset", "Kayak launches", "Fishing"],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Drum circle Tues & Fri at sunset – free and popular",
      "Parking fills fast on drum circle evenings",
      "Low-key alternative to Siesta Key crowds",
    ],
  },
  {
    id: "manasota-key",
    latitude: 26.9556,
    longitude: -82.3866,
    imageUrl: "/images/beaches/manasota-key.jpg",
    name: "Manasota Key Beach",
    region: "Charlotte / Sarasota County",
    cityOrArea: "Englewood",
    shortDescription:
      "Secluded, undeveloped Gulf beach on a quiet barrier island – excellent for shelling and solitude.",
    familyFriendly: true,
    parkingNotes:
      "Small lots at Blind Pass Beach and Manasota Beach access points. Limited spaces.",
    accessNotes:
      "Accessed via Manasota Beach Road bridge from Englewood – no toll. The key has two beach areas (Blind Pass to the south, Manasota Beach to the north) reachable by the same road. No public transit available.",
    bestFor: ["Shelling", "Solitude", "Nature lovers", "Fossil hunting"],
    cautionNotes:
      "[DEMO] Lifeguards are listed at Manasota Beach. Check conditions before swimming at other access points.",
    nearbyFoodIdeas: ["Flounders on the Beach", "Gulf View Grill", "Waverly's Restaurant"],
    nearbyActivityIdeas: ["Shelling walks", "Kayak launch at Blind Pass", "Wildlife watching"],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Some of the best shelling on the Gulf Coast",
      "No crowds compared to Siesta Key",
      "Bring your own shade – minimal facilities",
    ],
  },
  {
    id: "englewood-beach",
    latitude: 26.9184,
    longitude: -82.3556,
    imageUrl: "/images/beaches/englewood-beach.jpg",
    name: "Englewood Beach",
    region: "Charlotte County",
    cityOrArea: "Englewood",
    shortDescription:
      "Relaxed, affordable Gulf beach popular with locals – easier parking than Sarasota and great sunsets.",
    familyFriendly: true,
    parkingNotes:
      "Paid parking lot off Beach Road. Generally easier to find space than beaches farther north.",
    accessNotes:
      "On Manasota Key via the same bridge as Manasota Key Beach – no toll. Accessible from Englewood off SR-776. One of the more relaxed drive-in beach experiences on the Gulf Coast.",
    bestFor: ["Budget-friendly beach days", "Sunsets", "Families", "Shell collecting"],
    cautionNotes: "[DEMO] Check current conditions and flag system before swimming.",
    nearbyFoodIdeas: ["Lemon Bay Oyster Bar", "The Pub at Englewood", "The Waverly"],
    nearbyActivityIdeas: ["Stump Pass Beach State Park nearby", "Fishing", "Kayak rentals"],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Less crowded than Sarasota beaches",
      "Stump Pass State Park is a short drive for more nature",
      "Easier and cheaper parking than farther north",
    ],
  },
  {
    id: "boca-grande",
    latitude: 26.7465,
    longitude: -82.262,
    imageUrl: "/images/beaches/boca-grande.jpg",
    name: "Boca Grande Beach",
    region: "Lee County (Gasparilla Island)",
    cityOrArea: "Boca Grande",
    shortDescription:
      "Historic barrier island with pristine beaches, charming village, and world-class tarpon fishing.",
    familyFriendly: true,
    parkingNotes:
      "Limited public parking in the village. Toll causeway to reach the island (small vehicle fee).",
    accessNotes:
      "Requires crossing the Boca Grande Causeway (toll road – small fee for passenger vehicles, cash or card accepted). The island has one main road. Bikes are a popular way to explore – rentals available in the village.",
    bestFor: ["Tarpon fishing", "Quiet beach days", "Historic town exploration", "Shelling"],
    cautionNotes:
      "[DEMO] Pass currents can be strong near the south end. Check conditions before swimming.",
    nearbyFoodIdeas: ["The Loose Caboose", "The Pink Elephant", "Temptation Restaurant"],
    nearbyActivityIdeas: [
      "Tarpon fishing charters",
      "Gasparilla Island State Park",
      "Boca Grande Lighthouse",
      "Bike rentals",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Toll road to island – have cash or card ready",
      "Tarpon season peaks in spring and early summer",
      "Rent a bike to explore the charming village",
    ],
  },
  {
    id: "fort-myers-beach",
    latitude: 26.4519,
    longitude: -81.9503,
    imageUrl: "/images/beaches/fort-myers-beach.jpg",
    name: "Fort Myers Beach",
    region: "Lee County",
    cityOrArea: "Fort Myers Beach",
    shortDescription:
      "Lively beachfront community on Estero Island with a pier, watersports, and a busy Times Square area.",
    familyFriendly: true,
    parkingNotes:
      "Paid parking lots and garages along Estero Blvd. The Lynn Hall Park lot is closed for construction. Fills fast in season.",
    accessNotes:
      "Connected to the mainland via the Matanzas Pass Bridge on Estero Blvd – no toll. Reachable from US-41 via San Carlos Blvd or Pine Island Road. Lee County Tram service operates seasonally along the beach.",
    bestFor: ["Watersports", "Families", "Pier fishing", "Lively beach scene"],
    cautionNotes:
      "[DEMO] Check current rip current conditions – can be elevated near the pass. Verify before swimming.",
    nearbyFoodIdeas: ["Doc Ford's Rum Bar", "Nervous Nellie's", "Lani Kai Island Resort"],
    nearbyActivityIdeas: [
      "Times Square shopping and dining",
      "Boat and jet ski rentals",
      "Estero Bay kayaking",
      "Shelling cruises",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Times Square area is walkable for food and entertainment",
      "Parking is easier on the north end of Estero Blvd",
      "Afternoon thunderstorms common in summer – plan accordingly",
    ],
  },
  {
    id: "naples-pier",
    latitude: 26.1312,
    longitude: -81.8085,
    imageUrl: "/images/beaches/naples-pier.jpg",
    name: "Naples Pier Area",
    region: "Collier County",
    cityOrArea: "Naples",
    shortDescription:
      "Iconic pier with calm Gulf water, upscale beach atmosphere, and stunning nightly sunsets.",
    familyFriendly: true,
    parkingNotes: "Metered parking along Gulf Shore Blvd and in nearby lots. Fills fast in season.",
    accessNotes:
      "On the mainland – no causeway or toll. Accessible via Gulf Shore Blvd or 12th Avenue South. The pier and beach are walkable from several nearby parking areas. 5th Avenue South dining district is a short drive or walk.",
    bestFor: ["Sunsets", "Couples", "Dolphin spotting", "Upscale beach experience"],
    cautionNotes:
      "[DEMO] Check current conditions before swimming. Always observe posted flag warnings.",
    nearbyFoodIdeas: ["The Dock at Crayton Cove", "Sea Salt Naples", "Bha! Bha! Persian Bistro"],
    nearbyActivityIdeas: [
      "Naples Pier fishing",
      "5th Avenue South shopping",
      "Dolphin watching",
      "Kayak tours",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Sunset at the pier is a Naples institution – arrive 20 min early",
      "5th Ave South has excellent dining a short walk away",
      "Dolphins frequently spotted near the pier",
    ],
  },
  {
    id: "vanderbilt-beach",
    latitude: 26.2555,
    longitude: -81.8225,
    imageUrl: "/images/beaches/vanderbilt-beach.jpg",
    name: "Vanderbilt Beach",
    region: "Collier County",
    cityOrArea: "Naples",
    shortDescription:
      "Wide, uncrowded beach in North Naples with calm Gulf water – a quieter alternative to the pier area.",
    familyFriendly: true,
    parkingNotes:
      "Paid parking garage at Vanderbilt Beach Road. Arrive early in peak winter season.",
    accessNotes:
      "On the mainland in North Naples – no causeway or toll. Access via Vanderbilt Beach Road off US-41 (Tamiami Trail). Delnor-Wiggins Pass State Park is immediately north and offers additional beach access with separate parking.",
    bestFor: ["Families", "Calm swimming", "Snorkeling", "Quieter Gulf experience"],
    cautionNotes: "[DEMO] Check local flag conditions before entering the water.",
    nearbyFoodIdeas: ["The Turtle Club", "Baleen at LaPlaya", "Buzz's Lighthouse"],
    nearbyActivityIdeas: [
      "Kayak rentals",
      "Paddleboarding",
      "Delnor-Wiggins Pass State Park (nearby)",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Less crowded than Naples Pier – good alternative",
      "Delnor-Wiggins Pass State Park just north for more nature",
      "Parking garage fills by mid-morning in winter season",
    ],
  },
  {
    id: "clearwater-beach",
    latitude: 27.9775,
    longitude: -82.83,
    imageUrl: "/images/beaches/clearwater-beach.jpg",
    name: "Clearwater Beach",
    region: "Pinellas County",
    cityOrArea: "Clearwater",
    shortDescription:
      "Award-winning beach with clear Gulf water and the famous Pier 60 nightly sunset celebration.",
    familyFriendly: true,
    parkingNotes:
      "Multiple paid garages and surface lots. Very busy in season – arrive before 10 am.",
    accessNotes:
      "Cross the Memorial Causeway (free) from downtown Clearwater. The Jolley Trolley connects Clearwater Beach to neighboring communities and runs daily – a practical alternative to driving in peak season.",
    bestFor: ["Families", "Watersports", "Pier 60 entertainment", "Dolphin cruises"],
    cautionNotes:
      "[DEMO] Rip current risk can be elevated – always check flags before swimming. Verify current conditions locally.",
    nearbyFoodIdeas: [
      "Frenchy's Rockaway Grill",
      "Crabby's Dockside",
      "Palm Pavilion Beachside Grill",
    ],
    nearbyActivityIdeas: [
      "Pier 60 nightly sunset festival",
      "Dolphin watch tours",
      "Parasailing",
      "Jet ski rentals",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "Low",
    tips: [
      "Pier 60 sunset festival is free and runs nightly",
      "Parking is expensive and limited – arrive early or use rideshare",
      "Dolphin watch cruises depart from the marina",
    ],
  },
  {
    id: "st-pete-beach",
    latitude: 27.7253,
    longitude: -82.7412,
    imageUrl: "/images/beaches/st-pete-beach.jpg",
    name: "St. Pete Beach",
    region: "Pinellas County",
    cityOrArea: "St. Pete Beach",
    shortDescription:
      "Classic Gulf beach resort town with wide sandy shores and the historic pink Don CeSar hotel.",
    familyFriendly: true,
    parkingNotes:
      "Street parking along Gulf Blvd and paid lots at beach access points. Can be tight in season.",
    accessNotes:
      "Accessible via Pinellas Bayway (small toll) from I-275 or via Gulf Blvd from St. Petersburg. The Suncoast Beach Trolley runs along Gulf Blvd connecting St. Pete Beach to Clearwater Beach – a useful option during busy periods.",
    bestFor: ["Beach resort experience", "Couples", "Dining and nightlife", "Historic sightseeing"],
    cautionNotes:
      "[DEMO] Always check posted flags before swimming. Conditions vary by location along the beach.",
    nearbyFoodIdeas: ["Hurricane Seafood Restaurant", "Undertow Beach Bar", "Sea Critters Cafe"],
    nearbyActivityIdeas: [
      "Don CeSar hotel visit",
      "Parasailing",
      "Sunset cruise from Corey Ave marina",
      "Corey Ave Sunday Market",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "The pink Don CeSar hotel is a Gulf Coast landmark",
      "Corey Ave Sunday Market is excellent",
      "Gulf Blvd has a continuous strip of beachside dining",
    ],
  },
  {
    id: "fort-de-soto",
    latitude: 27.6376,
    longitude: -82.7367,
    imageUrl: "/images/beaches/fort-de-soto.jpg",
    name: "Fort De Soto Park Beach",
    region: "Pinellas County",
    cityOrArea: "Tierra Verde",
    shortDescription:
      "Consistently top-rated park in the US – multiple beaches, historic fort, nature trails, and dog beach.",
    familyFriendly: true,
    parkingNotes:
      "Large parking areas throughout the park. Parking fee applies and payment is cashless (app, text or pay station).",
    accessNotes:
      "Accessed via the Pinellas Bayway from St. Petersburg (toll road – small fee, cash or E-Pass). The park spans multiple keys with several beaches, a historic fort, dog beach, and camping. No public transit – a car is required.",
    bestFor: ["Families", "Dog owners", "Campers", "Nature lovers", "Birding"],
    cautionNotes:
      "[DEMO] Check current conditions before swimming. Some areas have boat traffic – stay within designated swim zones.",
    nearbyFoodIdeas: [
      "Snack bar and concessions inside the park",
      "Tierra Verde restaurants (short drive)",
      "Fresco's Waterfront Bistro (nearby)",
    ],
    nearbyActivityIdeas: [
      "Historic Fort De Soto tour",
      "Dog beach",
      "Kayak and canoe rentals",
      "Camping",
      "Birdwatching trails",
      "Fishing pier",
    ],
    // Demo/mock – NOT live. Red tide has no free live feed wired in yet; the
    // detail page links to FWC's official red tide status instead.
    redTideStatus: "None",
    tips: [
      "Park parking is paid and cashless, so have a phone or card ready",
      "Dog beach is one of the best in Florida",
      "Book campsites well in advance – fills up fast",
    ],
  },
];

module.exports = beaches;
