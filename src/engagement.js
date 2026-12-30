import { getAccessToken, request } from './api/client.js';
import { secureUuid } from './core/secure-uuid.js';
import { hasStatisticsConsent, STATISTICS_CONSENT_KEY } from './core/stats-consent.js';

// First-party usage, only after explicit statistics consent. A device UUID is
// not an account credential. Never attach queued anonymous events to an account.
function owner() {
  try {
    const payload = getAccessToken().split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload)).sub || null;
  } catch { return null; }
}
const DEVICE_KEY = 'vy-measure-device';
const ACCOUNT_KINDS = new Set([
  'signup_invite_shown', 'signup_invite_clicked', 'signup_viewed', 'signup_submitted',
  'signup_acknowledged', 'login_succeeded',
]);
const INVITE_SOURCES = new Set(['signup_hero', 'signup_favorites', 'signup_summary']);
const PLAYBACK_FAILURE_SOURCES = new Set(['audio_web', 'audio_native']);
const ACTIVITY_KEY = 'vy-measure-activity-v3';
const DIAGNOSTIC_KEY = 'vy-measure-diagnostics-v3';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_BATCH = 40, MAX_QUEUE = 1500, MAX_AGE = 604800000;
const key = id => 'vy-measure-v3:' + id + ':queue';
const oldKey = id => 'vy-measure-v2:' + id + ':queue';
let busy = false, retryTimer = null, consentGeneration = 0;
export function enabled() {
  try {return hasStatisticsConsent(localStorage);} catch {return false;}
}
function jsonArray(k) {
  try {const v = JSON.parse(localStorage.getItem(k) || '[]');return Array.isArray(v) ? v : [];} catch {return [];}
}
function deviceId() {
  if (!enabled()) return null;
  try {
    const saved = localStorage.getItem(DEVICE_KEY);
    if (saved && uuid.test(saved)) return saved;
    const fresh = secureUuid();
    if (!fresh) return null;
    localStorage.setItem(DEVICE_KEY, fresh);
    return fresh;
  } catch { return null; }
}
function mark(change) {
  if (!enabled()) return;
  try {
    const old = JSON.parse(localStorage.getItem(DIAGNOSTIC_KEY) || '{}');
    const next = { accepted: Number(old.accepted || 0) + (change.accepted || 0),
      invalid: Number(old.invalid || 0) + (change.invalid || 0),
      expired: Number(old.expired || 0) + (change.expired || 0),
      overflow: Number(old.overflow || 0) + (change.overflow || 0),
      accountSwitches: Number(old.accountSwitches || 0) + (change.accountSwitches || 0),
      lastStatus: change.status ?? old.lastStatus ?? null,
      lastAttempt: change.status == null ? old.lastAttempt ?? null : new Date().toISOString()};
    localStorage.setItem(DIAGNOSTIC_KEY, JSON.stringify(next));
    document.dispatchEvent(new Event('vyneural:statistics-delivery'));
  } catch { /* Stats must never block audio. */ }
}
// Preserve any unexpired pre-upgrade queue conservatively as anonymous. The old
// format did not record who owned each queued event; never guess an account.
function migrateLegacy(id) {
  const k = oldKey(id), prev = jsonArray(k);
  if (!prev.length) return;
  const current = jsonArray(key(id));
  const known = new Set(current.map(row => row.event?.event_id));
  const oneTime = prev.filter(e => e && uuid.test(e.event_id || '') && Date.now() - Date.parse(e.at) < MAX_AGE && !known.has(e.event_id))
    .map(event => ({ owner: null, event }));
  localStorage.setItem(key(id), JSON.stringify([...current, ...oneTime].slice(-MAX_QUEUE)));
  localStorage.removeItem(k);
}
function read(id) {
  migrateLegacy(id);
  const all = jsonArray(key(id));
  const live = all.filter(row => row?.event && uuid.test(row.event.event_id || '') && Date.now() - Date.parse(row.event.at) < MAX_AGE);
  const expired=all.length-live.length;
  if(expired){localStorage.setItem(key(id),JSON.stringify(live));mark({expired});}
  return live;
}
function remove(id, ids) {
  const set = new Set(ids);
  localStorage.setItem(key(id), JSON.stringify(read(id).filter(row => !set.has(row.event.event_id))));
}
function schedule(ms=500) {
  if (retryTimer || !enabled()) return;
  retryTimer = setTimeout(() => {retryTimer = null;void flush();},ms);
}
function consentStillValid(id, generation) {
  return enabled() && consentGeneration===generation && localStorage.getItem(DEVICE_KEY)===id;
}
function invalidIndexes(error, size) {
  // A 422 for an entire request/header does NOT justify dropping data.
  // Only a Pydantic location explicitly indexing a body row is permanent.
  const locations=error?.validationLocations;
  if(!Array.isArray(locations)||!locations.length)return [];
  if(locations.some(loc=>loc[0]!=='body'||!Number.isInteger(loc[1])||loc[1]<0||loc[1]>=size))return [];
  return [...new Set(locations.map(loc=>loc[1]))];
}
const AUDIO_KINDS=new Set(['started','heartbeat','paused','resumed','completed','stopped']);
export function sessionSignal() {
  let user=owner(), segment=null, rotated=false, generation=consentGeneration, wasEnabled=enabled();
  return (kind,source,plan,session,seconds=0)=>{
    const current=owner(), active=enabled();
    if(!active){wasEnabled=false;user=current;return;}
    if(!wasEnabled||generation!==consentGeneration){
      // No interval spanning unconsented time is attributed after renewal.
      wasEnabled=true;generation=consentGeneration;user=current;rotated=true;segment=secureUuid();
      if(segment&&AUDIO_KINDS.has(kind)){
        signal('started',source,'',segment,0);
        if(kind==='paused'||kind==='stopped'||kind==='completed')signal(kind,source,plan,segment,0);
      }
      return;
    }
    if(current!==user){
      // Never associate the same playback ID across identities. The interval
      // spanning login/logout cannot be attributed precisely, so do not guess
      // its seconds. Resume measurement immediately under a fresh segment.
      user=current;rotated=true;segment=secureUuid();mark({accountSwitches:1});
      if(segment&&AUDIO_KINDS.has(kind)){
        signal('started',source,'',segment,0);
        if(kind==='paused'||kind==='stopped'||kind==='completed')signal(kind,source,plan,segment,0);
      }
      return;
    }
    if(rotated&&(!segment||!AUDIO_KINDS.has(kind)))return; // no cross-identity link attribution
    signal(kind,source,plan,segment||session,seconds);
  };
}
export async function flush() {
  if (busy || !enabled() || !navigator.onLine) return;
  const device = deviceId();
  if (!device) return;
  busy = true;
  const generation=consentGeneration;
  try {
    const currentOwner=owner();
    // An anonymous batch always uses its device ID, even if a user logs in
    // while offline. Account batches wait until that same account is active.
    const available = read(device).filter(row=>row.owner==null||row.owner===currentOwner);
    if(!available.length)return;
    const group=available[0].owner ?? null;
    const batch=available.filter(row=>(row.owner??null)===group).slice(0,MAX_BATCH);
    if(group!==null&&owner()!==group)return;
    try {
      const response=await request('/api/v1/engagement',{
        method:'POST',body:batch.map(row=>row.event),
        headers:{'X-Vy-Device':device},auth:group!==null, retry:group!==null,
        keepalive:true,expectedSubject:group===null?undefined:group,
      });
      if(!consentStillValid(device,generation))return;
      // Idempotent API acknowledges the batch; accepted count may be lower
      // when old/future timestamps are excluded on the server.
      remove(device,batch.map(row=>row.event.event_id));
      mark({status:200,accepted:Number(response?.accepted||0),invalid:Math.max(0,batch.length-Number(response?.accepted||0))});
      if(read(device).some(row=>row.owner==null||row.owner===owner()))schedule();
    }catch(error){
      if(!consentStillValid(device,generation))return;
      const status=Number(error?.status||0);
      mark({status});
      if(status===422){
        const bad=invalidIndexes(error,batch.length);
        if(bad.length){
          remove(device,bad.map(i=>batch[i].event.event_id));mark({invalid:bad.length});
          // Retry unaffected rows; a bad row can no longer block valid playback.
          if(read(device).some(row=>row.owner==null||row.owner===owner()))schedule();
        }
      }
      // Keep ambiguous 422, network errors, 401 and rate-limited batches
      // for a subsequent tick. Never delete a batch merely because transport failed.
    }
  }catch{/* Local storage may be unavailable. Do not affect audio. */}
  finally{busy=false;}
}
// Account funnel events carry no form contents, error text, referrer or
// cross-identity correlation ID. New activity requires the renewed v5 choice.
function accountSignalAllowed(kind, source) {
  try {
    if (!ACCOUNT_KINDS.has(kind) || !enabled() ||
        !hasStatisticsConsent(localStorage) ||
        /(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(window.location?.pathname || '')) return false;
    const invitation = kind === 'signup_invite_shown' || kind === 'signup_invite_clicked';
    if (invitation ? !INVITE_SOURCES.has(source) : source !== 'account') return false;
    if (kind === 'signup_invite_shown' && document.visibilityState !== 'visible') return false;
    // Registration statistics are anonymous; login is an actual authenticated
    // success. Never treat a malformed or stale token as an anonymous signup.
    return kind === 'login_succeeded' ? Boolean(owner()) : !getAccessToken();
  } catch { return false; }
}
export function accountInviteMeasurementEnabled() {
  return accountSignalAllowed('signup_invite_shown', 'signup_hero');
}
export function accountSignal(kind, source = 'account') {
  if (!accountSignalAllowed(kind, source)) return false;
  return signal(kind, source) === true;
}
// Only coarse, explicitly consented start-failure outcomes. Do not attach
// engine errors, raw bridge responses, URLs, session contents or audio.
function playbackStartFailureAllowed(source) {
  try {
    if (!PLAYBACK_FAILURE_SOURCES.has(source) || !enabled() ||
        !hasStatisticsConsent(localStorage) ||
        /(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(window.location?.pathname || '')) return false;
    return !getAccessToken() || Boolean(owner()); // no misattribution of an invalid token
  } catch { return false; }
}
export function playbackStartFailed(source) {
  if (!playbackStartFailureAllowed(source)) return false;
  return signal('playback_start_failed', source) === true;
}
export function signal(kind,source,plan='',session=null,seconds=0) {
  try {
    if(!enabled())return;
    if (ACCOUNT_KINDS.has(kind) &&
        (!accountSignalAllowed(kind, source) || plan !== '' || session !== null || seconds !== 0)) return;
    if (kind === 'playback_start_failed' &&
        (!playbackStartFailureAllowed(source) || plan !== '' || session !== null || seconds !== 0)) return;
    const device=deviceId();if(!device)return;
    const platform=window.AndroidBridge||window.AndroidBridgeNative?'android':matchMedia('(display-mode: standalone)').matches?'pwa':'web';
    if(session&&!uuid.test(session)){mark({invalid:1});return;}
    const event_id=secureUuid();if(!event_id)return;
    const event={event_id,session:session||event_id,at:new Date().toISOString(),kind,source,platform,plan,
      seconds:Math.max(0,Math.min(86400,Math.floor(Number.isFinite(seconds)?seconds:0)))};
    const queue=read(device);
    if(queue.length>=MAX_QUEUE)mark({overflow:queue.length-MAX_QUEUE+1});
    localStorage.setItem(key(device),JSON.stringify([...queue.slice(-(MAX_QUEUE-1)),{owner:owner(),event}]));
    document.dispatchEvent(new Event('vyneural:statistics-delivery'));
    void flush();
    return true; // actually enqueued; all other callers can still ignore the result
  }catch{/* Measurement must never block playback or payment. */}
}
function onConsentChanged(){
  consentGeneration++;
  if(enabled()){void flush();return;}
  if(retryTimer){clearTimeout(retryTimer);retryTimer=null;}
  try{
    const id=localStorage.getItem(DEVICE_KEY);
    if(id){localStorage.removeItem(key(id));localStorage.removeItem(oldKey(id));}
    // Purge leftover device/account queues from older versions as well.
    for(let i=(localStorage.length||0)-1;i>=0;i--){const k=localStorage.key(i);if(k?.startsWith('vy-measure-v2:')||k?.startsWith('vy-measure-v3:'))localStorage.removeItem(k);}
    localStorage.removeItem(DEVICE_KEY);localStorage.removeItem(DIAGNOSTIC_KEY);localStorage.removeItem(ACTIVITY_KEY);
  }catch{/* Storage may be unavailable. */}
}
// Minimal visit/connection signal. No URLs, referrers, content or fingerprints.
// The renewed v5 notice authorizes activity and audio. Never count a
// hidden/background page as active.
export function activityPing(){
  try{
    if(!hasStatisticsConsent(localStorage)||document.visibilityState!=='visible')return;
    if(/(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(window.location?.pathname||''))return;
    const who=owner(),now=Date.now(),last=JSON.parse(localStorage.getItem(ACTIVITY_KEY)||'null');
    if(last&&last.owner===who&&now-last.at<300000&&now>=last.at)return;
    if (signal('activity_ping','site')) localStorage.setItem(ACTIVITY_KEY,JSON.stringify({owner:who,at:now}));
  }catch{/* Recording activity must not affect playback. */}
}
let activityInitialized=false;
export function initActivityTracking(){
  if(activityInitialized)return;
  activityInitialized=true;
  document.addEventListener('vyneural:cookie-consent-changed',activityPing);
  document.addEventListener('vyneural:auth',activityPing);
  document.addEventListener('visibilitychange',activityPing);
  window.addEventListener('focus',activityPing);
  window.addEventListener('pageshow',activityPing);
  setInterval(activityPing,60000);
  activityPing();
}
document.addEventListener('vyneural:cookie-consent-changed',onConsentChanged);
// Consent is shared across tabs on this origin. A withdrawal in one tab must
// also invalidate in-flight queue bookkeeping and stop new sends elsewhere.
window.addEventListener('storage', event => {
  if (event.key !== null && event.key !== STATISTICS_CONSENT_KEY) return;
  onConsentChanged();
  if (activityInitialized && enabled()) activityPing();
});
window.addEventListener('online',flush);
// MainActivity delivers this explicit native resume callback because a
// WebView restored from the launcher/task switcher may not emit visibilitychange.
// Still require a visible document for activityPing; audio has its own clock.
window.addEventListener('vyneural:resumed',()=>{
  if(typeof window.AndroidBridgeNative?.postMessage!=='function')return;
  activityPing();
  void flush();
});
window.addEventListener('pagehide',flush);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')void flush();});
setInterval(flush,30000);
// Drop only unsent analytics queues/measurement ID if prior consent expired.
// No historical server rows, preferences, sessions or auth data are touched.
if(enabled())void flush();else onConsentChanged();
