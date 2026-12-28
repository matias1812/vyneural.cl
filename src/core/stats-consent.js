// A visit is a browser/app session. Refusal remains refusal; a reminder
// must not re-enable telemetry or block playback. Permanent refusal is retained
// across visits until the user deliberately opens Manage cookies.
export function shouldPromptStatistics({choice, noReminder, shownInVisit}) {
  if(choice==='accepted'||noReminder||shownInVisit)return false;
  return choice===null||choice==='rejected';
}
