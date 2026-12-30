// A visit is a browser/app session. Refusal remains refusal; a reminder
// must not re-enable telemetry or block playback. Permanent refusal is retained
// across visits until the user deliberately opens Manage cookies.
export function shouldPromptStatistics({choice, noReminder, shownInVisit}) {
  if(choice==='accepted'||noReminder||shownInVisit)return false;
  return choice===null||choice==='rejected';
}

// The v5 banner renews every prior acceptance once. Earlier decisions are
// never sufficient for statistics; a prior durable refusal remains respected.
export const STATISTICS_CONSENT_KEYS = Object.freeze(['vyneural-cookie-consent-v5', 'vyneural-cookie-consent-v4', 'vyneural-cookie-consent-v3', 'vyneural-cookie-consent-v2']);
export const STATISTICS_CONSENT_KEY = STATISTICS_CONSENT_KEYS[0];
export const STATISTICS_NO_REMINDER_KEY = 'vyneural-cookie-no-reminder-v3';
export const STATISTICS_VISIT_KEY = 'vyneural-cookie-prompt-visit-v5';
export function hasStatisticsConsent(storage) {
  try {return storage.getItem(STATISTICS_CONSENT_KEY) === 'accepted';}
  catch {return false;}
}
export function statisticsPromptState(storage, visitStorage) {
  const current = storage.getItem(STATISTICS_CONSENT_KEY);
  // Prefer the durable legacy refusal marker on any inconsistent old values.
  // A NEW explicit choice is the only way to override it.
  const noReminder = current===null ? storage.getItem(STATISTICS_NO_REMINDER_KEY)==='1' : current==='rejected_durable';
  const choice = current==='accepted' ? 'accepted' : current==='rejected'||current==='rejected_durable' ? 'rejected' : null;
  return {choice,noReminder,shownInVisit:visitStorage.getItem(STATISTICS_VISIT_KEY)==='1'};
}
export function writeStatisticsChoice(storage, choice, noReminder=false) {
  if(choice!=='accepted' && choice!=='rejected')return;
  // One atomic canonical choice; the durable refusal cannot race a separate
  // flag. Old keys are mirrors only for older already-open clients.
  const durable=choice==='rejected' && noReminder;
  storage.setItem(STATISTICS_CONSENT_KEY,durable?'rejected_durable':choice);
  for(const key of STATISTICS_CONSENT_KEYS.slice(1))storage.setItem(key,choice);
  if(durable)storage.setItem(STATISTICS_NO_REMINDER_KEY,'1');
  else storage.removeItem(STATISTICS_NO_REMINDER_KEY);
}
