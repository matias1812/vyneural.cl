// A visit is a browser/app session. Refusal remains refusal; a reminder
// must not re-enable telemetry or block playback. Permanent refusal is retained
// across visits until the user deliberately opens Manage cookies.
export function shouldPromptStatistics({choice, noReminder, shownInVisit}) {
  if(choice==='accepted'||noReminder||shownInVisit)return false;
  return choice===null||choice==='rejected';
}

// The latest explicit choice is authoritative, even if older replicas are
// missing or disagree (storage recovery, prior versions, multiple tabs).
export const STATISTICS_CONSENT_KEYS = Object.freeze(['vyneural-cookie-consent-v4', 'vyneural-cookie-consent-v3', 'vyneural-cookie-consent-v2']);
export function hasStatisticsConsent(storage, scope = 'audio') {
  try {
    const keys = scope === 'current' ? STATISTICS_CONSENT_KEYS.slice(0,1) :
      scope === 'activity' ? STATISTICS_CONSENT_KEYS.slice(0,2) : STATISTICS_CONSENT_KEYS;
    for (const key of keys) {
      const value = storage.getItem(key);
      if (value !== null) return value === 'accepted';
    }
  } catch { /* Fail closed when storage is unavailable. */ }
  return false;
}
