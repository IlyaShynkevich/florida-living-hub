// Shared wording for beach amenities (detail page and comparison).
// "unknown" is shown on purpose: a gap in the official info is more honest
// than a guess.
export const AMENITY_STATUS_TEXT = {
  parking: { free: 'Free', paid: 'Paid', unknown: 'Not confirmed' },
  default: { yes: 'Yes', limited: 'Limited', no: 'No', nearby: 'Nearby', unknown: 'Not confirmed' },
  dogs: { yes: 'Allowed', limited: 'Limited', no: 'Not allowed', unknown: 'Not confirmed' },
  food: { yes: 'On site', nearby: 'Nearby', no: 'None on site', unknown: 'Not confirmed' },
}

export const AMENITY_ROWS = [
  { key: 'parking', label: 'Parking' },
  { key: 'restrooms', label: 'Restrooms' },
  { key: 'showers', label: 'Showers' },
  { key: 'lifeguards', label: 'Lifeguards' },
  { key: 'dogs', label: 'Dogs' },
  { key: 'accessibility', label: 'Accessibility' },
  { key: 'food', label: 'Food' },
]

/** { status, text, note } for one amenity of a beach. */
export function amenityText(amenities, key) {
  const item = (amenities && amenities[key]) || { status: 'unknown', note: null }
  const text =
    (AMENITY_STATUS_TEXT[key] || AMENITY_STATUS_TEXT.default)[item.status] ?? 'Not confirmed'
  return { status: item.status, text, note: item.note || null }
}
