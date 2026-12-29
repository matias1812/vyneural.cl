// Product guidance only. Read the existing on-device session history; never
// create a marketing identifier or require statistics consent to use audio.
// Native UI keeps its existing behavior until the next separately tested AAB.
export function automaticOfferEligible(history, native = false) {
  if (native) return true;
  if (!Array.isArray(history)) return false;
  // An explicit actual duration wins over the rounded legacy minute field.
  // Older histories without effective seconds cannot establish experience.
  return history.some(row => Number.isFinite(row?.seconds) && row.seconds >= 30);
}
