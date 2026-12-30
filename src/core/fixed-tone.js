// Original fixed stereo sine pair; numerical difference, no neurological claim.
export const FIXED_TONE_ID = 'especial-3737';
export const FIXED_TONE_HZ = 3737;
export const FIXED_TONE_BEAT = 4;
// Existing WebAudio compressor adds makeup gain (~1.42 measured in Chromium).
// 0.035 source peak leaves margin below 0.06 FS at final output.
export const FIXED_TONE_SOURCE_GAIN = 0.035;
export const FIXED_TONE_INITIAL_LEVEL = 0.25;
export function isFixedTone(base, beat) { return base === FIXED_TONE_HZ && beat === FIXED_TONE_BEAT; }
export function isLegacyFixedTone(base, beat) { return base === FIXED_TONE_HZ && beat === 0; }
export function isProtectedFixedTone(base, beat) { return isFixedTone(base, beat) || isLegacyFixedTone(base, beat); }
export function isFixedToneSnapshot(s) { return s?.state === FIXED_TONE_ID || isProtectedFixedTone(s?.base, s?.beat); }
