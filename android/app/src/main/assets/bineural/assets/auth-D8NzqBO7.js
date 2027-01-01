import{post as f,clearSession as he,cachedGet as ge,storeSession as fa,patch as ha,get as L,del as ae,getAccessToken as P,request as Ha}from"./client-BrDOoHXQ.js";typeof document<"u"&&typeof CSS<"u"&&CSS.supports("selector(select:open)")&&document.addEventListener("keydown",e=>{e.key==="Escape"&&document.querySelector("select:open")&&e.stopImmediatePropagation()},!0);const Ba="modulepreload",Fa=function(e,a){return new URL(e,a).href},Qe={},Ga=function(a,t,n){let o=Promise.resolve();if(t&&t.length>0){let r=function(d){return Promise.all(d.map(m=>Promise.resolve(m).then(g=>({status:"fulfilled",value:g}),g=>({status:"rejected",reason:g}))))};const s=document.getElementsByTagName("link"),c=document.querySelector("meta[property=csp-nonce]"),u=(c==null?void 0:c.nonce)||(c==null?void 0:c.getAttribute("nonce"));o=r(t.map(d=>{if(d=Fa(d,n),d in Qe)return;Qe[d]=!0;const m=d.endsWith(".css"),g=m?'[rel="stylesheet"]':"";if(!!n)for(let l=s.length-1;l>=0;l--){const te=s[l];if(te.href===d&&(!m||te.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${d}"]${g}`))return;const A=document.createElement("link");if(A.rel=m?"stylesheet":Ba,m||(A.as="script"),A.crossOrigin="",A.href=d,u&&A.setAttribute("nonce",u),document.head.appendChild(A),m)return new Promise((l,te)=>{A.addEventListener("load",l),A.addEventListener("error",()=>te(new Error(`Unable to preload CSS for ${d}`)))})}))}function i(r){const s=new Event("vite:preloadError",{cancelable:!0});if(s.payload=r,window.dispatchEvent(s),!s.defaultPrevented)throw r}return o.then(r=>{for(const s of r||[])s.status==="rejected"&&i(s.reason);return a().catch(i)})};async function Ua({email:e,password:a,username:t,display_name:n,coupon_code:o,marketing_consent:i=!1}){return f("/api/v1/auth/register",{email:e,password:a,username:t,display_name:n,coupon_code:o,marketing_consent:i===!0})}async function ja({email:e,password:a}){const t=await f("/api/v1/auth/login",{email:e,password:a});return t&&t.requires_totp||fa(t),t}async function Wa({challenge_token:e,code:a,recovery_code:t}){const n=await f("/api/v1/auth/login/verify-totp",{challenge_token:e,code:a||void 0,recovery_code:t||void 0});return fa(n),n}async function hn(){return f("/api/v1/auth/2fa/enroll")}async function gn(e){return f("/api/v1/auth/2fa/confirm",{code:e})}async function vn({password:e,code:a,recovery_code:t}){return f("/api/v1/auth/2fa/disable",{password:e,code:a||void 0,recovery_code:t||void 0})}async function yn(e){return f("/api/v1/auth/2fa/recovery-codes/regenerate",{password:e})}async function Ja(){try{const e=localStorage.getItem("vyneural_refresh_token");e&&await f("/api/v1/auth/logout",{refresh_token:e})}catch{}finally{he()}}async function Ka(){return ge("/api/v1/auth/me")}async function bn(e){return f("/api/v1/auth/verify-email",{token:e})}async function Ya(){return f("/api/v1/auth/resend-verification")}async function Qa(e){return f("/api/v1/auth/forgot-password",{email:e})}async function Sn(e,a){return f("/api/v1/auth/reset-password",{token:e,password:a})}async function wn(e,a){return f("/api/v1/users/me/password",{current_password:e,new_password:a})}async function An({display_name:e,email:a,current_password:t}={}){return ha("/api/v1/users/me",{display_name:e,email:a,current_password:t})}async function En(e){const a=await f("/api/v1/users/me/delete",{password:e});return he(),a}async function Cn(){return L("/api/v1/users/me/export")}async function Pn(){return L("/api/v1/payments/plans")}async function zn(e){return f("/api/v1/payments/create",{plan:e})}async function qn(){return L("/api/v1/payments/status")}async function Tn(e){return f("/api/v1/payments/coupon/redeem",{code:e})}async function In(e){return L(`/api/v1/payments/coupon/lookup?code=${encodeURIComponent(e)}`)}async function Rn(){return f("/api/v1/payments/coupon/cancel")}async function kn(){return L("/api/v1/admin/coupons")}async function Nn({code:e,label:a,trial_days:t,max_redemptions:n,commission_rate:o}){return f("/api/v1/admin/coupons",{code:e,label:a,trial_days:t,max_redemptions:n,commission_rate:o})}async function _n(e,a){return ha(`/api/v1/admin/coupons/${encodeURIComponent(e)}`,a)}async function Ln(e){return ae(`/api/v1/admin/coupons/${encodeURIComponent(e)}`)}async function xn(e,a){const t=new URLSearchParams;e&&t.set("from_date",e),a&&t.set("to_date",a);const n=t.toString();return L(`/api/v1/admin/coupons/sales${n?`?${n}`:""}`)}async function Mn(e,a=!1){return f("/api/v1/payments/oneclick/inscribe",{plan:e,force_new_card:a})}async function Dn(){return L("/api/v1/payments/oneclick/status")}async function On(){return ae("/api/v1/payments/oneclick")}async function Vn(e,a){return f("/api/v1/payments/google-play/verify",{purchase_token:e,product_id:a})}async function Hn(e){return f("/api/v1/payments/coupon/google-play-code",{plan:e})}const Bn={monthly:"premium_monthly",annual:"premium_annual",lifetime:"premium_lifetime"},Fn="com.vyneural.bineural",$a=Object.freeze(["GET_PLATFORM_CAPABILITIES","START_BACKGROUND_AUDIO","STOP_BACKGROUND_AUDIO","PAUSE_BACKGROUND_AUDIO","RESUME_BACKGROUND_AUDIO","SCHEDULE_ALARM","CANCEL_ALARM","REQUEST_NOTIFICATION_PERMISSION","REQUEST_EXACT_ALARM_PERMISSION","REQUEST_IGNORE_BATTERY_OPTIMIZATIONS","REQUEST_AUTOSTART_SETTINGS","OPEN_EXPERIMENT","OPEN_SETTINGS","SET_FULLSCREEN","SET_ORIENTATION","TEST_NOTIFICATION","SAVE_ICS","SET_WAVE","SET_AUDIO_LEVEL","RETUNE_BACKGROUND_AUDIO","GET_AUDIO_STATE","GET_MEDIA_SESSION_STATE","GET_NAV_STATE","OPEN_NOTIFICATION_SETTINGS","OPEN_ALARM_CHANNEL_SETTINGS","OPEN_DND_ACCESS_SETTINGS","SESSION_END","START_PLAY_PURCHASE","PICK_ALARM_SOUND","CHECK_PLAY_PURCHASES"]);function Be(e={}){if(e.bridge!==void 0){const o=e.bridge;return!o||typeof o.postMessage!="function"?null:{present:!0,platform:"android",version:typeof o.version=="string"&&o.version?o.version:"unknown"}}if(typeof window>"u")return null;const a=window.AndroidBridge,t=window.AndroidBridgeNative,n=a&&typeof a.postMessage=="function"?a:t;return!n||typeof n.postMessage!="function"?null:{present:!0,platform:"android",version:typeof n.version=="string"&&n.version?n.version:"unknown"}}function Xa(e,a){if(typeof e!="string"||!$a.includes(e))return{ok:!1,error:"DENIED"};if(a!=null){if(typeof a!="object"||Array.isArray(a))return{ok:!1,error:"INVALID"};try{JSON.stringify(a)}catch{return{ok:!1,error:"INVALID"}}for(const t of Object.keys(a))if(!/^[A-Za-z0-9_]+$/.test(t))return{ok:!1,error:"INVALID"}}return{ok:!0,command:e}}function Gn(e){try{if(!e||!e.ok)return null;let a=e.response;return typeof a=="string"&&(a=JSON.parse(a)),a&&typeof a=="object"&&a.data?a.data:null}catch{return null}}function Ae(e){if(!e||typeof e.getPlatformInfo!="function")return null;try{const a=e.getPlatformInfo();if(typeof a=="string")try{return JSON.parse(a)}catch{return null}return a&&typeof a=="object"?a:null}catch{return null}}const Za=300*1e3;let et=0;const J=new Map;typeof window<"u"&&!window.__vyneuralPlayPurchaseResponse&&(window.__vyneuralPlayPurchaseResponse=(e,a)=>{const t=J.get(e);if(!t)return;J.delete(e),clearTimeout(t.timer);let n=null;try{n=JSON.parse(a)}catch{n=null}if(!n){t.reject(new Error("BRIDGE_ERROR"));return}t.resolve(n)});function Un(e,a=!0){return new Promise((t,n)=>{if(typeof window>"u"){n(new Error("NOT_SUPPORTED"));return}const o=window.AndroidBridgeNative;if(!o||typeof o.postMessage!="function"){n(new Error("NOT_SUPPORTED"));return}const i=++et,r=setTimeout(()=>{J.delete(i),n(new Error("TIMEOUT"))},Za);J.set(i,{resolve:t,reject:n,timer:r});let s=null;try{s=o.postMessage(JSON.stringify({command:"START_PLAY_PURCHASE",payload:{id:i,productId:e,isSubscription:a}}))}catch{s=null}let c=null;try{c=typeof s=="string"?JSON.parse(s):s}catch{c=null}(!c||c.status!=="ACCEPTED")&&(clearTimeout(r),J.delete(i),n(new Error("BRIDGE_ERROR")))})}const at=10*1e3;let tt=0;const K=new Map;typeof window<"u"&&!window.__vyneuralCheckPurchasesResponse&&(window.__vyneuralCheckPurchasesResponse=(e,a)=>{const t=K.get(e);if(!t)return;K.delete(e),clearTimeout(t.timer);let n=null;try{n=JSON.parse(a)}catch{n=null}t.resolve(n&&typeof n=="object"?n:{found:!1})});function jn(e){return new Promise(a=>{if(typeof window>"u"){a({found:!1});return}const t=window.AndroidBridgeNative;if(!t||typeof t.postMessage!="function"){a({found:!1});return}const n=++tt,o=setTimeout(()=>{K.delete(n),a({found:!1})},at);K.set(n,{resolve:a,timer:o});let i=null;try{i=t.postMessage(JSON.stringify({command:"CHECK_PLAY_PURCHASES",payload:{id:n,productIds:e}}))}catch{i=null}let r=null;try{r=typeof i=="string"?JSON.parse(i):i}catch{r=null}(!r||r.status!=="ACCEPTED")&&(clearTimeout(o),K.delete(n),a({found:!1}))})}const nt=120*1e3;let it=0;const Y=new Map;typeof window<"u"&&!window.__vyneuralSoundPickResponse&&(window.__vyneuralSoundPickResponse=(e,a)=>{const t=Y.get(e);if(!t)return;Y.delete(e),clearTimeout(t.timer);let n=null;try{n=JSON.parse(a)}catch{n=null}t.resolve(n||{error:"BRIDGE_ERROR"})});function Wn(){return new Promise(e=>{const a=typeof window<"u"?window.AndroidBridgeNative:null;if(!a||typeof a.postMessage!="function"){e({error:"NOT_SUPPORTED"});return}const t=++it,n=setTimeout(()=>{Y.delete(t),e({error:"TIMEOUT"})},nt);Y.set(t,{resolve:e,timer:n});let o=null;try{o=a.postMessage(JSON.stringify({command:"PICK_ALARM_SOUND",payload:{id:t}}))}catch{o=null}let i=null;try{i=typeof o=="string"?JSON.parse(o):o}catch{i=null}(!i||i.status!=="ACCEPTED")&&(clearTimeout(n),Y.delete(t),e({error:"BRIDGE_ERROR"}))})}function Jn(e={}){const a=e.bridge!==void 0?e.bridge:typeof window<"u"&&(window.AndroidBridge||window.AndroidBridgeNative)||null,t=Be(e);let n=Ae(a),o=t?n?"CONNECTED":"PENDING":"UNAVAILABLE";function i(s,c){const u=Xa(s,c);if(!u.ok)return{ok:!1,error:u.error};if(!t)return{ok:!1,error:"NOT_SUPPORTED",platform:"web"};try{const d=JSON.stringify({command:s,payload:c||null}),m=a.postMessage(d);return{ok:!0,pending:!0,response:m!==void 0?m:null,platform:"android"}}catch{return o="ERROR",{ok:!1,error:"BRIDGE_ERROR",platform:"android"}}}async function r({timeoutMs:s=250}={}){if(!t)return{status:"UNAVAILABLE",platform:"web"};const c=Ae(a);if(c&&(n=c),n)return o="CONNECTED",{status:"CONNECTED",platform:"android",info:n};try{const u=i("GET_PLATFORM_CAPABILITIES");if(u.ok&&u.response&&typeof u.response=="object")return n=u.response,o="CONNECTED",{status:"CONNECTED",platform:"android",info:n}}catch{}return await new Promise(u=>setTimeout(u,s)),o=n?"CONNECTED":"UNAVAILABLE",{status:o,platform:"android",info:n||null}}return{present:!!t,info:n||null,platform:t?"android":"web",bridgeStatus:o,handshake:r,startBackgroundAudio:s=>i("START_BACKGROUND_AUDIO",s),stopBackgroundAudio:()=>i("STOP_BACKGROUND_AUDIO"),pauseBackgroundAudio:()=>i("PAUSE_BACKGROUND_AUDIO"),resumeBackgroundAudio:()=>i("RESUME_BACKGROUND_AUDIO"),retuneBackgroundAudio:s=>i("RETUNE_BACKGROUND_AUDIO",s),setWave:s=>i("SET_WAVE",typeof s=="string"?{wave:s}:null),setAudioLevel:s=>i("SET_AUDIO_LEVEL",typeof s=="object"&&s!==null?s:null),scheduleAlarm:s=>i("SCHEDULE_ALARM",s),cancelAlarm:s=>i("CANCEL_ALARM",typeof s=="string"?{alarmId:s}:null),requestNotificationPermission:()=>i("REQUEST_NOTIFICATION_PERMISSION"),requestExactAlarmPermission:()=>i("REQUEST_EXACT_ALARM_PERMISSION"),requestIgnoreBatteryOptimizations:()=>i("REQUEST_IGNORE_BATTERY_OPTIMIZATIONS"),requestAutostartSettings:()=>i("REQUEST_AUTOSTART_SETTINGS"),openNotificationSettings:()=>i("OPEN_NOTIFICATION_SETTINGS"),openAlarmChannelSettings:()=>i("OPEN_ALARM_CHANNEL_SETTINGS"),openDndAccessSettings:()=>i("OPEN_DND_ACCESS_SETTINGS"),getAudioState:()=>i("GET_AUDIO_STATE"),getMediaSessionState:()=>i("GET_MEDIA_SESSION_STATE"),getNavState:()=>i("GET_NAV_STATE"),openExperiment:s=>i("OPEN_EXPERIMENT",typeof s=="string"?{experimentId:s}:null),setFullscreen:s=>i("SET_FULLSCREEN",typeof s=="object"?s:null),setOrientation:s=>i("SET_ORIENTATION",typeof s=="object"?s:null),testNotification:()=>i("TEST_NOTIFICATION"),sessionEnd:s=>i("SESSION_END",s),saveIcs:(s,c)=>i("SAVE_ICS",{fileName:String(s||""),content:String(c||"")}),getState(){const s=Ae(a);return s&&(n=s),n&&(o="CONNECTED"),{present:this.present,platform:this.platform,bridgeStatus:o,version:a&&a.version?a.version:null,info:n,supported:{backgroundAudio:!!n&&!!n.backgroundService,exactAlarms:!!n&&!!n.exactAlarms,nativeAudio:!!n&&!!n.nativeAudio,notifications:!!n&&!!n.notifications,retuneNative:!!n&&!!n.retuneNative}}}}}let ga=null;function Q(e){ga=e||null}function Kn(){return ga}async function va(){const e=await ge("/api/v1/push/status");return Q(e),e}async function Fe(){var a;if(((a=Be())==null?void 0:a.platform)==="android")return await ot().catch(()=>{}),{configured:!1,subscribed:!1,reason:"native-push-covers-apk"};if(!("serviceWorker"in navigator)||!("PushManager"in window))return{configured:!1,subscribed:!1,reason:"unsupported"};let e;try{e=await va()}catch{return Q({supported:!0,configured:!1}),{configured:!1,subscribed:!1,reason:"backend-offline"}}if(!e.configured||!e.public_key)return Q(e),{configured:!1,subscribed:!1,reason:"backend-not-configured"};try{let t=await navigator.serviceWorker.getRegistration();if(!t)try{t=await navigator.serviceWorker.register("sw.js")}catch{}if(!t)return{configured:!0,subscribed:!1,reason:"no-service-worker"};const n=rt(e.public_key);let o=await t.pushManager.getSubscription();return o||(o=await t.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:n})),await f("/api/v1/push/subscribe",{endpoint:o.endpoint,p256dh:btoa(String.fromCharCode(...new Uint8Array(o.getKey("p256dh")))),auth:btoa(String.fromCharCode(...new Uint8Array(o.getKey("auth")))),user_agent:navigator.userAgent.slice(0,500)}),Q({...e,subscription_count:1}),{configured:!0,subscribed:!0}}catch(t){const n=String(t&&t.message||t);return{configured:!0,subscribed:!1,reason:/push service error/i.test(n)?"browser-blocked-push-service":n}}}async function ot(){if(!("serviceWorker"in navigator))return!1;try{const e=await navigator.serviceWorker.getRegistration();if(!e)return!1;const a=await e.pushManager.getSubscription();return a?(await ae("/api/v1/push/subscribe",{endpoint:a.endpoint,p256dh:"",auth:""}).catch(()=>{}),await a.unsubscribe(),Q(null),!0):!1}catch{return!1}}function rt(e){const a="=".repeat((4-e.length%4)%4),t=(e+a).replace(/-/g,"+").replace(/_/g,"/"),n=atob(t),o=new Uint8Array(n.length);for(let i=0;i<n.length;i+=1)o[i]=n.charCodeAt(i);return o}const $e="vyneural_last_sync_at",Xe="vyneural_sync_queue";function st(){try{const e=JSON.parse(localStorage.getItem(Xe)||"[]");return localStorage.removeItem(Xe),e}catch{return[]}}async function ct(e){const a=e?`?since=${encodeURIComponent(e)}`:"";return L(`/api/v1/sync${a}`)}async function ut(e){return await f("/api/v1/sync",{entities:e})}async function lt(e){const a=localStorage.getItem($e)||void 0,t=await ut(st()),n=await ct(a);return localStorage.setItem($e,new Date().toISOString()),{result:t,changes:n}}const I={OFFLINE:"OFFLINE",CONNECTING:"CONNECTING",ONLINE:"ONLINE",SYNCING:"SYNCING",SYNCED:"SYNCED",ERROR:"ERROR",AUTH_REQUIRED:"AUTH_REQUIRED"},Te=new Set;let re=typeof navigator<"u"&&navigator.onLine?I.ONLINE:I.OFFLINE;function Yn(){return re}function H(e){e!==re&&(re=e,Te.forEach(a=>{try{a(re)}catch{}}))}function Qn(e){return Te.add(e),()=>Te.delete(e)}typeof window<"u"&&(window.addEventListener("online",()=>H(I.ONLINE)),window.addEventListener("offline",()=>H(I.OFFLINE)));const dt={};function mt(){if(typeof import.meta<"u"&&dt&&"https://vyneural-backend.onrender.com")return!0;try{return!!(localStorage.getItem("vyneural_backend")==="1"||P())}catch{return!1}}async function pt(){if(!mt())return!1;H(I.SYNCING);try{let e=null;if(P()&&"serviceWorker"in navigator&&"PushManager"in window){e=await Fe();try{const a=await navigator.serviceWorker.ready;a.active&&a.active.postMessage({type:"PUSH_CONFIG",configured:!!(e&&e.configured)})}catch{}}return P()?(await lt(),H(I.SYNCED)):H(I.ONLINE),!0}catch{return H(I.ERROR),!1}}const ya=()=>ge("/api/v1/frequencies"),ft=e=>f("/api/v1/frequencies",e),ht=e=>ae(`/api/v1/frequencies/${e}`),gt=()=>ge("/api/v1/favorites"),vt=e=>f(`/api/v1/favorites/${e}`),yt=e=>ae(`/api/v1/favorites/${e}`),ba="ob-favs-v1";function bt(){try{const e=JSON.parse(localStorage.getItem(ba)||"[]");return Array.isArray(e)?e.filter(Boolean):[]}catch{return[]}}function St(e){try{localStorage.setItem(ba,JSON.stringify([...new Set(e)]))}catch{}}async function $n(e){if(!P())return null;const{stateId:a,name:t,base:n,beat:o,band:i,wave:r}=e;if(!a||!t)return null;let s;try{s=await ya()}catch{return null}let c=s.find(u=>u.config&&u.config.state_id===a);if(!c)try{c=await ft({name:String(t).slice(0,120),carrier_frequency:Number(n)||220,beat_frequency:Number(o)||10,waveform:r&&["sine","square","triangle","sawtooth"].includes(r)?r:"sine",condition:"binaural",config:{state_id:a,band:i||"",base:Number(n)||220,beat:Number(o)||10,source:"generator"}})}catch{return null}try{await vt(c.id)}catch{return null}return c.id}async function Xn(e){if(!(!P()||!e))try{const t=(await ya()).find(n=>n.config&&n.config.state_id===e);if(!t)return;try{await yt(t.id)}catch{}try{await ht(t.id)}catch{}}catch{}}async function Sa(){if(!P())return[];let e;try{e=await gt()}catch{return[]}const a=[],t=new Set(bt());return e.forEach(n=>{const o=n&&n.frequency,i=o&&o.config&&o.config.state_id;i&&!t.has(i)&&(t.add(i),a.push(i))}),a.length&&St([...t]),a}const se=/[^0-9]/g;function wt(e,a){const t=String(e??"").replace(se,"").slice(0,6).length,n=Number.isFinite(Number(a))?Math.max(0,Math.floor(Number(a))):0;return Math.min(n,t)}function At(e,a,t){if(!Array.isArray(e)||e.length===0)return-1;const n=e.findIndex(r=>a>=r.left&&a<=r.right&&t>=r.top&&t<=r.bottom);if(n>=0)return n;let o=-1,i=1/0;return e.forEach((r,s)=>{const c=(r.left+r.right)/2,u=(r.top+r.bottom)/2,d=(a-c)**2+(t-u)**2;d<i&&(o=s,i=d)}),o}function Et(e,{errorId:a}={}){if(!e||e.dataset.otpSlotsEnhanced==="true")return e;const t=e.parentNode;if(!t)return e;const n=document.createElement("div");if(n.className="otp-slots-control",n.dataset.invalid="false",t.insertBefore(n,e),n.appendChild(e),e.dataset.otpSlotsEnhanced="true",e.classList.add("otp-slots-input"),e.type="text",e.inputMode="numeric",e.autocomplete="one-time-code",e.spellcheck=!1,e.removeAttribute("maxlength"),e.removeAttribute("pattern"),e.setAttribute("aria-invalid","false"),a){const r=new Set((e.getAttribute("aria-describedby")||"").split(/\s+/).filter(Boolean));r.add(a),e.setAttribute("aria-describedby",[...r].join(" "))}const o=document.createElement("div");o.className="otp-slots",o.setAttribute("aria-hidden","true");for(let r=0;r<6;r+=1){const s=document.createElement("span");s.className="otp-slot",s.dataset.index=String(r),o.appendChild(s)}n.appendChild(o);const i=()=>{const r=o.children,s=e.value.replace(se,"").slice(0,6),c=document.activeElement===e?Math.min(e.selectionStart??s.length,5):-1;for(let u=0;u<6;u+=1)r[u].textContent=s[u]||"",r[u].classList.toggle("is-active",u===c);n.classList.toggle("is-focused",document.activeElement===e)};return e.addEventListener("input",()=>{const r=e.value,s=e.selectionStart??r.length,c=r.replace(se,"").slice(0,6);if(r!==c){const u=Math.min(r.slice(0,s).replace(se,"").length,c.length);e.value=c;try{e.setSelectionRange(u,u)}catch{}}i()}),e.addEventListener("focus",i),e.addEventListener("blur",i),e.addEventListener("click",r=>{if(r.detail!==0){const s=[...o.children].map(u=>u.getBoundingClientRect()),c=At(s,r.clientX,r.clientY);if(c>=0){const u=wt(e.value,c);try{e.setSelectionRange(u,u)}catch{}}}i()}),e.addEventListener("keyup",i),i(),e}function wa(e){e&&e.dispatchEvent(new Event("input",{bubbles:!0}))}function Ct(e,a){if(!e)return;e.setAttribute("aria-invalid",a?"true":"false");const t=e.closest(".otp-slots-control");t&&(t.dataset.invalid=a?"true":"false")}function me(e=globalThis.crypto){try{if(typeof(e==null?void 0:e.randomUUID)=="function")return e.randomUUID()}catch{}try{if(typeof(e==null?void 0:e.getRandomValues)!="function")return null;const a=e.getRandomValues(new Uint8Array(16));a[6]=a[6]&15|64,a[8]=a[8]&63|128;const t=Array.from(a,n=>n.toString(16).padStart(2,"0")).join("");return[t.slice(0,8),t.slice(8,12),t.slice(12,16),t.slice(16,20),t.slice(20)].join("-")}catch{return null}}function Zn({choice:e,noReminder:a,shownInVisit:t}){return e==="accepted"||a||t?!1:e===null||e==="rejected"}const Ge=Object.freeze(["vyneural-cookie-consent-v5","vyneural-cookie-consent-v4","vyneural-cookie-consent-v3","vyneural-cookie-consent-v2"]),ve=Ge[0],Ie="vyneural-cookie-no-reminder-v3",Pt="vyneural-cookie-prompt-visit-v5";function ye(e){try{return e.getItem(ve)==="accepted"}catch{return!1}}function ei(e,a){const t=e.getItem(ve),n=t===null?e.getItem(Ie)==="1":t==="rejected_durable",o=t==="accepted"?"accepted":t==="rejected"||t==="rejected_durable"?"rejected":null,i=t===null?Ge.slice(1).map(c=>e.getItem(c)).find(c=>c!==null):null,r=t===null&&i==="rejected"&&["vyneural-cookie-prompt-visit-v4","vyneural-cookie-prompt-visit-v3"].some(c=>a.getItem(c)==="1"),s=o==="rejected"&&a.getItem(Pt)==="1";return{choice:o,noReminder:n,shownInVisit:s||r}}function ai(e,a,t=!1){if(a!=="accepted"&&a!=="rejected")return;const n=a==="rejected"&&t;e.setItem(ve,n?"rejected_durable":a);for(const o of Ge.slice(1))e.setItem(o,a);n?e.setItem(Ie,"1"):e.removeItem(Ie)}function C(){try{const e=P().split(".")[1].replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(atob(e)).sub||null}catch{return null}}const Z="vy-measure-device",Aa=new Set(["signup_invite_shown","signup_invite_clicked","signup_viewed","signup_submitted","signup_acknowledged","login_succeeded"]),zt=new Set(["signup_hero","signup_favorites","signup_summary"]),qt=new Set(["audio_web","audio_native"]),Re="vy-measure-activity-v3",ke="vy-measure-diagnostics-v3",be=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,Tt=40,ce=1500,Ea=6048e5,V=e=>"vy-measure-v3:"+e+":queue",Ca=e=>"vy-measure-v2:"+e+":queue";let Ee=!1,B=null,F=0;function w(){try{return ye(localStorage)}catch{return!1}}function Ne(e){try{const a=JSON.parse(localStorage.getItem(e)||"[]");return Array.isArray(a)?a:[]}catch{return[]}}function Pa(){if(!w())return null;try{const e=localStorage.getItem(Z);if(e&&be.test(e))return e;const a=me();return a?(localStorage.setItem(Z,a),a):null}catch{return null}}function D(e){if(w())try{const a=JSON.parse(localStorage.getItem(ke)||"{}"),t={accepted:Number(a.accepted||0)+(e.accepted||0),invalid:Number(a.invalid||0)+(e.invalid||0),expired:Number(a.expired||0)+(e.expired||0),overflow:Number(a.overflow||0)+(e.overflow||0),accountSwitches:Number(a.accountSwitches||0)+(e.accountSwitches||0),lastStatus:e.status??a.lastStatus??null,lastAttempt:e.status==null?a.lastAttempt??null:new Date().toISOString()};localStorage.setItem(ke,JSON.stringify(t)),document.dispatchEvent(new Event("vyneural:statistics-delivery"))}catch{}}function It(e){const a=Ca(e),t=Ne(a);if(!t.length)return;const n=Ne(V(e)),o=new Set(n.map(r=>{var s;return(s=r.event)==null?void 0:s.event_id})),i=t.filter(r=>r&&be.test(r.event_id||"")&&Date.now()-Date.parse(r.at)<Ea&&!o.has(r.event_id)).map(r=>({owner:null,event:r}));localStorage.setItem(V(e),JSON.stringify([...n,...i].slice(-ce))),localStorage.removeItem(a)}function $(e){It(e);const a=Ne(V(e)),t=a.filter(o=>(o==null?void 0:o.event)&&be.test(o.event.event_id||"")&&Date.now()-Date.parse(o.event.at)<Ea),n=a.length-t.length;return n&&(localStorage.setItem(V(e),JSON.stringify(t)),D({expired:n})),t}function Ze(e,a){const t=new Set(a);localStorage.setItem(V(e),JSON.stringify($(e).filter(n=>!t.has(n.event.event_id))))}function ea(e=500){B||!w()||(B=setTimeout(()=>{B=null,q()},e))}function aa(e,a){return w()&&F===a&&localStorage.getItem(Z)===e}function Rt(e,a){const t=e==null?void 0:e.validationLocations;return!Array.isArray(t)||!t.length?[]:t.some(n=>n[0]!=="body"||!Number.isInteger(n[1])||n[1]<0||n[1]>=a)?[]:[...new Set(t.map(n=>n[1]))]}const Ce=new Set(["started","heartbeat","paused","resumed","completed","stopped"]);function ti(){let e=C(),a=null,t=!1,n=F,o=w();return(i,r,s,c,u=0)=>{const d=C();if(!w()){o=!1,e=d;return}if(!o||n!==F){o=!0,n=F,e=d,t=!0,a=me(),a&&Ce.has(i)&&(T("started",r,"",a,0),(i==="paused"||i==="stopped"||i==="completed")&&T(i,r,s,a,0));return}if(d!==e){e=d,t=!0,a=me(),D({accountSwitches:1}),a&&Ce.has(i)&&(T("started",r,"",a,0),(i==="paused"||i==="stopped"||i==="completed")&&T(i,r,s,a,0));return}t&&(!a||!Ce.has(i))||T(i,r,s,a||c,u)}}async function q(){if(Ee||!w()||!navigator.onLine)return;const e=Pa();if(!e)return;Ee=!0;const a=F;try{const t=C(),n=$(e).filter(r=>r.owner==null||r.owner===t);if(!n.length)return;const o=n[0].owner??null,i=n.filter(r=>(r.owner??null)===o).slice(0,Tt);if(o!==null&&C()!==o)return;try{const r=await Ha("/api/v1/engagement",{method:"POST",body:i.map(s=>s.event),headers:{"X-Vy-Device":e},auth:o!==null,retry:o!==null,keepalive:!0,expectedSubject:o===null?void 0:o});if(!aa(e,a))return;Ze(e,i.map(s=>s.event.event_id)),D({status:200,accepted:Number((r==null?void 0:r.accepted)||0),invalid:Math.max(0,i.length-Number((r==null?void 0:r.accepted)||0))}),$(e).some(s=>s.owner==null||s.owner===C())&&ea()}catch(r){if(!aa(e,a))return;const s=Number((r==null?void 0:r.status)||0);if(D({status:s}),s===422){const c=Rt(r,i.length);c.length&&(Ze(e,c.map(u=>i[u].event.event_id)),D({invalid:c.length}),$(e).some(u=>u.owner==null||u.owner===C())&&ea())}}}catch{}finally{Ee=!1}}function Ue(e,a){var t;try{return!Aa.has(e)||!w()||!ye(localStorage)||/(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(((t=window.location)==null?void 0:t.pathname)||"")||(e==="signup_invite_shown"||e==="signup_invite_clicked"?!zt.has(a):a!=="account")||e==="signup_invite_shown"&&document.visibilityState!=="visible"?!1:e==="login_succeeded"?!!C():!P()}catch{return!1}}function ni(){return Ue("signup_invite_shown","signup_hero")}function G(e,a="account"){return Ue(e,a)?T(e,a)===!0:!1}function za(e){var a;try{return!qt.has(e)||!w()||!ye(localStorage)||/(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(((a=window.location)==null?void 0:a.pathname)||"")?!1:!P()||!!C()}catch{return!1}}function ii(e){return za(e)?T("playback_start_failed",e)===!0:!1}function T(e,a,t="",n=null,o=0){try{if(!w()||Aa.has(e)&&(!Ue(e,a)||t!==""||n!==null||o!==0)||e==="playback_start_failed"&&(!za(a)||t!==""||n!==null||o!==0))return;const i=Pa();if(!i)return;const r=window.AndroidBridge||window.AndroidBridgeNative?"android":matchMedia("(display-mode: standalone)").matches?"pwa":"web";if(n&&!be.test(n)){D({invalid:1});return}const s=me();if(!s)return;const c={event_id:s,session:n||s,at:new Date().toISOString(),kind:e,source:a,platform:r,plan:t,seconds:Math.max(0,Math.min(86400,Math.floor(Number.isFinite(o)?o:0)))},u=$(i);return u.length>=ce&&D({overflow:u.length-ce+1}),localStorage.setItem(V(i),JSON.stringify([...u.slice(-(ce-1)),{owner:C(),event:c}])),document.dispatchEvent(new Event("vyneural:statistics-delivery")),q(),!0}catch{}}function je(){if(F++,w()){q();return}B&&(clearTimeout(B),B=null);try{const e=localStorage.getItem(Z);e&&(localStorage.removeItem(V(e)),localStorage.removeItem(Ca(e)));for(let a=(localStorage.length||0)-1;a>=0;a--){const t=localStorage.key(a);(t!=null&&t.startsWith("vy-measure-v2:")||t!=null&&t.startsWith("vy-measure-v3:"))&&localStorage.removeItem(t)}localStorage.removeItem(Z),localStorage.removeItem(ke),localStorage.removeItem(Re)}catch{}}function z(){var e;try{if(!ye(localStorage)||document.visibilityState!=="visible"||/(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(((e=window.location)==null?void 0:e.pathname)||""))return;const a=C(),t=Date.now(),n=JSON.parse(localStorage.getItem(Re)||"null");if(n&&n.owner===a&&t-n.at<3e5&&t>=n.at)return;T("activity_ping","site")&&localStorage.setItem(Re,JSON.stringify({owner:a,at:t}))}catch{}}let _e=!1;function oi(){_e||(_e=!0,document.addEventListener("vyneural:cookie-consent-changed",z),document.addEventListener("vyneural:auth",z),document.addEventListener("visibilitychange",z),window.addEventListener("focus",z),window.addEventListener("pageshow",z),setInterval(z,6e4),z())}document.addEventListener("vyneural:cookie-consent-changed",je);window.addEventListener("storage",e=>{e.key!==null&&e.key!==ve||(je(),_e&&w()&&z())});window.addEventListener("online",q);window.addEventListener("vyneural:resumed",()=>{var e;typeof((e=window.AndroidBridgeNative)==null?void 0:e.postMessage)=="function"&&(z(),q())});window.addEventListener("pagehide",q);document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&q()});setInterval(q,3e4);w()?q():je();function kt(e){const a=typeof location<"u"?location:{};return!!Be()||a.protocol==="file:"&&/^\/android_asset\/bineural\//.test(a.pathname||"")}const Le=Object.freeze([{id:"home",label:"Inicio",file:"index.html"},{id:"routine",label:"Rutina",file:"rutina.html"},{id:"profile",label:"Perfil",file:"cuenta.html"}]);function pe(e){return"./"+e}function Nt(e){var t;const a=String(e||"/").replace(/\/+$/,"").split("/").pop();return!a||a==="index"||a==="index.html"?"home":((t=Le.find(n=>a===n.file||a===n.file.replace(/\.html$/,"")))==null?void 0:t.id)||null}function _t({loggedIn:e,isAdmin:a}){return[...e&&a===!0?["admin"]:[],"permissions","faq",...e?["logout"]:[]]}const Lt=`
Home|Início|Accueil|Startseite|Home
Profile|Perfil|Profil|Profil|Profilo
Routine|Rotina|Routine|Routine|Routine
My routine|Minha rotina|Ma routine|Meine Routine|La mia routine
My account|Minha conta|Mon compte|Mein Konto|Il mio account
Account|Conta|Compte|Konto|Account
Sign in|Entrar|Se connecter|Anmelden|Accedi
Sign out|Sair|Se déconnecter|Abmelden|Esci
Create account|Criar conta|Créer un compte|Konto erstellen|Crea account
Create an account|Criar uma conta|Créer un compte|Konto erstellen|Crea un account
Register|Cadastrar-se|S’inscrire|Registrieren|Registrati
Log in|Entrar|Se connecter|Anmelden|Accedi
Email|E-mail|E-mail|E-Mail|Email
Password|Senha|Mot de passe|Passwort|Password
Name|Nome|Nom|Name|Nome
Save|Salvar|Enregistrer|Speichern|Salva
Cancel|Cancelar|Annuler|Abbrechen|Annulla
Close|Fechar|Fermer|Schließen|Chiudi
Continue|Continuar|Continuer|Weiter|Continua
Back|Voltar|Retour|Zurück|Indietro
Next|Próximo|Suivant|Weiter|Avanti
Settings|Configurações|Paramètres|Einstellungen|Impostazioni
Configure|Configurar|Configurer|Konfigurieren|Configura
Frequency|Frequência|Fréquence|Frequenz|Frequenza
Frequencies|Frequências|Fréquences|Frequenzen|Frequenze
Volume|Volume|Volume|Lautstärke|Volume
Duration|Duração|Durée|Dauer|Durata
Play|Reproduzir|Lire|Abspielen|Riproduci
Pause|Pausar|Pause|Pause|Pausa
Paused|Pausado|En pause|Pausiert|In pausa
Stop|Parar|Arrêter|Stoppen|Interrompi
Resume|Retomar|Reprendre|Fortsetzen|Riprendi
Share|Compartilhar|Partager|Teilen|Condividi
Save session|Salvar sessão|Enregistrer la séance|Sitzung speichern|Salva sessione
Repeat last|Repetir última|Répéter la dernière|Letzte wiederholen|Ripeti ultima
Free|Grátis|Gratuit|Kostenlos|Gratis
Premium|Premium|Premium|Premium|Premium
Favorites|Favoritos|Favoris|Favoriten|Preferiti
History|Histórico|Historique|Verlauf|Cronologia
Notifications|Notificações|Notifications|Benachrichtigungen|Notifiche
Permissions|Permissões|Autorisations|Berechtigungen|Autorizzazioni
About us|Sobre nós|À propos|Über uns|Chi siamo
FAQ|Perguntas frequentes|FAQ|FAQ|FAQ
Contact|Contato|Contact|Kontakt|Contatti
Help|Ajuda|Aide|Hilfe|Aiuto
Learn more|Saiba mais|En savoir plus|Mehr erfahren|Scopri di più
Download|Baixar|Télécharger|Herunterladen|Scarica
Open source|Código aberto|Code source ouvert|Open Source|Open source
Privacy|Privacidade|Confidentialité|Datenschutz|Privacy
Terms|Termos|Conditions|Bedingungen|Condizioni
Accept all|Aceitar tudo|Tout accepter|Alle akzeptieren|Accetta tutto
Reject|Recusar|Refuser|Ablehnen|Rifiuta
Statistics|Estatísticas|Statistiques|Statistiken|Statistiche
Necessary|Necessários|Nécessaires|Notwendig|Necessari
Save preferences|Salvar preferências|Enregistrer les préférences|Einstellungen speichern|Salva preferenze
Guided breathing|Respiração guiada|Respiration guidée|Geführte Atmung|Respirazione guidata
Inhale|Inspirar|Inspirer|Einatmen|Inspira
Hold|Segurar|Retenir|Halten|Trattieni
Exhale|Expirar|Expirer|Ausatmen|Espira
Rest|Descansar|Repos|Ruhe|Riposo
Balanced|Equilibrada|Équilibrée|Ausgeglichen|Equilibrata
Enabled|Ativada|Activée|Aktiviert|Attiva
Disabled|Desativada|Désactivée|Deaktiviert|Disattiva
Ready to start|Pronto para começar|Prêt à commencer|Bereit zum Start|Pronto per iniziare
Pause guide|Pausar guia|Mettre le guide en pause|Anleitung pausieren|Metti in pausa la guida
Resume guide|Retomar guia|Reprendre le guide|Anleitung fortsetzen|Riprendi la guida
Focus|Foco|Concentration|Fokus|Concentrazione
Relaxation|Relaxamento|Relaxation|Entspannung|Rilassamento
Sleep|Sono|Sommeil|Schlaf|Sonno
Meditation|Meditação|Méditation|Meditation|Meditazione
Vitality|Vitalidade|Vitalité|Vitalität|Vitalità
Study|Estudar|Étudier|Lernen|Studiare
Calm|Calma|Calme|Ruhe|Calma
Rain|Chuva|Pluie|Regen|Pioggia
Ocean|Oceano|Océan|Ozean|Oceano
Wind|Vento|Vent|Wind|Vento
Forest|Floresta|Forêt|Wald|Foresta
White noise|Ruído branco|Bruit blanc|Weißes Rauschen|Rumore bianco
Pink noise|Ruído rosa|Bruit rose|Rosa Rauschen|Rumore rosa
Brown noise|Ruído marrom|Bruit brun|Braunes Rauschen|Rumore marrone
Ambient sounds|Sons ambientes|Sons ambiants|Umgebungsgeräusche|Suoni ambientali
Waveform|Forma de onda|Forme d’onde|Wellenform|Forma d’onda
Sine|Senoidal|Sinusoïde|Sinus|Sinusoide
Triangle|Triangular|Triangle|Dreieck|Triangolare
Square|Quadrada|Carrée|Rechteck|Quadra
Sawtooth|Dente de serra|Dents de scie|Sägezahn|Dente di sega
Session name|Nome da sessão|Nom de la séance|Sitzungsname|Nome della sessione
Carrier (Hz)|Portadora (Hz)|Porteuse (Hz)|Träger (Hz)|Portante (Hz)
Beat (Hz)|Batimento (Hz)|Battement (Hz)|Schwebung (Hz)|Battimento (Hz)
Condition|Condição|Condition|Bedingung|Condizione
Duration in seconds (0 = unlimited)|Duração em segundos (0 = ilimitado)|Durée en secondes (0 = illimitée)|Dauer in Sekunden (0 = unbegrenzt)|Durata in secondi (0 = illimitata)
Ambient volume (%)|Volume ambiente (%)|Volume ambiant (%)|Umgebungslautstärke (%)|Volume ambientale (%)
Shared configuration|Configuração compartilhada|Configuration partagée|Gemeinsame Konfiguration|Configurazione condivisa
Ambient mix|Mix de ambientes|Mix ambiant|Umgebungsmix|Mix ambientale
Apply changes for everyone|Aplicar alterações para todos|Appliquer à tous|Änderungen für alle übernehmen|Applica modifiche per tutti
Changes scheduled…|Alterações agendadas…|Modifications programmées…|Änderungen geplant…|Modifiche programmate…
Saving…|Salvando…|Enregistrement…|Speichern…|Salvataggio…
Offline. Wait before editing.|Sem conexão. Aguarde para editar.|Hors ligne. Attendez avant de modifier.|Offline. Bitte vor dem Bearbeiten warten.|Offline. Attendi prima di modificare.
Changes apply to all compatible devices at the same time. Master volume stays personal.|As alterações são aplicadas simultaneamente a todos os dispositivos compatíveis. O volume principal é pessoal.|Les modifications s’appliquent simultanément à tous les appareils compatibles. Le volume principal reste personnel.|Änderungen gelten gleichzeitig für alle kompatiblen Geräte. Die Hauptlautstärke bleibt individuell.|Le modifiche si applicano simultaneamente a tutti i dispositivi compatibili. Il volume principale resta personale.
Friends|Amigos|Amis|Freunde|Amici
Add friend|Adicionar amigo|Ajouter un ami|Freund hinzufügen|Aggiungi amico
Invite by name and code|Convidar por nome e código|Inviter par nom et code|Mit Namen und Code einladen|Invita per nome e codice
Invite|Convidar|Inviter|Einladen|Invita
Join|Participar|Rejoindre|Beitreten|Partecipa
Create Jam|Criar Jam|Créer un Jam|Jam erstellen|Crea Jam
Join Jam|Entrar no Jam|Rejoindre un Jam|Jam beitreten|Partecipa al Jam
Leave Jam|Sair do Jam|Quitter le Jam|Jam verlassen|Lascia il Jam
Copy|Copiar|Copier|Kopieren|Copia
Copied|Copiado|Copié|Kopiert|Copiato
Generator|Gerador|Générateur|Generator|Generatore
Sleep, meditate and focus with sound|Durma, medite e concentre-se com som|Dormez, méditez et concentrez-vous avec le son|Schlafen, meditieren und konzentrieren mit Klang|Dormi, medita e concentrati con il suono
43 frequency states|43 estados de frequência|43 états de fréquence|43 Frequenzzustände|43 stati di frequenza
26 free presets|26 predefinições gratuitas|26 préréglages gratuits|26 kostenlose Voreinstellungen|26 preset gratuiti
On your device|No seu dispositivo|Sur votre appareil|Auf deinem Gerät|Sul tuo dispositivo
Keep listening for free|Continue ouvindo gratuitamente|Continuer à écouter gratuitement|Kostenlos weiterhören|Continua ad ascoltare gratis
Explore|Explorar|Explorer|Entdecken|Esplora
Share session|Compartilhar sessão|Partager la séance|Sitzung teilen|Condividi sessione
Repeat last session|Repetir última sessão|Répéter la dernière séance|Letzte Sitzung wiederholen|Ripeti ultima sessione
Language|Idioma|Langue|Sprache|Lingua
Automatic|Automático|Automatique|Automatisch|Automatico
Some details and legal originals remain in Spanish.|Alguns detalhes e textos legais originais permanecem em espanhol.|Certains détails et textes juridiques originaux restent en espagnol.|Einige Details und Rechtstexte bleiben auf Spanisch.|Alcuni dettagli e testi legali originali restano in spagnolo.
Gentle pulse|Pulso suave|Pulsation douce|Sanfter Puls|Battito dolce
Balance|Equilíbrio|Équilibre|Gleichgewicht|Equilibrio
Serenity|Serenidade|Sérénité|Gelassenheit|Serenità
Steady calm|Calma sustentada|Calme constant|Anhaltende Ruhe|Calma costante
Gentle wave|Onda suave|Vague douce|Sanfte Welle|Onda dolce
Quiet pause|Pausa tranquila|Pause paisible|Ruhige Pause|Pausa tranquilla
Cadence|Cadência|Cadence|Kadenz|Cadenza
Classic box|Quadrada clássica|Carrée classique|Klassische Boxatmung|Quadrata classica
Breeze|Brisa|Brise|Brise|Brezza
Flow|Fluxo|Flux|Fluss|Flusso
Tide|Maré|Marée|Gezeiten|Marea
Horizon|Horizonte|Horizon|Horizont|Orizzonte
Descent|Descida|Descente|Abstieg|Discesa
Gentle box|Quadrada suave|Carrée douce|Sanfte Boxatmung|Quadrata dolce
Follow the rising line|Siga a linha ascendente|Suivez la ligne ascendante|Folge der steigenden Linie|Segui la linea in salita
Follow the falling line|Siga a linha descendente|Suivez la ligne descendante|Folge der fallenden Linie|Segui la linea in discesa
Only hold if comfortable; breathe if needed.|Segure apenas se for confortável; respire se precisar.|Retenez uniquement si cela reste confortable ; respirez si nécessaire.|Halte nur an, wenn es angenehm ist; atme bei Bedarf.|Trattieni solo se è confortevole; respira se necessario.
Optional pause; do not force it|Pausa opcional; sem forçar|Pause facultative ; ne forcez pas|Optionale Pause; nicht erzwingen|Pausa facoltativa; non forzare
Deep sleep|Sono profundo|Sommeil profond|Tiefschlaf|Sonno profondo
Energy|Energia|Énergie|Energie|Energia
Creativity|Criatividade|Créativité|Kreativität|Creatività
Learning|Aprendizagem|Apprentissage|Lernen|Apprendimento
Schumann resonance|Ressonância Schumann|Résonance de Schumann|Schumann-Resonanz|Risonanza di Schumann
Light sleep|Sono leve|Sommeil léger|Leichter Schlaf|Sonno leggero
Depth|Profundidade|Profondeur|Tiefe|Profondità
Intuition|Intuição|Intuition|Intuition|Intuizione
Clarity|Clareza|Clarté|Klarheit|Chiarezza
Alertness|Alerta|Vigilance|Wachheit|Vigilanza
Memory|Memória|Mémoire|Gedächtnis|Memoria
Harmony|Harmonia|Harmonie|Harmonie|Armonia
Wake up|Despertar|Réveil|Aufwachen|Risveglio
Deep focus|Foco profundo|Concentration profonde|Tiefe Konzentration|Concentrazione profonda
Renewal|Renovação|Renouveau|Erneuerung|Rinnovamento
Inner silence|Silêncio interior|Silence intérieur|Innere Stille|Silenzio interiore
Clear vision|Visão clara|Vision claire|Klare Sicht|Visione chiara
Peace|Paz|Paix|Frieden|Pace
Custom|Personalizado|Personnalisé|Benutzerdefiniert|Personalizzato
Design your own frequency|Crie sua própria frequência|Créez votre propre fréquence|Gestalte deine eigene Frequenz|Crea la tua frequenza
Release|Liberação|Libération|Loslassen|Liberazione
Change|Mudança|Changement|Veränderung|Cambiamento
Transformation|Transformação|Transformation|Transformation|Trasformazione
Connection|Conexão|Connexion|Verbindung|Connessione
Expression|Expressão|Expression|Ausdruck|Espressione
Divine|Divino|Divin|Göttlich|Divino
Presence|Presença|Présence|Präsenz|Presenza
3737 Hz · Stillness|3737 Hz · Quietude|3737 Hz · Quiétude|3737 Hz · Stille|3737 Hz · Quiete
Stereo sine tones: 3737 Hz left, 3741 Hz right, 4 Hz difference. Reduced level; listen at a comfortable volume. Perceived beats and specific effects are not guaranteed.|Tons senoidais estéreo: 3737 Hz à esquerda, 3741 Hz à direita, diferença de 4 Hz. Nível reduzido; ouça em volume confortável. Não há garantia de perceber batimentos ou efeitos específicos.|Sons sinusoïdaux stéréo : 3737 Hz à gauche, 3741 Hz à droite, écart de 4 Hz. Niveau réduit ; écoutez à un volume confortable. La perception de battements et les effets spécifiques ne sont pas garantis.|Stereo-Sinustöne: 3737 Hz links, 3741 Hz rechts, 4 Hz Differenz. Reduzierter Pegel; hören Sie in angenehmer Lautstärke. Wahrgenommene Beats und spezifische Wirkungen sind nicht garantiert.|Toni sinusoidali stereo: 3737 Hz a sinistra, 3741 Hz a destra, differenza di 4 Hz. Livello ridotto; ascolta a un volume confortevole. Battimenti percepiti ed effetti specifici non sono garantiti.
Left: 3737 Hz · Right: 3741 Hz · Stereo difference: 4 Hz|Esquerda: 3737 Hz · Direita: 3741 Hz · Diferença estéreo: 4 Hz|Gauche : 3737 Hz · Droite : 3741 Hz · Écart stéréo : 4 Hz|Links: 3737 Hz · Rechts: 3741 Hz · Stereodifferenz: 4 Hz|Sinistra: 3737 Hz · Destra: 3741 Hz · Differenza stereo: 4 Hz
Stereo · 4 Hz|Estéreo · 4 Hz|Stéréo · 4 Hz|Stereo · 4 Hz|Stereo · 4 Hz
Stereo difference|Diferença estéreo|Écart stéréo|Stereodifferenz|Differenza stereo
This fixed preset is available in Premium Specials only.|Este preset fixo está disponível apenas em Especiais Premium.|Ce préréglage fixe est disponible uniquement dans Spéciaux Premium.|Dieses feste Preset ist nur in Premium-Spezial verfügbar.|Questo preset fisso è disponibile solo in Speciali Premium.
Tonal depth|Profundidade tonal|Profondeur tonale|Klangtiefe|Profondità tonale
Sound immersion|Imersão sonora|Immersion sonore|Klangimmersion|Immersione sonora
Your routine, your way|Sua rotina, do seu jeito|Votre routine, à votre façon|Deine Routine, auf deine Art|La tua routine, a modo tuo
Compare plans|Comparar planos|Comparer les offres|Tarife vergleichen|Confronta i piani
Monthly|Mensal|Mensuel|Monatlich|Mensile
Annual|Anual|Annuel|Jährlich|Annuale
Lifetime|Vitalício|À vie|Lebenslang|A vita
Payment|Pagamento|Paiement|Zahlung|Pagamento
Subscription|Assinatura|Abonnement|Abonnement|Abbonamento
Manage subscription|Gerenciar assinatura|Gérer l’abonnement|Abonnement verwalten|Gestisci abbonamento
Forgot password?|Esqueceu a senha?|Mot de passe oublié ?|Passwort vergessen?|Password dimenticata?
Confirm password|Confirmar senha|Confirmer le mot de passe|Passwort bestätigen|Conferma password
Remove|Remover|Supprimer|Entfernen|Rimuovi
Delete|Excluir|Supprimer|Löschen|Elimina
Edit|Editar|Modifier|Bearbeiten|Modifica
Loading…|Carregando…|Chargement…|Laden…|Caricamento…
Try again|Tentar novamente|Réessayer|Erneut versuchen|Riprova
Benefits|Benefícios|Bienfaits|Vorteile|Benefici
Frequently asked questions|Perguntas frequentes|Questions fréquentes|Häufig gestellte Fragen|Domande frequenti
Your routine|Sua rotina|Votre routine|Deine Routine|La tua routine
Admin panel|Painel administrativo|Panneau administrateur|Administrationsbereich|Pannello amministrativo
Open menu|Abrir menu|Ouvrir le menu|Menü öffnen|Apri menu
Close menu|Fechar menu|Fermer le menu|Menü schließen|Chiudi menu
Main navigation|Navegação principal|Navigation principale|Hauptnavigation|Navigazione principale
App navigation|Navegação do aplicativo|Navigation de l’application|App-Navigation|Navigazione dell’app
App menu|Menu do aplicativo|Menu de l’application|App-Menü|Menu dell’app
Skip to content|Pular para o conteúdo|Aller au contenu|Zum Inhalt springen|Vai al contenuto
Breadcrumbs|Trilha de navegação|Fil d’Ariane|Brotkrümelnavigation|Percorso di navigazione
Tuning frequencies|Sintonizando frequências|Réglage des fréquences|Frequenzen abstimmen|Sintonizzazione delle frequenze
Binaural beats|Batimentos binaurais|Battements binauraux|Binaurale Beats|Battiti binaurali
Get started|Começar|Commencer|Loslegen|Inizia
Get started →|Começar →|Commencer →|Loslegen →|Inizia →
Listen free →|Ouvir grátis →|Écouter gratuitement →|Kostenlos hören →|Ascolta gratis →
See benefits|Ver benefícios|Voir les bienfaits|Vorteile ansehen|Scopri i benefici
How to get started|Como começar|Comment commencer|Erste Schritte|Come iniziare
Binaural beats generated live on your device. Choose your goal, put on headphones and find a comfortable rhythm for today's practice.|Batimentos binaurais gerados em tempo real no seu dispositivo. Escolha seu objetivo, coloque fones de ouvido e encontre um ritmo confortável para a prática de hoje.|Battements binauraux générés en direct sur votre appareil. Choisissez votre objectif, mettez un casque et trouvez un rythme confortable pour votre pratique du jour.|Binaurale Beats werden live auf deinem Gerät erzeugt. Wähle dein Ziel, setze Kopfhörer auf und finde einen angenehmen Rhythmus für deine heutige Übung.|Battiti binaurali generati in tempo reale sul tuo dispositivo. Scegli il tuo obiettivo, indossa le cuffie e trova un ritmo confortevole per la pratica di oggi.
Explore binaural beats and guided breathing at your own pace. Choose your goal, put on headphones and start listening free, no account needed.|Explore batimentos binaurais e respiração guiada no seu ritmo. Escolha seu objetivo, coloque fones e ouça grátis, sem conta.|Explorez les battements binauraux et la respiration guidée à votre rythme. Choisissez votre objectif, mettez un casque et écoutez gratuitement, sans compte.|Entdecke binaurale Beats und geführte Atmung in deinem Tempo. Wähle dein Ziel, setze Kopfhörer auf und höre kostenlos, ohne Konto.|Esplora i battiti binaurali e la respirazione guidata al tuo ritmo. Scegli il tuo obiettivo, indossa le cuffie e ascolta gratis, senza account.
Forgot your password?|Esqueceu sua senha?|Mot de passe oublié ?|Passwort vergessen?|Hai dimenticato la password?
Sign in / Create account|Entrar / Criar conta|Se connecter / Créer un compte|Anmelden / Konto erstellen|Accedi / Crea account
Organize your week.|Organize sua semana.|Organisez votre semaine.|Organisiere deine Woche.|Organizza la tua settimana.
Try a free session|Experimente uma sessão grátis|Essayer une séance gratuite|Kostenlose Sitzung ausprobieren|Prova una sessione gratuita
Compare what Premium includes|Compare o que Premium inclui|Comparer les avantages Premium|Premium-Leistungen vergleichen|Confronta i vantaggi Premium
Follow a comfortable rhythm. You can skip holds; stop if you feel dizzy or uncomfortable.|Siga um ritmo confortável. Você pode pular as pausas; pare se sentir tontura ou desconforto.|Suivez un rythme confortable. Vous pouvez ignorer les pauses ; arrêtez en cas de vertige ou d’inconfort.|Folge einem angenehmen Rhythmus. Du kannst Haltephasen überspringen; höre bei Schwindel oder Unwohlsein auf.|Segui un ritmo confortevole. Puoi saltare le pause; fermati in caso di vertigini o fastidio.
Follow your own pace, without forcing.|Siga seu próprio ritmo, sem forçar.|Suivez votre rythme, sans forcer.|Folge deinem eigenen Rhythmus, ohne Zwang.|Segui il tuo ritmo, senza forzare.
Accept|Aceitar|Accepter|Akzeptieren|Accetta
Decline|Recusar|Refuser|Ablehnen|Rifiuta
Your Jam ID|Seu ID de Jam|Votre identifiant Jam|Deine Jam-ID|Il tuo ID Jam
Jam name and code|Nome e código Jam|Nom et code Jam|Jam-Name und Code|Nome e codice Jam
Send request|Enviar solicitação|Envoyer une demande|Anfrage senden|Invia richiesta
Block|Bloquear|Bloquer|Blockieren|Blocca
Refresh list|Atualizar lista|Actualiser la liste|Liste aktualisieren|Aggiorna elenco
My friends|Meus amigos|Mes amis|Meine Freunde|I miei amici
Incoming requests|Solicitações recebidas|Demandes reçues|Eingehende Anfragen|Richieste ricevute
Outgoing requests|Solicitações enviadas|Demandes envoyées|Gesendete Anfragen|Richieste inviate
Blocked accounts|Contas bloqueadas|Comptes bloqués|Blockierte Konten|Account bloccati
ID copied.|ID copiado.|Identifiant copié.|ID kopiert.|ID copiato.
Could not copy automatically.|Não foi possível copiar automaticamente.|Impossible de copier automatiquement.|Automatisches Kopieren nicht möglich.|Impossibile copiare automaticamente.
Nothing here yet.|Nada por aqui ainda.|Rien pour le moment.|Noch nichts vorhanden.|Ancora niente.
Loading.|Carregando.|Chargement.|Laden.|Caricamento.
Could not load Friends. Try again.|Não foi possível carregar amigos. Tente novamente.|Impossible de charger les amis. Réessayez.|Freunde konnten nicht geladen werden. Erneut versuchen.|Impossibile caricare gli amici. Riprova.
Request accepted.|Solicitação aceita.|Demande acceptée.|Anfrage angenommen.|Richiesta accettata.
Request sent.|Solicitação enviada.|Demande envoyée.|Anfrage gesendet.|Richiesta inviata.
Relationship removed.|Relação removida.|Relation supprimée.|Beziehung entfernt.|Relazione rimossa.
Request declined.|Solicitação recusada.|Demande refusée.|Anfrage abgelehnt.|Richiesta rifiutata.
Request cancelled.|Solicitação cancelada.|Demande annulée.|Anfrage storniert.|Richiesta annullata.
Account blocked.|Conta bloqueada.|Compte bloqué.|Konto blockiert.|Account bloccato.
Account unblocked.|Conta desbloqueada.|Compte débloqué.|Konto entsperrt.|Account sbloccato.
Cancel request|Cancelar solicitação|Annuler la demande|Anfrage stornieren|Annulla richiesta
Remove friend|Remover amigo|Supprimer un ami|Freund entfernen|Rimuovi amico
Unblock|Desbloquear|Débloquer|Entsperren|Sblocca
Block this account?|Bloquear esta conta?|Bloquer ce compte ?|Dieses Konto blockieren?|Bloccare questo account?
Remove this friend?|Remover esse amigo?|Supprimer cet ami ?|Diesen Freund entfernen?|Rimuovere questo amico?
Too many attempts. Wait a minute.|Muitas tentativas. Aguarde um minuto.|Trop de tentatives. Attendez une minute.|Zu viele Versuche. Warte eine Minute.|Troppi tentativi. Attendi un minuto.
Your session expired. Sign in again.|Sua sessão expirou. Entre novamente.|Votre session a expiré. Reconnectez-vous.|Deine Sitzung ist abgelaufen. Melde dich erneut an.|La sessione è scaduta. Accedi di nuovo.
Add someone using their Jam ID. You become friends only if the other person accepts.|Adicione alguém com seu ID de Jam. A amizade só é criada se a outra pessoa aceitar.|Ajoutez quelqu’un avec son identifiant Jam. Vous devenez amis seulement si cette personne accepte.|Füge jemanden mit der Jam-ID hinzu. Ihr werdet erst Freunde, wenn die andere Person annimmt.|Aggiungi qualcuno tramite il suo ID Jam. Diventate amici solo se l’altra persona accetta.
Share only this name and code; you do not need to share your email.|Compartilhe apenas este nome e código; não é necessário compartilhar seu e-mail.|Partagez uniquement ce nom et ce code ; vous n’avez pas besoin de partager votre e-mail.|Teile nur diesen Namen und Code; deine E-Mail-Adresse ist nicht nötig.|Condividi solo questo nome e codice; non devi condividere la tua email.
Frequency 1 ·|Frequência 1 ·|Fréquence 1 ·|Frequenz 1 ·|Frequenza 1 ·
Frequency 2 ·|Frequência 2 ·|Fréquence 2 ·|Frequenz 2 ·|Frequenza 2 ·
Brain · beat|Cérebro · batimento|Cerveau · battement|Gehirn · Schwebung|Cervello · battimento
We use essential storage and, if you accept, usage statistics to improve Vyneural.|Usamos armazenamento essencial e, se você aceitar, estatísticas de uso para melhorar o Vyneural.|Nous utilisons un stockage essentiel et, si vous acceptez, des statistiques d’usage pour améliorer Vyneural.|Wir nutzen notwendigen Speicher und mit deiner Zustimmung Nutzungsstatistiken, um Vyneural zu verbessern.|Usiamo la memorizzazione essenziale e, se accetti, statistiche d’uso per migliorare Vyneural.
Privacy and cookies notice|Aviso de privacidade e cookies|Avis de confidentialité et cookies|Datenschutz- und Cookie-Hinweis|Informativa sulla privacy e sui cookie
Privacy policy|Política de privacidade|Politique de confidentialité|Datenschutzerklärung|Informativa sulla privacy
Accept statistics|Aceitar estatísticas|Accepter les statistiques|Statistiken akzeptieren|Accetta statistiche
Essential only for this visit|Só o essencial nesta visita|L’essentiel pour cette visite|Nur notwendige für diesen Besuch|Solo essenziali per questa visita
Do not ask again|Não perguntar novamente|Ne plus demander|Nicht mehr fragen|Non chiedere più
Manage cookies|Gerenciar cookies|Gérer les cookies|Cookies verwalten|Gestisci cookie
How has your experience with Vyneural been?|Como tem sido sua experiência com o Vyneural?|Comment se passe votre expérience avec Vyneural ?|Wie war deine Erfahrung mit Vyneural?|Com’è stata la tua esperienza con Vyneural?
Your feedback, positive or critical, helps us improve. It is completely optional.|Sua opinião, positiva ou crítica, nos ajuda a melhorar. É totalmente opcional.|Votre avis, positif ou critique, nous aide à nous améliorer. Il est entièrement facultatif.|Dein Feedback, positiv oder kritisch, hilft uns, besser zu werden. Es ist vollkommen freiwillig.|La tua opinione, positiva o critica, ci aiuta a migliorare. È del tutto facoltativa.
Write a review on Vyneural|Escrever uma avaliação no Vyneural|Écrire un avis sur Vyneural|Bewertung auf Vyneural schreiben|Scrivi una recensione su Vyneural
Review on Google Play ↗|Avaliar no Google Play ↗|Donner un avis sur Google Play ↗|Auf Google Play bewerten ↗|Recensisci su Google Play ↗
Not now|Agora não|Pas maintenant|Jetzt nicht|Non ora
Your rating|Sua avaliação|Votre note|Deine Bewertung|La tua valutazione
Review for the website|Avaliação para o site|Avis pour le site|Bewertung für die Website|Recensione per il sito
I agree to publish my rating and review on Vyneural with my public account name (if I have no display name or username, the part of my email before @).|Concordo em publicar minha avaliação e comentário no Vyneural com o nome público da minha conta (se não tiver nome de perfil nem nome de usuário, a parte do meu e-mail antes de @).|J’accepte la publication de ma note et de mon avis sur Vyneural avec le nom public de mon compte (si je n’ai ni nom de profil ni nom d’utilisateur, la partie de mon e-mail avant @).|Ich stimme zu, meine Bewertung und Rezension auf Vyneural zusammen mit meinem öffentlichen Kontonamen zu veröffentlichen (falls kein Profil- oder Benutzername vorhanden ist, der Teil meiner E-Mail-Adresse vor @).|Acconsento a pubblicare la mia valutazione e recensione su Vyneural con il nome pubblico del mio account (se non ho né nome del profilo né nome utente, la parte della mia email prima di @).
Publish on Vyneural|Publicar no Vyneural|Publier sur Vyneural|Auf Vyneural veröffentlichen|Pubblica su Vyneural
Publishing on the website requires an account with a verified email. You can review on Google Play without using this form.|Publicar no site exige uma conta com e-mail verificado. Você pode avaliar no Google Play sem usar este formulário.|La publication sur le site nécessite un compte avec un e-mail vérifié. Vous pouvez donner un avis sur Google Play sans utiliser ce formulaire.|Zum Veröffentlichen auf der Website ist ein Konto mit bestätigter E-Mail erforderlich. Du kannst Google Play ohne dieses Formular bewerten.|Per pubblicare sul sito serve un account con email verificata. Puoi recensire su Google Play senza usare questo modulo.
This review is used only if you choose to publish it on Vyneural. Google Play opens its own listing and you decide what to share there.|Este comentário só é utilizado se você optar por publicá-lo no Vyneural. O Google Play abre sua própria página e você decide o que compartilhar lá.|Cet avis est utilisé uniquement si vous choisissez de le publier sur Vyneural. Google Play ouvre sa propre fiche et vous décidez quoi y partager.|Die Rezension wird nur verwendet, wenn du sie auf Vyneural veröffentlichen möchtest. Google Play öffnet seinen eigenen Eintrag; du entscheidest, was du dort teilst.|Questa recensione viene utilizzata solo se scegli di pubblicarla su Vyneural. Google Play apre la propria scheda e decidi tu cosa condividere lì.
Thank you for your feedback. It has been published on Vyneural.|Obrigado pela sua opinião. Ela foi publicada no Vyneural.|Merci pour votre avis. Il a été publié sur Vyneural.|Danke für dein Feedback. Es wurde auf Vyneural veröffentlicht.|Grazie per la tua opinione. È stata pubblicata su Vyneural.
We could not confirm publication. Check the reviews before trying again.|Não foi possível confirmar a publicação. Verifique as avaliações antes de tentar novamente.|Nous n’avons pas pu confirmer la publication. Vérifiez les avis avant de réessayer.|Die Veröffentlichung konnte nicht bestätigt werden. Prüfe die Rezensionen vor einem weiteren Versuch.|Non abbiamo potuto confermare la pubblicazione. Controlla le recensioni prima di riprovare.
Choose 1 to 5 stars, write 3 to 1000 characters and confirm public publication.|Escolha de 1 a 5 estrelas, escreva de 3 a 1000 caracteres e confirme a publicação pública.|Choisissez de 1 à 5 étoiles, écrivez de 3 à 1000 caractères et confirmez la publication publique.|Wähle 1 bis 5 Sterne, schreibe 3 bis 1000 Zeichen und bestätige die öffentliche Veröffentlichung.|Scegli da 1 a 5 stelle, scrivi da 3 a 1000 caratteri e conferma la pubblicazione pubblica.
Select a friend|Selecione um amigo|Sélectionner un ami|Freund auswählen|Seleziona un amico
Your ID:|Seu ID:|Votre identifiant :|Deine ID:|Il tuo ID:
Invite friend|Convidar amigo|Inviter un ami|Freund einladen|Invita amico
Refresh|Atualizar|Actualiser|Aktualisieren|Aggiorna
Add by name and code|Adicionar por nome e código|Ajouter par nom et code|Mit Namen und Code hinzufügen|Aggiungi con nome e codice
Manage requests in Profile. Only accepted friends appear in this list.|Gerencie solicitações no Perfil. Só amigos aceitos aparecem nesta lista.|Gérez les demandes dans le profil. Seuls les amis acceptés figurent dans cette liste.|Verwalte Anfragen im Profil. Nur bestätigte Freunde erscheinen in dieser Liste.|Gestisci le richieste nel profilo. Solo gli amici accettati appaiono in questo elenco.
Loading friends…|Carregando amigos…|Chargement des amis…|Freunde werden geladen…|Caricamento amici…
You have no accepted friends yet.|Você ainda não tem amigos aceitos.|Vous n’avez pas encore d’amis acceptés.|Du hast noch keine bestätigten Freunde.|Non hai ancora amici accettati.
Could not load friends. Refresh to retry.|Não foi possível carregar os amigos. Atualize para tentar novamente.|Impossible de charger les amis. Actualisez pour réessayer.|Freunde konnten nicht geladen werden. Aktualisiere, um es erneut zu versuchen.|Impossibile caricare gli amici. Aggiorna per riprovare.
Could not copy.|Não foi possível copiar.|Impossible de copier.|Kopieren nicht möglich.|Impossibile copiare.
Enter a full name and code.|Insira nome e código completos.|Saisissez un nom et un code complets.|Gib den vollständigen Namen und Code ein.|Inserisci nome e codice completi.
Invitation sent to|Convite enviado para|Invitation envoyée à|Einladung gesendet an|Invito inviato a
Combined frequency must not exceed 20000 Hz.|A frequência combinada não pode exceder 20000 Hz.|La fréquence combinée ne doit pas dépasser 20000 Hz.|Die kombinierte Frequenz darf 20000 Hz nicht überschreiten.|La frequenza combinata non deve superare 20000 Hz.
Binaural|Binaural|Binaural|Binaural|Binaurale
Pure tone|Tom puro|Son pur|Reinton|Tono puro
Noise|Ruído|Bruit|Rauschen|Rumore
Amplitude modulation|Modulação de amplitude|Modulation d’amplitude|Amplitudenmodulation|Modulazione di ampiezza
No stimulus|Sem estímulo|Sans stimulus|Kein Reiz|Nessuno stimolo
River|Rio|Rivière|Fluss|Fiume
Birds|Pássaros|Oiseaux|Vögel|Uccelli
Fire|Fogo|Feu|Feuer|Fuoco
Participant limit (including host)|Limite de participantes (incluindo anfitrião)|Limite de participants (hôte compris)|Teilnehmerlimit (einschließlich Host)|Limite partecipanti (host incluso)
Save limit|Salvar limite|Enregistrer la limite|Limit speichern|Salva limite
Start Jam with this session|Iniciar Jam com esta sessão|Démarrer un Jam avec cette séance|Jam mit dieser Sitzung starten|Avvia Jam con questa sessione
Invitations|Convites|Invitations|Einladungen|Inviti
Name and code|Nome e código|Nom et code|Name und Code|Nome e codice
Guests|Convidados|Invités|Gäste|Ospiti
Play Jam|Reproduzir Jam|Lire le Jam|Jam abspielen|Riproduci Jam
Pause Jam|Pausar Jam|Mettre le Jam en pause|Jam pausieren|Metti in pausa Jam
Disconnect this device|Desconectar este dispositivo|Déconnecter cet appareil|Dieses Gerät trennen|Disconnetti questo dispositivo
End Jam for everyone|Encerrar Jam para todos|Terminer le Jam pour tous|Jam für alle beenden|Termina Jam per tutti
Open my Jam|Abrir meu Jam|Ouvrir mon Jam|Mein Jam öffnen|Apri il mio Jam
Session invitations|Convites de sessão|Invitations aux séances|Sitzungseinladungen|Inviti alle sessioni
Invite someone to listen to this session with you.|Convide alguém para ouvir esta sessão com você.|Invitez quelqu’un à écouter cette séance avec vous.|Lade jemanden ein, diese Sitzung mit dir anzuhören.|Invita qualcuno ad ascoltare questa sessione con te.
You are the host|Você é o anfitrião|Vous êtes l’hôte|Du bist Host|Sei l’host
Host:|Anfitrião:|Hôte :|Host:|Host:
Participant|Participante|Participant|Teilnehmer|Partecipante
Essential only this visit|Só o essencial nesta visita|L’essentiel pour cette visite|Nur notwendige für diesen Besuch|Solo essenziali per questa visita
`,qa=e=>String(e??"").replace(/\s+/g," ").trim(),ue=new Map(Lt.split(`
`).map(e=>e.trim()).filter(Boolean).map(e=>{const[a,t,n,o,i]=e.split("|");return[qa(a),{pt:t,fr:n,de:o,it:i}]}));ue.size;function xt(e,a){var o;if(typeof e!="string")return;const t=qa(e);let n=(o=ue.get(t))==null?void 0:o[a];if(!n){const i=t.match(/^(\d+ Hz · )(.+)$/u);i&&ue.has(i[2])&&(n=i[1]+ue.get(i[2])[a])}if(n)return e.match(/^\s*/)[0]+n+e.match(/\s*$/)[0]}const We="vyneural-ui-language-v1",Mt=Object.freeze(["es","en","pt","fr","de","it"]),Ta=e=>{const a=typeof e=="string"?e.trim().toLowerCase().replace(/_/g,"-").split("-")[0]:"";return Mt.includes(a)?a:null};function Ia(e=typeof navigator<"u"?navigator:{}){for(const a of[...Array.isArray(e.languages)?e.languages:[],e.language]){const t=Ta(a);if(t)return t}return"es"}const Je=e=>Ta(e)||"auto";function Ra(){try{return Je(localStorage.getItem(We))}catch{return"auto"}}let W=Ra(),U=W==="auto"?Ia():W;const xe=new Set;function fe(){return U}function Dt(){return W}function ka(e,a,t=U,n){return t==="es"?e:t==="en"?a??e:(n==null?void 0:n[t])??xt(a,t)??e}function S(e,a,t){return ka(e,a,U,t)}function Se(e){return xe.add(e),()=>xe.delete(e)}function Me(e){const a=Je(e),t=a==="auto"?Ia():a;if(!(t===U&&a===W)){W=a,U=t;for(const n of xe)try{n(U)}catch(o){console.error("Language update failed",o)}}}function Ot(e){const a=Je(e);try{localStorage.setItem(We,a)}catch{}Me(a)}typeof window<"u"&&(window.addEventListener("storage",e=>{(e.key===We||e.key===null)&&Me(Ra())}),window.addEventListener("languagechange",()=>{W==="auto"&&Me("auto")}));const Vt=`El origen|The beginning
Ayuda|Help
Estudio|Study
Guía|Guide
El efecto binaural|The binaural effect
Son una|They are a
Ir al generador|Go to the generator
Foco profundo|Deep focus
Energía|Energy
Vitalidad|Vitality
Limitado por el navegador|Limited by the browser
No garantizado|Not guaranteed
Alarmas exactas|Exact alarms
Transparencia|Transparency
página de cuenta|account page
Verificado|Verified
Android no permite que las apps escriban en la app de Reloj. La hora la dispara el sistema y|Android does not allow apps to write to the Clock app. The system triggers the time and
¿Necesito audífonos para que funcione?|Do I need headphones for it to work?
Sí, es imprescindible. El efecto binaural se produce cuando cada oído recibe una sola frecuencia ligeramente distinta. Sin audífonos estéreo, ambos oídos escuchan la mezcla y el efecto desaparece.|Yes, they are essential. The binaural effect occurs when each ear receives a single, slightly different frequency. Without stereo headphones, both ears hear the mixture and the effect disappears.
¿Qué es la portadora y qué es el ritmo?|What are the carrier and the beat?
La portadora es la frecuencia base que suena en ambos oídos (define el tono). El ritmo (o latido) es la diferencia entre lo que oye cada oído: 10 Hz de ritmo con portadora 220 Hz significa 220 Hz en un oído y 230 Hz en el otro. El efecto binaural depende solo del ritmo; la portadora cambia el timbre.|The carrier is the base frequency that plays in both ears (it defines the tone). The rhythm (or beat) is the difference between what each ear hears: a 10 Hz beat with a 220 Hz carrier means 220 Hz in one ear and 230 Hz in the other. The binaural effect depends only on the beat; the carrier changes the timbre.
¿Para qué sirve crear una cuenta?|What is the benefit of creating an account?
Con una cuenta, tus favoritos, frecuencias personalizadas, alarmas, itinerarios y el estado de las notificaciones viven en la nube y viajan entre web, PWA y APK. Es opcional y gratuita: sin cuenta, todo sigue funcionando local.|With an account, your favorites, custom frequencies, alarms, itineraries and notification status live in the cloud and move between the web, PWA and APK. It is optional and free: everything still works locally without an account.
¿Por qué me piden confirmar el correo al registrarme?|Why am I asked to confirm my email when registering?
Para proteger tu cuenta: si olvidás la contraseña, el correo confirmado es la vía segura para recuperarla. Te llega un enlace de confirmación (revisá el spam). Podés reenviarlo desde tu página de cuenta.|To protect your account: if you forget your password, a confirmed email is the secure way to recover it. You receive a confirmation link (check your spam folder). You can resend it from your account page.
Olvidé mi contraseña, ¿cómo la recupero?|I forgot my password. How do I recover it?
En el modal de inicio de sesión tocá “¿Olvidaste tu contraseña?”. Te enviamos un enlace válido por 30 minutos para crear una nueva. Al restablecerla, cerramos la sesión en todos tus dispositivos por seguridad.|In the sign-in dialog, tap “Forgot your password?”. We send you a link valid for 30 minutes to create a new one. When it is reset, you are signed out of all your devices for security.
Cambié mi contraseña y me cerró la sesión en otros dispositivos. ¿Por qué?|I changed my password and was signed out on other devices. Why?
Es una medida de seguridad: al cambiar la contraseña (o restablecerla), invalidamos las sesiones antiguas para que solo los dispositivos donde vuelvas a iniciar sesión con la nueva clave accedan a tu cuenta.|It is a security measure: when you change or reset your password, we invalidate old sessions so that only devices where you sign in again with the new password can access your account.
¿Qué diferencia hay entre una alarma y un itinerario?|What is the difference between an alarm and an itinerary?
Una alarma es un recordatorio a una hora concreta (una vez o con repetición). Un itinerario es una secuencia planificada: una lista de frecuencias con su duración, en orden. En tu página de cuenta, cada itinerario tiene una vista de horario con sus pasos y sus alarmas.|An alarm is a reminder at a specific time (once or recurring). An itinerary is a planned sequence: an ordered list of frequencies with their durations. On your account page, each itinerary has a schedule view with its steps and alarms.
¿Las alarmas suenan solas en la web?|Do alarms go off automatically on the web?
En la web/PWA, la alarma es un dato sincronizado: la ejecución depende del cliente (notificación local cuando la pestaña o la PWA está activa). La APK es la única que garantiza avisos con la app cerrada y pantalla bloqueada.|On the web/PWA, the alarm is synchronized data: execution depends on the client (local notification when a tab or the PWA is active). Only the APK guarantees notifications with the app closed and the screen locked.
¿Cómo funcionan las notificaciones push?|How do push notifications work?
Con sesión iniciada podés activar push desde tu página de cuenta. El servidor guarda la suscripción de tu dispositivo y te avisa aunque cierres la pestaña (requiere HTTPS; en localhost funciona igual). Un aviso push nunca reproduce audio solo: vos decidís con un gesto.|After signing in, you can enable push from your account page. The server stores your device's subscription and notifies you even if you close the tab (HTTPS required; localhost works too). A push notification never plays audio on its own: you decide with a gesture.
¿Por qué no me llegan las notificaciones?|Why am I not receiving notifications?
Revisá: (1) que el dispositivo esté suscrito en tu página de cuenta (dice “este dispositivo ya está suscrito”), (2) que el navegador no tenga bloqueado el permiso de notificaciones, y (3) que estés en un contexto seguro (HTTPS o localhost).|Check: (1) that your device is subscribed on your account page (it says “this device is already subscribed”), (2) that the browser has not blocked notification permission, and (3) that you are in a secure context (HTTPS or localhost).
¿Qué es un itinerario sin pasos?|What is an itinerary with no steps?
Un itinerario puede existir solo como ancla de horario: sin pasos, funciona como un aviso de “arrancá tu sesión” a la hora que definas. Con pasos, además muestra la secuencia completa con sus duraciones.|An itinerary can exist only as a schedule anchor: without steps, it works as a “start your session” reminder at your selected time. With steps, it also displays the complete sequence with its durations.
¿En qué se diferencia la APK de la web?|How does the APK differ from the website?
La cuenta, los favoritos y la sincronización son idénticos en todas las plataformas. La APK suma lo que la web no puede garantizar: audio nativo en segundo plano y con pantalla bloqueada, controles en la pantalla de bloqueo, alarmas exactas con la app cerrada y recuperación ante cierres forzados. Funciona sin internet.|Accounts, favorites and synchronization are identical on every platform. The APK adds what the website cannot guarantee: native background and lock-screen audio, lock-screen controls, exact alarms with the app closed and recovery after forced shutdowns. It works offline.
¿Las alarmas de la APK aparecen en la app de Reloj del teléfono?|Do APK alarms appear in the phone's Clock app?
No. Android no permite que las apps escriban en la app de Reloj. La hora la dispara el sistema y Vyneural muestra su propia notificación a esa hora.|No. Android does not allow apps to write to the Clock app. The system triggers the time and Vyneural displays its own notification at that time.
Mi teléfono (Xiaomi, Huawei, Samsung) no me avisa. ¿Qué hago?|My phone (Xiaomi, Huawei, Samsung) does not notify me. What should I do?
Si cerrás la app con “Eliminar” desde recientes o la forzás a detener, Android congela sus alarmas. Es una limitación de los fabricantes, no de la app: no fuerces el cierre y desactivá la optimización agresiva de batería para Vyneural si la ofrece tu teléfono.|If you close the app with “Remove” from recent apps or force it to stop, Android freezes its alarms. This is a manufacturer limitation, not an app limitation: do not force it to close and disable aggressive battery optimization for Vyneural if your phone offers it.
La alarma llega pero sin sonido ni vibración (Honor/Magic OS y otros)|The alarm arrives without sound or vibration (Honor/Magic OS and others)
En algunos teléfonos (confirmado en Honor/Magic OS) Android baja la importancia del canal de alarma apenas concedés el permiso de notificaciones, sin que hayas descartado ninguna — es distinto al caso de cierre forzado de arriba. Si la app te muestra un aviso de “Las alarmas están silenciadas”, tocalo para ir directo al arreglo. Si no lo ves: abrí Ajustes del sistema → Apps → Vyneural → Notificaciones → canal “Alarmas Vyneural” → subí la Importancia a Urgente o Alta, y de paso desactivá la optimización de batería para Vyneural. Esto también puede pasar en Xiaomi (MIUI), Oppo (ColorOS) y OnePlus (OxygenOS).|On some phones (confirmed on Honor/Magic OS), Android reduces the alarm channel importance as soon as you grant notification permission, even if you have not dismissed any notifications — this is different from the forced shutdown case above. If the app shows an “Alarms are muted” notice, tap it to go directly to the fix. If not, open System Settings → Apps → Vyneural → Notifications → the “Vyneural Alarms” channel → raise Importance to Urgent or High, and disable battery optimization for Vyneural. This may also happen on Xiaomi (MIUI), Oppo (ColorOS) and OnePlus (OxygenOS).
Vyneural me avisa que un permiso quedó desactivado. ¿Qué significa?|Vyneural tells me that a permission has been disabled. What does this mean?
La app revisa, cada vez que abrís cualquier página, que los permisos que ya habías concedido sigan intactos — a veces el sistema (o el propio fabricante) se los saca solo, sin que hagas nada. El aviso puede ser por notificaciones revocadas, No Molestar sin permitir la alarma, canal en importancia baja (ver pregunta de arriba), alarmas exactas desautorizadas o la optimización de batería reactivada. Tocá “Arreglarlo” en el aviso para ir directo a la pantalla del sistema que lo resuelve; si lo cerrás, vuelve a aparecer a las 24 horas si el problema sigue.|Every time you open any page, the app checks that previously granted permissions are still intact — sometimes the system (or manufacturer) removes them without any action on your part. The notice may indicate revoked notifications, Do Not Disturb blocking the alarm, low channel importance (see the question above), revoked exact alarms or battery optimization being reactivated. Tap “Fix it” in the notice to go directly to the system screen where you can resolve it; if you dismiss it, the notice returns after 24 hours if the problem persists.
delta|delta
Las ondas|The waves
theta|theta
alfa|alpha
beta|beta
gamma|gamma
La|The
963 Hz|963 Hz
sonidos de ambiente|ambient sounds
Vyneural|Vyneural
gratuita|free
Web Audio API|Web Audio API
Vyneural Premium|Vyneural Premium
@vyneural.cl|@vyneural.cl
Ritmos binaurales en tiempo real y visualizadores reactivos. Tu espacio de meditación instantánea. Sin registro, 100% online y gratis.|Real-time binaural beats and responsive visualizers. Your instant meditation space. No registration, 100% online and free.
Solfeggio|Solfeggio
portadora|carrier
ritmo binaural|binaural beat
o|or
Relajación|Relaxation
210 Hz|210 Hz
216 Hz|216 Hz
Rango|Range
Delta|Delta
0,5 – 4 Hz|0.5 – 4 Hz
Theta|Theta
4 – 8 Hz|4 – 8 Hz
8 – 13 Hz|8 – 13 Hz
Beta|Beta
13 – 30 Hz|13 – 30 Hz
Gamma|Gamma
30 – 50 Hz|30 – 50 Hz
resonancia de Schumann|Schumann resonance
latido|beat
528 Hz|528 Hz
y|and
136,1 Hz|136.1 Hz
La afinación de referencia de Vyneural es|Vyneural's reference tuning is
A = 432 Hz|A = 432 Hz
Elige|Choose
Capacidad|Capability
Web / PWA|Web / PWA
APK Android|Android APK
github.com/matias1812/vyneural.cl|github.com/matias1812/vyneural.cl
Disponible|Available
En vivo|Live
Notificaciones push|Push notifications
APK|APK
AlarmManager|AlarmManager
Vyneural muestra su propia notificación|Vyneural displays its own notification
a esa hora.|at that time.
alarmas exactas|exact alarms
Página|Page
Cerrar|Close
Límite de participantes (incluido el anfitrión)|Participant limit (including host)
Guardar límite|Save limit
Iniciar Jam con esta sesión|Start Jam with this session
Invitaciones|Invitations
Nombre y código|Name and code
Invitados|Guests
Reproducir Jam|Play Jam
Desconectar este dispositivo|Disconnect this device
Finalizar Jam para todos|End Jam for everyone
Usamos almacenamiento esencial y, si aceptas, estadísticas de uso para mejorar Vyneural.|We use essential storage and, if you accept, usage statistics to improve Vyneural.
Generador|Generator
Beneficios|Benefits
Sobre nosotros|About us
Privacidad|Privacy
Código abierto|Open source
Preguntas frecuentes|Frequently asked questions
Inicio|Home
Mi cuenta|My account
Tu rutina|Your routine
Rutina|Routine
Perfil|Profile
Android|Android
Permisos|Permissions
Panel de admin|Admin panel
Abrir menú|Open menu
Cerrar menú|Close menu
Navegación principal|Main navigation
Navegación de la aplicación|App navigation
Menú de la aplicación|App menu
Saltar al contenido|Skip to content
Migajas de pan|Breadcrumbs
Sintonizando frecuencias|Tuning frequencies
Ondas binaurales|Binaural beats
Gratis|Free
Duerme, medita y concéntrate con el sonido|Sleep, meditate and focus with sound
Ondas binaurales generadas en tiempo real en tu dispositivo. Elige tu objetivo, ponte audífonos y encuentra un ritmo cómodo para tu práctica de hoy.|Binaural beats generated live on your device. Choose your goal, put on headphones and find a comfortable rhythm for today's practice.
Comenzar ahora ↓|Get started ↓
Comenzar ahora|Get started
Ver beneficios|See benefits
Explora ondas binaurales y respiración guiada a tu ritmo. Elige tu objetivo, ponte audífonos y empieza a escuchar gratis, sin crear una cuenta.|Explore binaural beats and guided breathing at your own pace. Choose your goal, put on headphones and start listening free, no account needed.
Escuchar gratis ↓|Listen free ↓
Cómo empezar|How to get started
¿Ya tienes un sonido favorito? Crea una cuenta gratuita para sincronizar los próximos que guardes.|Found a favorite sound? Create a free account to sync future favorites you save.
Haz que tu próxima sesión sea más fácil|Make your next session easier
Puedes repetir tu última sesión gratis. Con una cuenta gratuita sincronizas los favoritos que guardes al iniciar sesión.|Repeat your last session for free. A free account syncs favorites you save after signing in.
Encuentra tu ritmo, sin compromiso|Find your rhythm, no commitment
Prueba una frecuencia y, si quieres, activa la respiración guiada desde la configuración. Puedes repetir o compartir tu sesión gratis.|Try a frequency and, if you want, enable guided breathing in settings. Repeat or share your session for free.
Probar una sesión gratis|Try a free session
¿Ya tienes una rutina que quieres conservar?|Already have a routine you want to keep?
Compara lo que incluye Premium|Compare what Premium includes
¿Es tu primera vez? Mira la guía rápida|First time? Read the quick guide
Si ya encontraste una sesión que disfrutas, Premium te permite conservar tus mezclas, explorar frecuencias especiales y organizar tu rutina. Escuchar gratis sigue disponible sin cuenta.|If you've found a session you enjoy, Premium lets you keep your mixes, explore special frequencies and organize your routine. Free listening remains available without an account.
26 presets gratuitos, respiración guiada, ambientes, repetir tu última sesión y compartir configuraciones.|26 free presets, guided breathing, ambient sounds, repeat your last session and share settings.
Frecuencias especiales, personalización, guardar varias sesiones con su configuración, itinerarios y alarmas.|Special frequencies, customization, save multiple sessions with their settings, itineraries and alarms.
¿Dudas antes de elegir un plan?|Questions before choosing a plan?
26 presets gratis|26 free presets
Sin cuenta|No account required
43 estados de frecuencia|43 frequency states
En tu dispositivo|On your device
Confianza|Trust
¿Quieres guardar tus próximos favoritos entre dispositivos?|Want to keep future favorites across devices?
Crear cuenta gratis|Create free account
Elige tu objetivo|Choose your goal
Empieza por los más elegidos o filtra por tu objetivo.|Start with popular choices or filter by goal.
Filtrar por objetivo|Filter by goal
⭐ Destacados|⭐ Featured
😴 Dormir|😴 Sleep
🧘 Meditar|🧘 Meditate
🌿 Relajarse|🌿 Relax
🧠 Concentrarse|🧠 Focus
📚 Aprender|📚 Learn
✨ Especiales|✨ Specials
Favoritos|Favorites
Tus favoritos te acompañan|Take your favorites with you
Los favoritos actuales quedan en este dispositivo. Con una cuenta gratuita puedes sincronizar los que guardes después de iniciar sesión.|Your current favorites stay on this device. A free account syncs favorites you save after signing in.
No ahora|Not now
Ajusta tu frecuencia|Adjust your frequency
Cargar una frecuencia guardada|Load a saved frequency
— Elegí una de tu cuenta —|— Select one from your account —
Portadora: 220 Hz|Carrier: 220 Hz
Portada: 220 Hz|Carrier: 220 Hz
Ritmo binaural: 10 Hz|Binaural beat: 10 Hz
Forma de onda|Waveform
Nombre para guardarla|Name to save it
(opcional)|(optional)
Guardar|Save
Luz de la cimática|Cymatics light
Movimiento de la luz|Light movement
Estática|Static
Color de la luz|Light color
Rendimiento y FPS|Performance and FPS
Monitor de cuadros y memoria|Frame and memory monitor
Panel Científico (EEG)|Scientific panel (EEG)
Variables internas del modelo|Internal model variables
Modo experimental|Experimental mode
Comparar condiciones de estímulo|Compare stimulus conditions
Permisos de la web|Web permissions
Notificaciones y audio en segundo plano|Notifications and background audio
Compartir|Share
Envía el enlace de esta sesión|Send a link to this session
Historial de sesiones|Session history
Tu práctica del día y las últimas sesiones|Today's practice and recent sessions
Chat de soporte|Support chat
Disponible también en pantalla completa|Also available in fullscreen
La mascota del reproductor, reacciona a la sesión activa|The player's mascot, it reacts to the active session
Frecuencia 1 ·|Frequency 1 ·
Cerebro · latido|Brain · beat
Frecuencia 2 ·|Frequency 2 ·
🧘 Meditación|🧘 Meditation
Respiración guiada|Guided breathing
Desactivada · opcional|Disabled · optional
Activada|Enabled
Configurar|Configure
Lista para empezar|Ready to start
Sigue a tu ritmo, sin forzar.|Follow a comfortable rhythm without forcing it.
Pausar guía|Pause guide
Reanudar guía|Resume guide
Guía en pausa|Guide paused
En pausa|Paused
Sigue solo un ritmo cómodo. Puedes omitir las pausas; detente si sientes mareo o molestias.|Only follow a comfortable rhythm. You may skip holds; stop if you feel dizzy or uncomfortable.
Repetir última|Repeat last
Guardar sesión|Save session
🧭 Rutina|🧭 Routine
Duración, ambiente, respiración y frecuencias|Duration, ambience, breathing and frequencies
Duración|Duration
Ambiente|Ambience
elige varios|choose several
Ninguno|None
Lluvia|Rain
Río|River
Bosque|Forest
Pájaros|Birds
Océano|Ocean
Fuego|Fire
Mezclador|Mixer
Activar guía visual durante la sesión|Enable visual guide during the session
Ritmo de respiración|Breathing rhythm
Elige un ritmo suave. Las técnicas con pausas son opcionales y no deben producir esfuerzo. La guía es visual y no altera la frecuencia ni el volumen.|Choose a gentle rhythm. Breath holds are optional and should not require effort. The guide is visual and does not alter frequency or volume.
Portadora|Carrier
cada estado se afina a esta familia|each state is tuned to this family
432 Hz · Estándar|432 Hz · Standard
220 Hz · Estándar impuesto|220 Hz · Fixed standard
963 Hz · Solfeggio divino|963 Hz · Divine Solfeggio
136.1 Hz · Ancestral|136.1 Hz · Ancestral
Portadora muy grave: con audífonos de gama baja el latido puede ser difícil de percibir.|Very low carrier: the beat may be hard to perceive on some headphones.
se aplica a la frecuencia elegida|applies to the chosen frequency
Condición experimental|Experimental condition
la misma del modo experimental|same as experimental mode
Binaural|Binaural
Tono puro|Pure tone
Estéreo · 4 Hz|Stereo · 4 Hz
Diferencia estéreo|Stereo difference
Ruido|Noise
Sin estímulo|No stimulus
Recordatorios programados|Scheduled reminders
Tus alarmas de sesión. Editalas con el ✎ de la lista; para agregar una nueva, armala en tu rutina.|Your session alarms. Edit them using ✎ in the list; add a new one in your routine.
Agregar en tu rutina|Add to your routine
📋 Ver mi rutina|📋 View my routine
¿Cómo funciona Vyneural?|How does Vyneural work?
Cada oído recibe una frecuencia|Each ear receives a frequency
ligeramente diferente.|that is slightly different.
El cerebro percibe la diferencia|The brain perceives the difference
entre ambas como un latido suave.|between them as a gentle beat.
Vyneural combina ese sonido|Vyneural combines that sound
con ambientes y visuales inmersivos.|with ambient sounds and immersive visuals.
Diseñado para acompañar momentos de calma, foco o descanso. No promete curar y no sustituye el consejo médico.|Designed to accompany calm, focus or rest. It makes no promise of healing and is not a substitute for medical advice.
Ver tabla de frecuencias de referencia|See reference frequency table
Banda|Band
Δf (latido)|Δf (beat)
Estado asociado|Associated state
Nota|Note
Sueño profundo y reparador|Deep, restful sleep
Usado para dormir; efecto no confirmado en ensayos.|Used for sleep; effect not confirmed in trials.
Meditación, creatividad, sueño ligero|Meditation, creativity, light sleep
Popular en meditación; evidencia mixta.|Popular in meditation; mixed evidence.
Alfa|Alpha
Relajación, calma|Relaxation, calm
Relajación percibida; sin efecto confirmado.|Perceived relaxation; no confirmed effect.
Concentración, alerta, estudio|Focus, alertness, study
Asociado a concentración; evidencia preliminar.|Associated with focus; preliminary evidence.
Aprendizaje, memoria|Learning, memory
Menos estudiado; asociación sensorial.|Less studied; sensory association.
Calma y conexión|Calm and connection
Frecuencia natural de la Tierra; valor simbólico.|Earth's natural resonance; symbolic value.
Tabla orientativa: la investigación sobre los efectos de las ondas binaurales es limitada y con resultados mixtos. Estas frecuencias no sustituyen el consejo médico.|Reference table: research into binaural beats is limited and has mixed findings. These frequencies are not a substitute for medical advice.
Úsalo con cabeza|Use mindfully
🎧 Usa auriculares: sin ellos no se produce el efecto binaural.|🎧 Wear headphones: without them the binaural effect does not occur.
🔉 Mantén un volumen seguro y cómodo.|🔉 Keep the volume safe and comfortable.
🚫 No lo uses mientras conduces o manejas maquinaria.|🚫 Do not use while driving or operating machinery.
🩺 No sustituye atención médica ni tratamiento profesional.|🩺 Not a replacement for medical care or professional treatment.
📚 Fuentes:|📚 Sources:
qué son las ondas binaurales|what are binaural beats
¿Listo para tu primera sesión?|Ready for your first session?
Gratis, sin cuenta y listo en segundos. Solo necesitas unos audífonos.|Free, no account and ready in seconds. All you need are headphones.
💬 La comunidad opina|💬 Community reviews
Valoraciones de personas que usan Vyneural. Dejá la tuya si te ayudó.|Reviews from Vyneural users. Leave yours if you found it helpful.
Tu valoración|Your rating
Publicar comentario|Post comment
Sin comentarios todavía. ¡Sé el primero en dejar tu valoración!|No comments yet. Be the first to leave a review!
✅ Sesión terminada|✅ Session complete
Frecuencia|Frequency
Integridad de audio|Audio integrity
Ver historial|View history
Continúa tu práctica en otros dispositivos|Continue practicing on other devices
Con una cuenta gratuita puedes sincronizar los próximos favoritos que guardes al iniciar sesión. El historial de esta sesión sigue en este dispositivo.|With a free account you can sync favorites saved after signing in. This session's history remains on this device.
¿Qué necesitas ahora?|What do you need now?
Elige y Vyneural te prepara una sesión lista en un clic.|Choose and Vyneural prepares a session in one click.
Dormir|Sleep
Ondas delta para un descanso profundo|Delta waves for deep rest
Relajarme|Relax
Alfa para soltar el día con calma|Alpha for winding down calmly
Concentrarme|Focus
Beta para estudiar, leer o trabajar|Beta for studying, reading or working
Meditar|Meditate
Theta para calma y claridad interior|Theta for calm and inner clarity
Explorar|Explore
Navega por todos los estados a tu gusto|Explore all states at your own pace
Recomendado para ti|Recommended for you
Comenzar sesión ▶|Start session ▶
Elegir otro|Choose another
⏰ Tenías una sesión pendiente|⏰ You had a pending session
Reproducir ahora ▶|Play now ▶
Ahora no|Not now
📲 Instala Vyneural.cl para tenerla siempre a mano.|📲 Install Vyneural.cl for easy access.
Instalar|Install
Notificaciones|Notifications
Notificaciones nuevas|New notifications
Hora del recordatorio|Reminder time
Se repite|Repeats
(vacío = una sola vez)|(empty = once)
Frecuencia a activar|Frequency to play
Frecuencia base (Hz)|Base frequency (Hz)
Ritmo binaural (Hz)|Binaural beat (Hz)
Senoidal (suave)|Sine (smooth)
Triangular|Triangle
Diente de sierra|Sawtooth
Cuadrada|Square
Duración de la sesión|Session duration
15 minutos|15 minutes
20 minutos|20 minutes
25 minutos|25 minutes
30 minutos|30 minutes
60 minutos|60 minutes
Sin límite|No limit
Cancelar edición|Cancel editing
Guardar cambios|Save changes
¿La app va a estar cerrada? Respalda el aviso en tu calendario:|Will the app be closed? Back up the reminder in your calendar:
Descargar .ics|Download .ics
⚙️ Ajustes de alarma|⚙️ Alarm settings
📳 Vibración|📳 Vibration
Predeterminada|Default
Corta|Short
Larga|Long
Pulsos|Pulses
🔊 Sonido|🔊 Sound
Predeterminado|Default
⏰ Posponer|⏰ Snooze
Permitir posponer|Allow snooze
Minutos al posponer|Snooze minutes
Historial|History
Aún no hay sesiones registradas. Cuando termines una sesión, aparecerá aquí.|No sessions recorded yet. Your completed sessions will appear here.
Respaldo de tus datos|Data backup
Descargar respaldo|Download backup
Restaurar respaldo|Restore backup
Condición|Condition
Latido Δf|Beat Δf
Semilla|Seed
Ejecutar simulación ▶|Run simulation ▶
⬇ Exportar JSON (reproducible)|⬇ Export JSON (reproducible)
Permisos habilitados en Vyneural|Permissions enabled in Vyneural
Activar permisos|Enable permissions
Desactivar|Disable
Abrir ajustes de notificación|Open notification settings
Autorizar alarmas exactas|Allow exact alarms
Quitar restricción de batería|Remove battery restriction
Revisar inicio automático|Review autostart
Ver más detalles|See more details
Plataforma|Platform
Control del reproductor (Media Session)|Player control (Media Session)
Pantalla activa (Wake Lock)|Keep screen active (Wake Lock)
Notificaciones push (servidor)|Push notifications (server)
Optimización de batería|Battery optimization
Inicio automático (fabricante)|Autostart (manufacturer)
Girá tu teléfono|Rotate your phone
Las gotas se disfrutan en vertical. Poné el celular de pie para seguir con tu sesión.|The drops are best viewed vertically. Turn your phone upright to continue.
Política de privacidad|Privacy policy
Aceptar estadísticas|Accept statistics
Solo lo esencial en esta visita|Essential only this visit
No volver a preguntar|Do not ask again
Explora|Explore
Qué son las ondas binaurales|What are binaural beats
Cómo usar|How to use
Hoja de ruta|Roadmap
Estados|States
Meditación|Meditation
Sueño profundo|Deep sleep
Concentración|Focus
Resonancia Schumann|Schumann resonance
Sitio|Site
Contacto|Contact
Términos de uso|Terms of use
Política de reembolso|Refund policy
Política de suscripción|Subscription policy
Aviso médico|Medical disclaimer
Cookies|Cookies
Gestionar cookies|Manage cookies
Vyneural · Hecho con|Vyneural · Made with
Desplegado con Vercel|Deployed with Vercel
Las ondas binaurales son una herramienta de relajación y no sustituyen el consejo médico. Usa audífonos: sin ellos no se produce el efecto binaural. No las uses mientras conduces o manejas maquinaria.|Binaural beats are a relaxation tool and not a substitute for medical advice. Wear headphones: without them the binaural effect does not occur. Do not use while driving or operating machinery.
Las ondas binaurales son una herramienta de relajación y no sustituyen el consejo médico. Usa audífonos: sin ellos no se produce el efecto binaural.|Binaural beats are a relaxation tool and not a substitute for medical advice. Wear headphones: without them the binaural effect does not occur.
Tu perfil, tu práctica y tus preferencias, en un solo lugar.|Your profile, practice and preferences, in one place.
Iniciá sesión para ver tu cuenta|Sign in to view your account
Crear una cuenta es gratis y opcional. Sincroniza tus favoritos y frecuencias entre dispositivos y te habilita las notificaciones push de tus recordatorios. Sin cuenta, la app sigue funcionando igual, todo local.|An account is free and optional. Sync favorites and frequencies across devices and enable reminder push notifications. The app still works locally without an account.
Iniciar sesión|Sign in
Crear cuenta|Create account
Cargando…|Loading…
Reintentar|Retry
Cerrar sesión|Sign out
Mi suscripción|My subscription
Consultando…|Checking…
🗓️ Mis itinerarios|🗓️ My itineraries
Ver mi semana|View my week
Mi práctica|My practice
Preferencias|Preferences
Seguridad|Security
Administra tus datos personales y la sincronización.|Manage your personal details and synchronization.
Datos personales|Personal details
Editar perfil|Edit profile
La sincronización es aditiva: si el servidor no está disponible, todo sigue guardado en este dispositivo.|Sync is additive: if the server is unavailable, everything remains saved on this device.
Reenviar correo de confirmación|Resend confirmation email
Confirmar mi correo|Confirm my email
Nombre|Name
Correo|Email
Contraseña actual|Current password
Cambiar tu correo requiere confirmar tu contraseña actual.|Changing your email requires your current password.
Cancelar|Cancel
Premium y referidos|Premium and referrals
Gestiona tu suscripción, pagos y beneficios.|Manage your subscription, payments and benefits.
Consultando tu plan…|Checking your plan…
Ver planes|View plans
Activar cobro automático|Enable automatic renewal
Actualizar tarjeta|Update card
Gestionar en Google Play|Manage in Google Play
🎟️ Código de referido|🎟️ Referral code
Buscar|Search
Activar|Activate
Ya canjeé el código, verificar ahora|I've redeemed the code; verify now
Tus favoritos, frecuencias, alarmas y rutinas.|Your favorites, frequencies, alarms and routines.
✦ Mis sesiones guardadas|✦ My saved sessions
Mis itinerarios →|My itineraries →
Reutiliza tus mezclas con duración, frecuencias y ambientes. Añádelas a cualquier itinerario desde aquí.|Reuse your mixes with duration, frequencies and ambience. Add them to an itinerary from here.
Preparar última sesión|Prepare last session
Guarda una sesión completa desde el generador con Premium y aparecerá aquí.|Save a complete session from the generator with Premium and it will appear here.
Ver todas|View all
⭐ Favoritos en la nube|⭐ Cloud favorites
Todavía no sincronizaste favoritos. Tocá la estrella de un estado en el generador con la sesión iniciada y aparecerá acá.|No synced favorites yet. Tap the star on a state while signed in and it will appear here.
Ver todos|View all
🎚️ Mis frecuencias|🎚️ My frequencies
⏰ Mis alarmas|⏰ My alarms
Sin alarmas sincronizadas. Las alarmas de la web/PWA son datos: la ejecución siempre depende del cliente.|No synced alarms. Web/PWA alarms are data; execution depends on the client.
🗺️ Tus itinerarios|🗺️ Your itineraries
Planifica cada día, organiza tus sesiones guardadas y consulta los próximos horarios.|Plan each day, organize saved sessions and see upcoming times.
Abrir mi agenda semanal|Open weekly schedule
Personaliza los avisos, correos y estadísticas de uso.|Customize notifications, emails and usage statistics.
🔔 Notificaciones push|🔔 Push notifications
Consultando el estado del servidor…|Checking server status…
Activar notificaciones|Enable notifications
Elige qué quieres recibir|Choose what to receive
Ofertas, ejercicios o novedades. Elige tus temas y confirma por separado la suscripción al correo.|Offers, exercises or news. Choose your topics and confirm your email subscription separately.
Editar preferencias|Edit preferences
Estadísticas de uso|Usage statistics
Correos de Vyneural|Vyneural emails
Seguridad y privacidad|Security and privacy
Protege tu cuenta, administra tus dispositivos y tus datos.|Protect your account, manage your devices and data.
📱 Dispositivos|📱 Devices
🔒 Cambiar contraseña|🔒 Change password
Exige tu contraseña actual (re-autenticación). Al cambiarla, cerramos la sesión en todos tus dispositivos.|Requires your current password (re-authentication). Changing it signs you out on all devices.
Contraseña nueva|New password
Repetir contraseña nueva|Repeat new password
Mínimo 8 caracteres, con letras y números.|At least 8 characters with letters and numbers.
Actualizar contraseña|Update password
🛡️ Verificación en dos pasos|🛡️ Two-step verification
Consultando el estado de tu cuenta…|Checking your account status…
Activar verificación en dos pasos|Enable two-step verification
Copiar|Copy
Código de la app|App code
Confirmar y activar|Confirm and enable
Regenerar códigos de recuperación|Regenerate recovery codes
Copiar todos|Copy all
Descargar .txt|Download .txt
Ya los guardé|I've saved them
Código de recuperación|Recovery code
Usar un código de recuperación|Use a recovery code
Generar códigos nuevos|Generate new codes
📦 Tus datos|📦 Your data
Exportar mis datos|Export my data
⚠️ Zona de peligro|⚠️ Danger zone
Eliminar mi cuenta y mis datos|Delete my account and data
Organiza tu semana.|Organize your week.
Planifica tus sesiones, consulta tus itinerarios por día y revisa tus próximos recordatorios.|Plan sessions, view daily itineraries and check upcoming reminders.
Ver itinerarios|View itineraries
＋ Agregar recordatorio|＋ Add reminder
Iniciá sesión para ver tu rutina|Sign in to view your routine
Tus recordatorios e itinerarios se sincronizan con tu cuenta en la web y en la app de Android. Crear una cuenta es gratis y toma un minuto.|Your reminders and itineraries sync with your account on web and Android. Creating an account is free and takes a minute.
Iniciar sesión / Crear cuenta|Sign in / Create account
📊 Resumen de hoy|📊 Today's overview
hoy|today
🧭 Mis itinerarios|🧭 My itineraries
＋ Crear itinerario|＋ Create itinerary
Elige un día para ver o planificar sus sesiones. Puedes iniciar la secuencia completa, editar los horarios y cambiar el orden de los pasos.|Choose a day to view or plan sessions. Start the complete sequence, edit times and reorder steps.
Elige un día y añade esta sesión al itinerario, o crea uno nuevo.|Choose a day and add this session to the itinerary, or create a new one.
Quitar selección|Clear selection
Todavía no tenés itinerarios.|No itineraries yet.
Crea tu primer itinerario eligiendo un día y añadiendo tus sesiones.|Create your first itinerary by selecting a day and adding your sessions.
Próximas sesiones|Upcoming sessions
Tu horario completo: recordatorios de este dispositivo y las próximas sesiones de tus itinerarios, en orden.|Your full schedule: this device's reminders and upcoming itinerary sessions, in order.
Alarmas del sistema en Android|System alarms on Android
Todavía no tenés recordatorios.|No reminders yet.
Creá uno acá abajo: elegí el estado o una frecuencia personalizada y la hora.|Create one below: choose a state or a custom frequency and time.
＋ Crear recordatorio|＋ Create reminder
Estado|State
Portadora (Hz)|Carrier (Hz)
Ritmo (Hz)|Beat (Hz)
Hora|Time
Duración (min)|Duration (min)
Repetir|Repeat
Sin días marcados, el recordatorio es de una sola vez.|With no days selected, the reminder runs once.
Alarma|Alarm
Vibración|Vibration
Sonido|Sound
Guardar recordatorio|Save reminder
¿Cómo funcionan las alarmas?|How do alarms work?
En la app de Android:|In the Android app:
En la web/PWA:|On web/PWA:
Repetición semanal:|Weekly repeat:
Ver el estado honesto de las alarmas|Check the actual alarm status
Día de la semana|Day of the week
Sin día fijo (secuencia suelta)|No fixed day (standalone sequence)
Lunes|Monday
Martes|Tuesday
Miércoles|Wednesday
Jueves|Thursday
Viernes|Friday
Sábado|Saturday
Domingo|Sunday
Descripción|Description
Pasos — recordatorios de sesión de ese día|Steps — session reminders for that day
🎨 Personalizar|🎨 Customize
este paso se afina a esta familia|this step is tuned to this family
(opcional, podés elegir varios)|(optional, choose several)
Usar esta frecuencia|Use this frequency
Horario|Schedule
🔔 Avisarme con notificación a esa hora|🔔 Notify me at that time
⏰ Que suene como alarma (despierta el teléfono, ideal para dormir/madrugar)|⏰ Sound as an alarm (wakes the phone, useful for sleep/waking early)
＋ Añadir paso|＋ Add step
Sin pasos todavía. Un itinerario sin pasos funciona como alarma de horario: al activarse te avisa de arrancar la sesión.|No steps yet. An itinerary without steps works as a scheduled alarm: it reminds you to start the session.
Crear itinerario|Create itinerary
✦ Ofertas Vyneural Premium|✦ Vyneural Premium offers
Tu ritmo, a tu medida.|Your rhythm, your way.
Explora las frecuencias especiales y guarda tus mezclas para tus próximas sesiones. Puedes seguir escuchando gratis sin crear una cuenta.|Explore special frequencies and save mixes for your next sessions. Keep listening for free without an account.
Ver planes Premium|View Premium plans
Volver a escuchar gratis|Keep listening for free
¿Qué cambia con Premium?|What's different with Premium?
Gratis · a tu ritmo|Free · at your pace
Presets básicos, ambientes, repetir tu última sesión y compartir configuraciones.|Basic presets, ambient sounds, repeat your last session and share settings.
Premium · tu biblioteca|Premium · your library
Especiales, personalización, biblioteca de sesiones, itinerarios y alarmas.|Special presets, customization, session library, itineraries and alarms.
Todos los planes Premium incluyen lo mismo|All Premium plans include the same features
Frecuencias personalizadas y presets Especiales (Solfeggio, Schumann y más).|Custom frequencies and Special presets (Solfeggio, Schumann and more).
Elección del color de la luz de la cimática.|Choose the cymatics light color.
Guardar varias sesiones en tu cuenta para volver a ellas.|Save multiple sessions in your account to revisit them.
Itinerarios completos, alarmas ilimitadas y soporte asistido 1 a 1.|Full itineraries, unlimited alarms and one-to-one support.
Cargando planes…|Loading plans…
Compara cuánto pagarías según el tiempo de uso|Compare how much you'd pay based on use
Elige el período que quieres cubrir. Verás el total de pagos completos.|Choose the period to cover. See the total of whole payments.
Períodos mensuales:|Monthly periods:
Mensual|Monthly
Anual|Annual
De por vida|Lifetime
Ver plan|View plan
Precios web actuales; sin cupones ni prorrateos. No inicia una compra ni cancela una renovación.|Current web prices; no coupons or prorating. This does not start a purchase or cancel a renewal.
¿Dudas antes de comprar?|Questions before buying?
Mensual y anual se renuevan automáticamente. De por vida se paga una vez. Si ya compraste, inicia sesión con tu cuenta original antes de volver a pagar.|Monthly and annual renew automatically. Lifetime is a one-time payment. If you already purchased, sign into your original account before paying again.
Hablar con soporte|Talk to support
Tu cuenta Premium|Your Premium account
Crea tu cuenta gratis al elegir un plan y disfruta Premium en todos tus dispositivos.|Create a free account when choosing a plan and enjoy Premium across your devices.
Cerrar|Close
Contraseña|Password
Correo electrónico|Email address
Mostrar contraseña|Show password
Ocultar contraseña|Hide password
¿Olvidaste tu contraseña?|Forgot your password?
Recordar contraseña|Remember password
Recuperar contraseña|Recover password
Registrar|Register
Nombre de usuario|Username
Volver|Back
Reenviar correo|Resend email
Confirmar contraseña|Confirm password
Compartir sesión|Share session
Compartir por WhatsApp|Share via WhatsApp
Copiar enlace|Copy link
Más opciones|More options
Quien reciba el enlace puede abrir la configuración y empezar cuando quiera.|Anyone receiving the link can open the settings and start when ready.
Guardar esta sesión|Save this session
Enlace de sesión copiado|Session link copied
Copia este enlace:|Copy this link:
Guardar en tu cuenta|Save to your account
Conversación de soporte|Support conversation
Enviar|Send
Cerrar chat|Close chat
Escribe un mensaje|Write a message
Soporte|Support
Chat de ayuda|Help chat
Relajarse|Relax
Concentrarse|Focus
Aprender|Learn
Especiales|Specials
Descanso profundo|Deep rest
Suelta el estrés|Unwind
Foco y productividad|Focus and productivity
Memoria y retención|Memory and retention
Resonancias únicas y a tu medida|Unique resonances, your way
Autenticación|Authentication
Iniciar sesión o crear cuenta|Sign in or create account
vos@ejemplo.com|you@example.com
ej: meditador88 (letras, números, . _ -)|e.g. meditator88 (letters, numbers, . _ -)
Nombre para mostrar|Display name
Cómo te llamamos|What should we call you?
Repetir contraseña|Repeat password
Código de referido|Referral code
Ingresá el email de tu cuenta y te enviamos un enlace para restablecer la contraseña (válido por 30 minutos).|Enter your account email and we'll send a password reset link (valid for 30 minutes).
Enviar enlace|Send link
← Volver a iniciar sesión|← Back to sign in
Revisá tu correo|Check your email
Te enviamos un enlace de confirmación.|We've sent a confirmation link.
¿No llegó? Reenviar|Didn't receive it? Resend
Entendido|Got it
Tu cuenta tiene verificación en dos pasos. Abrí tu app de autenticación e ingresá el código de 6 dígitos.|Your account uses two-step verification. Open your authenticator app and enter its 6-digit code.
Código de verificación|Verification code
Es uno de los que guardaste al activar la verificación en dos pasos. Cada uno sirve una sola vez.|Use one of the codes saved when enabling two-step verification. Each works once.
Verificar|Verify
Confirmá tu correo|Confirm your email
Para proteger tu cuenta, tenés que confirmar el correo antes de iniciar sesión. Te enviamos el enlace de confirmación.|To protect your account, confirm your email before signing in. We've sent the confirmation link.
Sin backend configurado la app sigue funcionando igual: esta cuenta es opcional y solo sincroniza tus datos.|The app still works without a configured backend: the account is optional and only syncs your data.
Tu cuenta sincroniza favoritos, frecuencias y rutinas entre dispositivos.|Your account syncs favorites, frequencies and routines across devices.
Nombre de la sesión|Session name
Guarda esta mezcla en tu cuenta para repetirla o añadirla a un itinerario.|Save this mix to your account to repeat it or add it to an itinerary.
Guardar en mi cuenta|Save to my account
Cerrar oferta|Close offer
Explora Especiales, personaliza tus frecuencias y guarda tus mezclas para volver a ellas cuando quieras.|Explore Special presets, customize frequencies and save mixes for later.
Comparar planes Premium|Compare Premium plans
Seguir escuchando gratis|Keep listening for free
Predefinidas|Presets
Mis sesiones guardadas|My saved sessions
Mis frecuencias|My frequencies
Pausar sesión|Pause session
Comenzar sesión|Start session
Pantalla completa|Fullscreen
Salir de pantalla completa|Exit fullscreen
Aviso de privacidad y cookies|Privacy and cookies notice
🍪 Guardamos tus preferencias y sesiones en tu navegador. Si aceptas, también enviamos|🍪 We save your preferences and sessions in your browser. If you accept, we also send
estadísticas de uso|usage statistics
(actividad, plataforma, banda de frecuencia, duración de las reproducciones, fallos técnicos de inicio, invitaciones de registro visibles y uso del registro/acceso) para mejorar la app. Sin cuenta se agrupan por un identificador aleatorio; con cuenta, la actividad se vincula a esa cuenta. También medimos visitas a páginas públicas y rendimiento con Vercel. No enviamos audio, datos del formulario ni contenidos privados. Puedes usar la app sin aceptar.|(activity, platform, frequency band, playback duration, technical start failures, visible sign-up invitations, and sign-up/access use) to improve the app. Without an account, they are grouped by a random identifier; with an account, activity is linked to that account. We also measure public page visits and performance with Vercel. We don't send audio, form data or private content. You can use the app without accepting.
Ya estás usando Vyneural|You're already using Vyneural
La app está instalada en este dispositivo y funciona sin conexión.|The app is installed on this device and works offline.
Acceso mes a mes|Month-to-month access
Un año de acceso|One year of access
Acceso para siempre|Lifetime access
Se renueva solo cada 30 días — cancelás cuando quieras desde tu cuenta.|Auto-renews every 30 days — cancel anytime from your account.
Se renueva solo cada año — cancelás cuando quieras desde tu cuenta.|Auto-renews each year — cancel anytime from your account.
Un pago único. No se renueva porque no vence nunca.|A one-time payment. It never expires or renews.
Renovación automática; gestiona o cancela tu suscripción en Google Play.|Auto-renewal; manage or cancel your subscription in Google Play.
Ya la tenés|You already have it
Ya sos Premium|You're already Premium
Auto-renovación activa|Auto-renewal active
gestionar o cancelar|manage or cancel
Seguir con Premium|Continue with Premium
Activar plan mensual|Activate monthly plan
Activar plan anual|Activate annual plan
Obtener Premium de por vida|Get Lifetime Premium
Oferta anual|Annual offer
Oferta mensual|Monthly offer
Oferta de por vida|Lifetime offer
Precio web de referencia|Reference web price
Precio actual|Current price
Precio de por vida|Lifetime price
Precio por período|Price per period
Acceso Premium|Premium access
Todas las experiencias Premium.|All Premium experiences.
Todas las funciones Premium incluidas.|All Premium features included.
Precio web de referencia en CLP. Google Play muestra el precio final.|Reference web price in CLP. Google Play shows the final price.
Pago único|One-time payment
Acceso a todas las funciones Premium.|Access to all Premium features.
Pago único, acceso de por vida|One-time payment, lifetime access
Menos de $100 al día|Less than $100 a day
💬 Chat de soporte|💬 Support chat
Hablá en vivo con el equipo de Vyneural. Te contestamos apenas podamos — quedate tranquilo, tu conversación sigue acá si cerrás y volvés más tarde.|Chat live with the Vyneural team. We'll reply as soon as we can — your conversation stays here if you close it and return later.
Escribí tu mensaje…|Write your message…
Cerrar y calificar|Close and rate
¿Cómo fue la atención? Tu conversación se cierra al calificar.|How was the support? Your conversation closes when you submit your rating.
Valoración en estrellas|Star rating
1 estrella|1 star
2 estrellas|2 stars
3 estrellas|3 stars
4 estrellas|4 stars
5 estrellas|5 stars
Finalizar sin comentario|Finish without comment
Volver al chat|Back to chat
El chat en vivo es para cuentas Premium. Contanos qué pasó y te respondemos por correo apenas podamos.|Live chat is for Premium accounts. Tell us what happened and we'll respond by email as soon as we can.
Contanos qué problema encontraste…|Tell us what went wrong…
Enviar reporte|Send report
Sincronizando…|Syncing…
Las ondas binaurales reproducen dos frecuencias ligeramente distintas, una en cada oído. Se percibe su diferencia como un latido. Puedes explorar delta durante el descanso, theta durante la meditación, alfa para una pausa, beta para estudiar o gamma para experimentar otros ritmos. La investigación es limitada y sus resultados son mixtos; no garantiza inducir un estado mental. También hay frecuencias especiales inspiradas en la resonancia de Schumann (7,83 Hz).|Binaural beats play two slightly different frequencies, one in each ear. The difference is perceived as a beat. Explore delta during rest, theta during meditation, alpha for a pause, beta while studying or gamma to experiment with other rhythms. Research is limited and findings are mixed; it does not guarantee inducing a mental state. Special frequencies are also inspired by the Schumann resonance (7.83 Hz).
Además puedes combinar varios sonidos de ambiente a la vez —lluvia, río, bosque, pájaros, océano o fuego— generados en tiempo real y sincronizados con el latido de las ondas, para que todo respire en la misma armonía.|You can also combine several ambient sounds at once — rain, river, forest, birds, ocean or fire — generated in real time and synchronized with the beat, so everything breathes in harmony.
La portadora (frecuencia base de cada oído) cambia el timbre y la sensación subjetiva del sonido; el Δf determina la frecuencia del latido, no un resultado neurológico garantizado. La afinación de referencia de Vyneural es A = 432 Hz: las familias de portadora (528 Hz y 963 Hz Solfeggio, 136,1 Hz ancestral) se escalan sobre esa referencia, de modo que cada estado conserva su tono relativo — los presets graves suenan más graves y los agudos más agudos, siempre con el mismo latido. Su percepción depende de la frecuencia, los audífonos y cada persona. Las frecuencias de la escala Solfeggio tienen valor simbólico o cultural, sin evidencia científica de propiedades curativas ni de activación de la glándula pineal. Elige la que resuene contigo y disfruta la experiencia a tu ritmo.|The carrier (base frequency in each ear) changes the timbre and subjective sound; Δf determines the beat frequency, not a guaranteed neurological outcome. Vyneural's reference tuning is A = 432 Hz: carrier families (528 Hz and 963 Hz Solfeggio, 136.1 Hz ancestral) are scaled to that reference, so each state keeps its relative pitch — low presets sound lower and high presets higher, always with the same beat. Perception depends on frequency, headphones and the individual. Solfeggio frequencies have symbolic or cultural value, without scientific evidence of healing properties or pineal gland activation. Choose what resonates with you and enjoy at your own pace.
Frecuencias binaurales generadas en tiempo real en tu dispositivo con Web Audio API. La cuenta y las estadísticas son opcionales; no se graba audio.|Binaural frequencies generated live on your device with Web Audio API. Accounts and statistics are optional; audio is not recorded.
Frecuencias binaurales generadas en tiempo real en tu navegador con la Web Audio API.|Binaural frequencies generated live in your browser with Web Audio API.
Descargá una copia de tus preferencias, favoritos, historial, alarmas y recordatorios. Sirve para restaurarlos en otro dispositivo o si el navegador borra los datos.|Download a copy of your preferences, favorites, history, alarms and reminders. Restore them on another device or if browser data is cleared.
Vyneural usa estos permisos para seguir sonando limpio fuera de la app (pantalla bloqueada o en segundo plano) y para avisarte de los recordatorios.|Vyneural uses these permissions for reliable playback outside the app (locked screen or background) and to notify you of reminders.
La alarma no aparece en la app Reloj de tu teléfono:|The alarm does not appear in your phone's Clock app:
Android no permite escribir en la app de Reloj. La hora la dispara el reloj del sistema y Vyneural muestra su propia notificación a esa hora.|Android does not allow writing to the Clock app. The system clock triggers the alarm and Vyneural displays its own notification at that time.
En Xiaomi, Huawei o Samsung:|On Xiaomi, Huawei or Samsung:
si cierras la app con “Eliminar” desde recientes o la fuerzas a detener, Android puede no entregar la notificación. No fuerces el cierre: sal con la tecla atrás o con “Inicio”.|if you swipe the app away from recents or force-stop it, Android may not deliver the notification. Avoid force-stopping it; exit using Back or Home.
⚠️ Con la app cerrada o congelada, la notificación local no puede dispararse (límite del navegador). El respaldo del calendario sí avisa a la hora exacta. Las notificaciones con la app cerrada (Web Push) requieren sesión y servidor configurado (este texto se actualiza según el estado real).|⚠️ If the app is closed or frozen, local notifications cannot fire (browser limitation). Calendar backup can notify at the exact time. Notifications with the app closed (Web Push) require a session and configured server (this text updates according to actual status).
Compara la respuesta del modelo reducido a distintas condiciones de estímulo. Todo es|Compare the reduced model's response to different stimulus conditions. All of it is
simulación sintética|synthetic simulation
(etiquetada) y reproducible con semilla.|(labeled) and reproducible using a seed.
Sin frecuencias guardadas. Se crean desde el modo "Personalizado" del|No saved frequencies. Create them using Custom mode in the
generador|generator
o al armar un paso de tu|or when creating a step in your
itinerario|itinerary
La suscripción es opcional. Te enviaremos un correo para que la confirmes; solo después recibirás novedades y contenido. Puedes darte de baja aquí cuando quieras.|Subscribing is optional. We'll send a confirmation email; only after confirming will you receive news and content. Unsubscribe here whenever you like.
Dónde usás Vyneural y en qué estado están las notificaciones de cada uno. Cada dispositivo reporta su propio estado (APK nativa, web o PWA); tocá ✕ para olvidarlo.|See where you use Vyneural and each device's notification status. Each device reports its own state (native APK, web or PWA); tap ✕ to forget it.
Sumá un segundo paso al iniciar sesión: además de tu contraseña, un código de 6 dígitos que genera una app de autenticación en tu teléfono (Google Authenticator, Authy, 1Password, Aegis y cualquier otra compatible con TOTP). Si alguien llega a tener tu contraseña, no le alcanza.|Add a second step when signing in: besides your password, a 6-digit code from an authenticator app on your phone (Google Authenticator, Authy, 1Password, Aegis or another TOTP-compatible app). Knowing your password alone won't be enough.
Escaneá el código QR de arriba con tu app de autenticación, o abrí tu app y agregá una cuenta nueva con|Scan the QR code above using your authenticator app, or open it and add a new account with
este enlace|this link
(en el teléfono, el enlace la abre directo).|(on your phone, the link opens it directly).
Si tenés que ingresarla a mano, usá esta clave:|If entering it manually, use this key:
Tipo: basada en tiempo (TOTP) · 6 dígitos · 30 segundos.|Type: time-based (TOTP) · 6 digits · 30 seconds.
Ingresá el código que te muestra la app para confirmar.|Enter the code your app shows to confirm.
Cada vez que inicies sesión te vamos a pedir el código de tu app. Si perdés el teléfono, usá uno de tus códigos de recuperación.|Every time you sign in we'll ask for your app's code. If you lose your phone, use one of your recovery codes.
⚠️ Guardá estos códigos ahora.|⚠️ Save these codes now.
No los vas a poder volver a ver.|You won't be able to view them again.
Cada uno te deja entrar una sola vez si perdés el acceso a tu app de autenticación.|Each lets you sign in once if you lose access to your authenticator.
Para desactivarla te pedimos tu contraseña y un código: el de tu app, o uno de recuperación sin usar si ya no tenés el teléfono.|To disable it, we require your password and a code: from your app, or an unused recovery code if you no longer have your phone.
Genera un set nuevo de 10 códigos. Los anteriores dejan de servir de inmediato.|Generate a new set of 10 codes. The previous ones stop working immediately.
las alarmas se programan mediante el reloj del sistema (AlarmManager). Con los permisos necesarios, pueden sonar con la app cerrada, la pantalla bloqueada y tras un reinicio.|alarms are scheduled through the system clock (AlarmManager). With the required permissions, they can sound with the app closed, the screen locked, and after a reboot.
el recordatorio de dispositivo suena mientras la página está abierta; para avisos con la pestaña cerrada, usá el respaldo de calendario (Google Calendar o .ics) desde el modal de recordatorios. El horario de un|a device reminder sounds while the page is open; for alerts with the tab closed, use calendar backup (Google Calendar or .ics) from the reminders modal. An
es distinto: lo manda el servidor como notificación push a la hora justa, con o sin la pestaña abierta (necesita permiso de notificaciones activado).|schedule differs: the server sends a push notification at the chosen time, whether the tab is open or closed (requires notification permission).
Android utiliza las alarmas del sistema; los itinerarios sincronizados funcionan con tu cuenta en cualquiera de las plataformas.|Android uses system alarms; synced itineraries work with your account on any platform.
Un itinerario ES un día: adentro van los recordatorios de sesión de ese día (cada uno con su horario). No podés repetir el mismo día en dos itinerarios.|An itinerary IS one day: it contains that day's session reminders (each with its time). You can't use the same day in two itineraries.
Todo paso necesita un horario (desmarcá el aviso de arriba si preferís que quede solo agendado, sin notificación). Se repite cada semana en el día del itinerario; si el itinerario no tiene día, es de una sola vez.|Every step needs a time (uncheck the alert above if you only want it scheduled, without notification). It repeats weekly on the itinerary day; if the itinerary has no day, it runs once.`,Ht=Vt.split(`
`).map(e=>e.split("|")),De=new Map(Ht);let ta;function Bt(){return ta??(ta=Ga(async()=>{const{PUBLIC_TRANSLATIONS:e}=await import("./language-public-catalog-CCLDBSk8.js");return{PUBLIC_TRANSLATIONS:e}},[],import.meta.url).then(({PUBLIC_TRANSLATIONS:e})=>{for(const[a,t]of e)De.has(a)||De.set(a,t)}).catch(e=>{throw ta=void 0,e}))}const Ft=e=>String(e??"").replace(/\s+/g," ").trim();function Oe(e){return De.get(Ft(e))}function v(e){return S(e,Oe(e)||e)}const Gt={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',routine:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5 2 2 4-4"/>',profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>'};function le(){const e=document.getElementById("site-links"),a=document.getElementById("nav-toggle");e==null||e.classList.remove("open"),a==null||a.setAttribute("aria-expanded","false"),a&&(a.textContent="☰",a.setAttribute("aria-label",v("Abrir menú")))}function ri(){var s;if(document.body.classList.contains("has-app-navigation"))return;const e=document.querySelector(".site-nav"),a=document.getElementById("site-links"),t=document.getElementById("nav-toggle");if(!e||!a||!t)return;document.documentElement.classList.add("in-app"),document.body.classList.add("has-app-navigation");const n=e.querySelector(".site-brand");n&&(n.href=pe("index.html")),[...a.children].filter(c=>c.id!=="auth-nav-slot").forEach(c=>c.remove()),a.setAttribute("aria-label",v("Menú de la aplicación")),t.setAttribute("aria-controls","site-links"),t.addEventListener("click",()=>{t.setAttribute("aria-label",v(a.classList.contains("open")?"Cerrar menú":"Abrir menú"))});const o=document.createElement("nav");o.className="app-bottom-nav",o.setAttribute("aria-label",v("Navegación de la aplicación"));const i=Nt(location.pathname);for(const c of Le){const u=document.createElement("a");u.className="app-bottom-tab",u.href=pe(c.file),u.setAttribute("aria-label",v(c.label)),u.title=v(c.label),u.dataset.appTab=c.id,c.id===i&&u.setAttribute("aria-current","page"),u.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Gt[c.id]}</svg>`,o.append(u)}document.body.append(o),Se(()=>{a.setAttribute("aria-label",v("Menú de la aplicación")),o.setAttribute("aria-label",v("Navegación de la aplicación")),t.setAttribute("aria-label",v(a.classList.contains("open")?"Cerrar menú":"Abrir menú"));for(const c of Le){const u=o.querySelector(`[data-app-tab="${c.id}"]`);u.setAttribute("aria-label",v(c.label)),u.title=v(c.label)}}),document.addEventListener("keydown",c=>{c.key==="Escape"&&a.classList.contains("open")&&(le(),t.focus())}),document.addEventListener("pointerdown",c=>{e.contains(c.target)||le()});const r=()=>{var d;const c=document.activeElement,u=(d=c==null?void 0:c.matches)==null?void 0:d.call(c,'textarea, [contenteditable]:not([contenteditable="false"]), input:not([type]), input:is([type="text"],[type="email"],[type="password"],[type="search"],[type="url"],[type="tel"],[type="number"])');document.body.classList.toggle("app-nav-input-focus",!!u&&c.getClientRects().length>0),u&&le()};document.addEventListener("focusin",r),document.addEventListener("focusout",()=>setTimeout(r,0)),(s=window.visualViewport)==null||s.addEventListener("resize",r)}const na=new WeakSet,ia=new WeakMap;let O=[];const ne=new WeakMap,Ut="script,style,svg,textarea,[contenteditable],#auth-nav-slot,.app-bottom-nav,.auth-menu-who,[data-i18n-skip]";function oa(e){return e&&!e.closest(Ut)&&!(e.closest("option")&&!e.closest("option").hasAttribute("value"))}function ra(e,a,t,n){const o=t.match(/^(\s*)([\s\S]*?)(\s*)$/),i=a?n:o[1]+n+o[3];i!==t&&O.push({node:e,attribute:a,original:t,english:i,last:t})}function Na(e){const{node:a,attribute:t,original:n,english:o,last:i}=e;if(!a.isConnected)return;const r=t?a.getAttribute(t):a.data;if(r!==i&&r!==n)return;const s=ka(n,o);if(r!==s&&(t?a.setAttribute(t,s):a.data=s),e.last=s,!t){const c=a.parentElement;c&&c.children.length===0&&[...c.childNodes].every(u=>u===a||!u.textContent.trim())&&(ne.has(c)||ne.set(c,c.getAttribute("lang")),fe()!=="es"?c.setAttribute("lang",s===n?"es":fe()):ne.get(c)===null?c.removeAttribute("lang"):c.setAttribute("lang",ne.get(c)))}}function jt(){O=O.filter(e=>e.node.isConnected);for(const e of O)Na(e)}Se(jt);function x(e){if(!e)return;const a=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),t=O.length;for(let n=a.nextNode();n;n=a.nextNode()){if(!n.data.trim()||na.has(n)||!oa(n.parentElement))continue;const o=Oe(n.data);if(!o){const i=n.parentElement;i.children.length===0&&new RegExp("\\p{L}","u").test(n.data)&&!i.hasAttribute("lang")&&i.setAttribute("lang","es");continue}na.add(n),ra(n,null,n.data,o)}for(const n of[e,...e.querySelectorAll("[title],[aria-label],[placeholder]")]){if(!oa(n))continue;let o=ia.get(n);o||(o=new Set,ia.set(n,o));for(const i of["title","aria-label","placeholder"]){if(o.has(i)||!n.hasAttribute(i))continue;const r=n.getAttribute(i),s=Oe(r);s&&(o.add(i),ra(n,i,r,s))}}if(fe()!=="es")for(let n=t;n<O.length;n++)Na(O[n])}const Wt=e=>{const a=String(e||"/").replace(/\/+$/,"").split("/").pop();return a?a.replace(/\.html$/,""):"index"},sa=new Set(["index","cuenta","rutina","premium"]),ca=new Set(["beneficios","sobre-nosotros","preguntas-frecuentes","estudiar","dormir","meditar","solfeggio","que-son-las-ondas-binaurales","como-usar","descargar","codigo-abierto","hoja-de-ruta"]);function si(){var u,d;const e=document.querySelector(".site-nav");if(e!=null&&e.querySelector(".vy-language-toggle[data-ready]"))return;const a=Wt(location.pathname);for(const m of document.querySelectorAll(".site-nav, .site-footer, .skip-link"))x(m);const t=document.querySelector("main")||document.querySelector(".wrap");if(sa.has(a)?x(t):ca.has(a)&&Bt().then(()=>x(t)).catch(()=>x(t)),a==="index")for(const m of["#loader","#quickstart","#history-modal","#permissions-modal","#summary-modal","#pending-modal","#lamp-color-dialog","#experiment-modal","#alarm-modal"])x(document.querySelector(m));if(x(document.getElementById("vyn-consent-banner")),!e)return;const n=e.querySelector(".vy-language-toggle")||document.createElement("select");n.dataset.ready="",n.replaceChildren(),n.className="vy-language-toggle",n.setAttribute("data-i18n-skip","");const o=[["auto","Auto"],["es","Español"],["en","English"],["pt","Português"],["fr","Français"],["de","Deutsch"],["it","Italiano"]];for(const[m,g]of o){const y=document.createElement("option");y.value=m,y.textContent=g,m!=="auto"&&(y.lang=m),n.append(y)}n.isConnected||(u=e.querySelector(".site-brand"))==null||u.insertAdjacentElement("afterend",n),n.isConnected||e.append(n);const i=document.createElement("p");i.className="vy-language-note",e.insertAdjacentElement("afterend",i);const r=document.title,s={index:["Vyneural · Ondas binaurales","Vyneural · Binaural beats",{pt:"Vyneural · Batimentos binaurais",fr:"Vyneural · Battements binauraux",de:"Vyneural · Binaurale Beats",it:"Vyneural · Battiti binaurali"}],cuenta:["Mi cuenta | Vyneural","My account | Vyneural",{pt:"Minha conta | Vyneural",fr:"Mon compte | Vyneural",de:"Mein Konto | Vyneural",it:"Il mio account | Vyneural"}],rutina:["Mi rutina | Vyneural","My routine | Vyneural",{pt:"Minha rotina | Vyneural",fr:"Ma routine | Vyneural",de:"Meine Routine | Vyneural",it:"La mia routine | Vyneural"}]};!sa.has(a)&&!ca.has(a)&&((d=document.querySelector("main, .wrap"))==null||d.setAttribute("lang","es"));const c=()=>{const m=fe();document.documentElement.lang=m,document.documentElement.dataset.uiLanguage=m,n.value=Dt(),n.dataset.active=m;const g=n.options[0];g.textContent="Auto · "+m.toUpperCase(),g.setAttribute("aria-label",S("Automático","Automatic")+" · "+m.toUpperCase()),g.lang=m,n.setAttribute("aria-label",S("Idioma","Language")),n.setAttribute("title",S("Idioma","Language")),i.lang=m,i.textContent=S("Algunos detalles y textos legales originales permanecen en español.","Some details and legal originals remain in Spanish."),i.hidden=m==="es",document.title=m==="es"?r:s[a]?S(...s[a]):r};n.addEventListener("change",()=>Ot(n.value)),Se(c),c()}const Jt={BASE_URL:"./",DEV:!1,MODE:"production",PROD:!0,SSR:!1,VITE_API_URL:"https://vyneural-backend.onrender.com"},_a=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,Kt=/^[a-zA-Z0-9_.-]{3,64}$/;function Yt(e){return e.length<8?"La contraseña debe tener al menos 8 caracteres.":!/[a-zA-Z]/.test(e)||!/\d/.test(e)?"La contraseña debe incluir letras y números.":null}let p=null;const Ve=new Set;let Pe=null,h="login",ze=null,R=null,b=!1;function Qt(){try{fetch(`${typeof import.meta<"u"&&Jt&&"https://vyneural-backend.onrender.com"||""}/health`,{method:"GET"}).catch(()=>{})}catch{}}function _(){return!!P()}function k(){Ve.forEach(e=>{try{e({loggedIn:_(),profile:p})}catch{}})}function $t(e){return Ve.add(e),()=>Ve.delete(e)}function La(){const e=document.querySelector(".site-links");if(!e)return null;let a=e.querySelector("#auth-nav-slot");return a||(a=document.createElement("div"),a.id="auth-nav-slot",a.className="auth-nav-slot",e.appendChild(a)),a}const Xt='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',qe=new WeakMap;function de(){const e=document.getElementById("auth-nav-slot");if(e)for(const a of e.querySelectorAll(".auth-nav-btn span,.auth-menu-item span,[data-app-menu-action]"))qe.has(a)||qe.set(a,a.textContent),a.textContent=v(qe.get(a))}Se(de);function Zt(e){e.classList.add("app-auth-menu");const a={admin:"Panel de admin",permissions:"Permisos",faq:"FAQ",logout:"Cerrar sesión"};for(const t of _t({loggedIn:_(),isAdmin:(p==null?void 0:p.is_admin)===!0})){const n=t==="admin"?"admin.html":t==="faq"?"preguntas-frecuentes.html":null,o=document.createElement(n?"a":"button");o.className="app-menu-action",o.dataset.appMenuAction=t,o.textContent=a[t],n?o.href=pe(n):o.type="button",o.addEventListener("click",()=>{var i;le(),t==="logout"&&Ye(),t==="permissions"&&(typeof((i=window.__vyneural)==null?void 0:i.openPermissions)=="function"?window.__vyneural.openPermissions():window.location.href=pe("index.html")+"#permisos")}),e.append(o)}}function N(){var A;const e=La();if(!e)return;if(e.innerHTML="",kt()){Zt(e),de();return}if(!_()){const l=document.createElement("button");l.type="button",l.className="auth-nav-btn",l.innerHTML=`${Xt}<span>Iniciar sesión</span>`,l.addEventListener("click",()=>He("login")),e.appendChild(l),de();return}const a=(p==null?void 0:p.display_name)||(p==null?void 0:p.username)||((A=p==null?void 0:p.email)==null?void 0:A.split("@")[0])||"Cuenta",t=ie((a[0]||"?").toUpperCase()),n=document.createElement("div");n.className="auth-chip-wrap";const o=document.createElement("button");o.type="button",o.className="auth-chip",o.setAttribute("aria-expanded","false"),o.setAttribute("aria-haspopup","menu"),o.innerHTML=`<span class="auth-avatar" aria-hidden="true">${t}</span><span class="auth-chip-name">${ie(a)}</span>`;const i=document.createElement("div");i.className="auth-menu",i.setAttribute("role","menu"),i.hidden=!0;const r=document.createElement("div");if(r.className="auth-menu-who",r.innerHTML=`<b>${ie(a)}</b><small>${ie((p==null?void 0:p.email)||"")}</small>`,i.appendChild(r),p&&p.email_verified===!1){const l=document.createElement("button");l.type="button",l.className="auth-menu-item auth-menu-warn",l.setAttribute("role","menuitem"),l.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg><span>Confirmar mi correo</span>',l.addEventListener("click",()=>{y(),He("unverified")}),i.appendChild(l)}const c=document.createElement("button");if(c.type="button",c.className="auth-menu-item",c.setAttribute("role","menuitem"),c.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg><span>Mi cuenta</span>',c.addEventListener("click",()=>{y(),!window.location.pathname.replace(/\/+$/,"").endsWith("/cuenta")&&(window.location.href="/cuenta")}),i.appendChild(c),p&&p.is_admin){const l=document.createElement("button");l.type="button",l.className="auth-menu-item",l.setAttribute("role","menuitem"),l.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/></svg><span>Panel de admin</span>',l.addEventListener("click",()=>{y(),window.location.href="/admin"}),i.appendChild(l)}const u=document.createElement("button");u.type="button",u.className="auth-menu-item",u.setAttribute("role","menuitem"),u.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg><span>Tu rutina</span>',u.addEventListener("click",()=>{y(),!window.location.pathname.replace(/\/+$/,"").endsWith("/rutina")&&(window.location.href="/rutina")}),i.appendChild(u);const d=document.createElement("button");d.type="button",d.className="auth-menu-item",d.setAttribute("role","menuitem"),d.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg><span>Permisos</span>',d.addEventListener("click",()=>{var l;if(y(),typeof((l=window.__vyneural)==null?void 0:l.openPermissions)=="function"){window.__vyneural.openPermissions();return}window.location.href="/#permisos"}),i.appendChild(d);const m=document.createElement("button");m.type="button",m.className="auth-menu-item",m.setAttribute("role","menuitem"),m.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 2-3 4"/><path d="M12 17h.01"/></svg><span>FAQ</span>',m.addEventListener("click",()=>{y(),!window.location.pathname.replace(/\/+$/,"").endsWith("/preguntas-frecuentes")&&(window.location.href="/preguntas-frecuentes")}),i.appendChild(m);const g=document.createElement("button");g.type="button",g.className="auth-menu-item auth-menu-danger",g.setAttribute("role","menuitem"),g.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg><span>Cerrar sesión</span>',g.addEventListener("click",()=>{y(),Ye()}),i.appendChild(g);function y(){i.hidden=!0,o.setAttribute("aria-expanded","false")}o.addEventListener("click",l=>{l.stopPropagation(),i.hidden=!i.hidden,o.setAttribute("aria-expanded",String(!i.hidden))}),document.addEventListener("click",l=>{n.contains(l.target)||y()}),document.addEventListener("keydown",l=>{l.key==="Escape"&&y()}),n.append(o,i),e.appendChild(n),de()}function ie(e){return String(e??"").replace(/[&<>"']/g,a=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[a])}function en(){return`
  <div class="auth-modal hidden" id="auth-modal" role="dialog" aria-modal="true" aria-label="Iniciar sesión o crear cuenta">
    <div class="auth-card">
      <div class="auth-head">
        <span class="auth-logo"><img src="${location.protocol==="file:"?"./icons/icon-192.png":"/icons/icon-192.png"}" width="42" height="42" alt=""></span>
        <div class="auth-title-wrap">
          <h3 id="auth-title">Iniciar sesión</h3>
          <p id="auth-sub">Tu cuenta sincroniza favoritos, frecuencias y rutinas entre dispositivos.</p>
        </div>
        <button type="button" class="auth-close" id="auth-close" aria-label="Cerrar">✕</button>
      </div>

      <!-- Vista: login / register -->
      <div id="auth-view-form">
        <div class="auth-tabs" role="tablist" aria-label="Autenticación">
          <button type="button" class="auth-tab active" data-mode="login" role="tab" aria-selected="true">Iniciar sesión</button>
          <button type="button" class="auth-tab" data-mode="register" role="tab" aria-selected="false">Crear cuenta</button>
        </div>

        <form id="auth-form" novalidate>
          <div class="auth-field">
            <label for="auth-email">Email</label>
            <input id="auth-email" name="email" type="email" inputmode="email" autocomplete="email" required placeholder="vos@ejemplo.com" />
          </div>

          <div class="auth-field" id="auth-username-field" hidden>
            <label for="auth-username">Nombre de usuario <em>(opcional)</em></label>
            <input id="auth-username" name="username" type="text" autocomplete="username" placeholder="ej: meditador88 (letras, números, . _ -)" />
          </div>

          <div class="auth-field" id="auth-display-field" hidden>
            <label for="auth-display">Nombre para mostrar <em>(opcional)</em></label>
            <input id="auth-display" name="display_name" type="text" autocomplete="name" maxlength="128" placeholder="Cómo te llamamos" />
          </div>

          <div class="auth-field">
            <label for="auth-password">Contraseña</label>
            <div class="auth-pw">
              <input id="auth-password" name="password" type="password" autocomplete="current-password" required />
              <button type="button" class="auth-pw-toggle" id="auth-pw-toggle" aria-label="Mostrar contraseña" tabindex="-1">👁</button>
            </div>
            <small class="auth-hint hidden" id="auth-pw-hint">Mínimo 8 caracteres, con letras y números.</small>
          </div>

          <div class="auth-field" id="auth-confirm-field" hidden>
            <label for="auth-confirm">Repetir contraseña</label>
            <div class="auth-pw">
              <input id="auth-confirm" name="confirm" type="password" autocomplete="new-password" />
            </div>
          </div>

          <div class="auth-field" id="auth-coupon-field" hidden>
            <label for="auth-coupon">Código de referido <em>(opcional)</em></label>
            <input id="auth-coupon" name="coupon_code" type="text" maxlength="32" autocapitalize="characters" placeholder="ej: 29" />
            <small class="auth-hint">Si tenés uno, activá 1 mes de Premium gratis al elegir un plan Mensual o Anual — también podés activarlo después desde tu cuenta.</small>
          </div>

          <div class="auth-terms" id="auth-terms-field" hidden>
            <label class="auth-check">
              <input id="auth-terms" type="checkbox" required />
              <span>Acepto los <a href="/terminos" target="_blank" rel="noopener noreferrer">Términos y condiciones</a> y la <a href="/privacidad" target="_blank" rel="noopener noreferrer">Política de privacidad</a>.</span>
            </label>
            <label class="auth-check">
              <input id="auth-age-18" type="checkbox" required />
              <span>Declaro que soy mayor de 18 años.</span>
            </label>
            <label class="auth-check">
              <input id="auth-marketing-consent" type="checkbox" />
              <span>Quiero recibir novedades y contenido de Vyneural por correo. Es opcional; confirmaré mi suscripción desde un correo de doble confirmación y podré darme de baja cuando quiera.</span>
            </label>
          </div>

          <div class="auth-error hidden" id="auth-error" role="alert"></div>

          <button type="submit" class="auth-submit" id="auth-submit">Iniciar sesión</button>
          <button type="button" class="auth-link" id="auth-forgot-link">¿Olvidaste tu contraseña?</button>
        </form>
      </div>

      <!-- Vista: olvidé mi contraseña -->
      <div id="auth-view-forgot" hidden>
        <form id="forgot-form" novalidate>
          <p class="auth-view-text">
            Ingresá el email de tu cuenta y te enviamos un enlace para
            restablecer la contraseña (válido por 30 minutos).
          </p>
          <div class="auth-field">
            <label for="forgot-email">Email</label>
            <input id="forgot-email" name="email" type="email" inputmode="email" autocomplete="email" required placeholder="vos@ejemplo.com" />
          </div>
          <div class="auth-error hidden" id="forgot-error" role="alert"></div>
          <button type="submit" class="auth-submit" id="forgot-submit">Enviar enlace</button>
          <button type="button" class="auth-link" id="forgot-back">← Volver a iniciar sesión</button>
        </form>
      </div>

      <!-- Vista: revisá tu correo (post-registro / forgot) -->
      <div id="auth-view-sent" hidden>
        <div class="auth-success">
          <span class="auth-success-ico">📬</span>
          <h3 id="sent-title">Revisá tu correo</h3>
          <p id="sent-text">Te enviamos un enlace de confirmación.</p>
          <button type="button" class="auth-link auth-link-center" id="sent-resend">¿No llegó? Reenviar</button>
          <button type="button" class="auth-submit" id="sent-done">Entendido</button>
        </div>
      </div>

      <!-- Vista: segundo factor (2FA / TOTP) -->
      <div id="auth-view-totp" hidden>
        <form id="totp-form" novalidate>
          <p class="auth-view-text" id="totp-intro">
            Tu cuenta tiene verificación en dos pasos. Abrí tu app de
            autenticación e ingresá el código de 6 dígitos.
          </p>
          <div class="auth-field" id="totp-code-field">
            <label for="totp-code">Código de verificación</label>
            <input id="totp-code" name="code" type="text" inputmode="numeric" autocomplete="one-time-code"
                   placeholder="000000" aria-describedby="totp-error" aria-invalid="false" />
          </div>
          <div class="auth-field" id="totp-recovery-field" hidden>
            <label for="totp-recovery">Código de recuperación</label>
            <input id="totp-recovery" name="recovery_code" type="text" autocomplete="off"
                   maxlength="32" placeholder="ABCDE-FGHJK-LMNPQ-RSTUV" />
            <small class="auth-hint">Es uno de los que guardaste al activar la verificación en dos pasos. Cada uno sirve una sola vez.</small>
          </div>
          <div class="auth-error hidden" id="totp-error" role="alert"></div>
          <button type="submit" class="auth-submit" id="totp-submit">Verificar</button>
          <button type="button" class="auth-link" id="totp-toggle-recovery">Usar un código de recuperación</button>
          <button type="button" class="auth-link" id="totp-back">← Volver a iniciar sesión</button>
        </form>
      </div>

      <!-- Vista: login bloqueado por verificación pendiente -->
      <div id="auth-view-unverified" hidden>
        <div class="auth-success">
          <span class="auth-success-ico">📬</span>
          <h3>Confirmá tu correo</h3>
          <p id="unverified-text">
            Para proteger tu cuenta, tenés que confirmar el correo antes de
            iniciar sesión. Te enviamos el enlace de confirmación.
          </p>
          <button type="button" class="auth-submit" id="unverified-resend">Reenviar correo</button>
          <button type="button" class="auth-link auth-link-center" id="unverified-close">Entendido</button>
        </div>
      </div>

      <p class="auth-foot">
        Sin backend configurado la app sigue funcionando igual: esta cuenta es
        opcional y solo sincroniza tus datos.
      </p>
    </div>
  </div>`}function an(){document.getElementById("auth-modal")||(Pe=document.createElement("div"),Pe.innerHTML=en(),document.body.appendChild(Pe.firstElementChild),x(document.getElementById("auth-modal")),tn())}function tn(){const e=document.getElementById("auth-modal");if(!e)return;const a=()=>{e.classList.add("hidden"),R&&(R=null,E("login"))};e.querySelector("#auth-close").addEventListener("click",a),e.addEventListener("click",i=>{i.target===e&&a()}),document.addEventListener("keydown",i=>{i.key==="Escape"&&!e.classList.contains("hidden")&&a()}),e.querySelectorAll(".auth-tab").forEach(i=>{i.addEventListener("click",()=>E(i.dataset.mode))});const t=e.querySelector("#auth-password"),n=e.querySelector("#auth-pw-toggle");n.addEventListener("click",()=>{const i=t.type==="password";t.type=i?"text":"password",n.textContent=i?"🙈":"👁",n.setAttribute("aria-label",v(i?"Ocultar contraseña":"Mostrar contraseña"))}),e.querySelector("#auth-form").addEventListener("submit",sn),e.querySelector("#forgot-form").addEventListener("submit",cn),e.querySelector("#totp-form").addEventListener("submit",on);const o=e.querySelector("#totp-code");Et(o,{errorId:"totp-error"}),e.querySelector("#totp-toggle-recovery").addEventListener("click",()=>{b=!b,xa()}),e.querySelector("#totp-back").addEventListener("click",()=>{R=null,E("login")}),e.querySelector("#auth-forgot-link").addEventListener("click",()=>E("forgot")),e.querySelector("#forgot-back").addEventListener("click",()=>E("login")),e.querySelector("#sent-resend").addEventListener("click",()=>la()),e.querySelector("#sent-done").addEventListener("click",a),e.querySelector("#unverified-resend").addEventListener("click",()=>la()),e.querySelector("#unverified-close").addEventListener("click",a)}function E(e){const a=document.getElementById("auth-modal");if(!a)return;const t=h;h=["register","forgot","sent","unverified","totp"].includes(e)?e:"login";const o=h==="login"||h==="register";if(a.querySelector("#auth-view-form").hidden=!o,a.querySelector("#auth-view-forgot").hidden=h!=="forgot",a.querySelector("#auth-view-sent").hidden=h!=="sent",a.querySelector("#auth-view-unverified").hidden=h!=="unverified",a.querySelector("#auth-view-totp").hidden=h!=="totp",a.querySelector(".auth-foot").style.display=o?"":"none",h==="totp"&&(a.querySelector("#auth-title").textContent=S("Verificación en dos pasos","Two-step verification"),a.querySelector("#auth-sub").textContent=S("Un paso más para confirmar que sos vos.","One more step to confirm it is you.")),!o){j(null),X(null),M(null);return}a.querySelectorAll(".auth-tab").forEach(r=>{const s=r.dataset.mode===h;r.classList.toggle("active",s),r.setAttribute("aria-selected",String(s))});const i=h==="register";i&&t!==h&&!a.classList.contains("hidden")&&G("signup_viewed"),a.querySelector("#auth-username-field").hidden=!i,a.querySelector("#auth-display-field").hidden=!i,a.querySelector("#auth-confirm-field").hidden=!i,a.querySelector("#auth-coupon-field").hidden=!i,a.querySelector("#auth-terms-field").hidden=!i,a.querySelector("#auth-title").textContent=v(i?"Crear cuenta":"Iniciar sesión"),a.querySelector("#auth-sub").textContent=i?S("Creá tu cuenta gratis y confirmá tu correo. Podés sincronizar favoritos entre dispositivos al iniciar sesión.","Create a free account and confirm your email. Sync favorites across devices when signed in."):S("Tu cuenta sincroniza favoritos, frecuencias y rutinas entre dispositivos.","Your account syncs favorites, frequencies and routines across devices."),a.querySelector("#auth-submit").textContent=v(i?"Crear cuenta":"Iniciar sesión"),a.querySelector("#auth-password").autocomplete=i?"new-password":"current-password",a.querySelector("#auth-pw-hint").classList.toggle("hidden",!i),a.querySelector("#auth-forgot-link").style.display=i?"none":"",j(null),X(null)}function j(e){const a=document.getElementById("auth-modal");if(!a)return;const t=a.querySelector("#auth-error");t.textContent=e||"",t.classList.toggle("hidden",!e)}function X(e){const a=document.getElementById("auth-modal");if(!a)return;const t=a.querySelector("#forgot-error");t.textContent=e||"",t.classList.toggle("hidden",!e)}function M(e){const a=document.getElementById("auth-modal");if(!a)return;const t=a.querySelector("#totp-error");t&&(t.textContent=e||"",t.classList.toggle("hidden",!e),Ct(a.querySelector("#totp-code"),!!e&&!b))}function xa(){const e=document.getElementById("auth-modal");if(!e)return;const a=e.querySelector("#totp-code-field"),t=e.querySelector("#totp-recovery-field"),n=e.querySelector("#totp-toggle-recovery"),o=e.querySelector("#totp-intro");a.hidden=b,t.hidden=!b,b?(e.querySelector("#totp-code").value="",wa(e.querySelector("#totp-code"))):e.querySelector("#totp-recovery").value="",n.textContent=b?S("Usar el código de mi app de autenticación","Use my authenticator app code"):v("Usar un código de recuperación"),o.textContent=b?S("Ingresá uno de los códigos de recuperación que guardaste al activar la verificación en dos pasos.","Enter one of the recovery codes you saved when enabling two-step verification."):S("Tu cuenta tiene verificación en dos pasos. Abrí tu app de autenticación e ingresá el código de 6 dígitos.","Your account uses two-step verification. Open your authenticator app and enter the 6-digit code."),M(null),setTimeout(()=>{const i=e.querySelector(b?"#totp-recovery":"#totp-code");i&&i.focus()},30)}function nn(e){R=e,b=!1,E("totp");const a=document.getElementById("auth-modal");a&&(a.querySelector("#totp-code").value="",wa(a.querySelector("#totp-code")),a.querySelector("#totp-recovery").value="",a.classList.remove("hidden")),xa()}async function on(e){e.preventDefault();const a=document.getElementById("auth-modal");if(!a)return;if(!R){E("login"),j("La verificación venció. Volvé a iniciar sesión.");return}const t=a.querySelector("#totp-code").value.replace(/\s+/g,""),n=a.querySelector("#totp-recovery").value.trim();if(b){if(!n)return M("Ingresá uno de tus códigos de recuperación.")}else if(!/^\d{6}$/.test(t))return M("El código son 6 dígitos.");const o=a.querySelector("#totp-submit");o.disabled=!0,o.textContent="Verificando…",M(null);const i=setTimeout(()=>{o.textContent="Despertando el servidor… puede tardar unos segundos"},Ke);try{await Wa(b?{challenge_token:R,recovery_code:n}:{challenge_token:R,code:t}),G("login_succeeded"),R=null,await ee(),a.classList.add("hidden"),N(),k(),document.dispatchEvent(new CustomEvent("vyneural:auth",{detail:{type:"login"}})),Da()}catch(r){r&&r.status===401?M(b?"Ese código de recuperación no es válido o ya se usó. Probá con otro.":"El código no es correcto o venció. Revisá el código actual de tu app e intentá de nuevo."):M(we(r))}finally{clearTimeout(i),o.disabled=!1,o.textContent="Verificar"}}function rn(){const e=document.getElementById("auth-modal"),a=e.querySelector("#auth-email").value.trim(),t=e.querySelector("#auth-password").value;if(!_a.test(a))return"Ingresá un email válido.";const n=Yt(t);if(n)return n;if(h==="register"){const o=e.querySelector("#auth-username").value.trim();if(o&&!Kt.test(o))return"El nombre de usuario solo puede tener letras, números, puntos, guiones y guiones bajos (3 a 64 caracteres).";if(e.querySelector("#auth-confirm").value!==t)return"Las contraseñas no coinciden.";if(!e.querySelector("#auth-terms").checked)return"Tenés que aceptar los Términos y condiciones para crear la cuenta.";if(!e.querySelector("#auth-age-18").checked)return"Tenés que confirmar que sos mayor de 18 años para crear una cuenta."}return null}const Ke=4e3;function ua(e){const a=document.getElementById("auth-modal");if(!a)return;const t=a.querySelector("#auth-submit");t.disabled=e,t.classList.toggle("auth-pending",e),t.textContent=e?h==="register"?"Creando cuenta…":"Ingresando…":h==="register"?"Crear cuenta":"Iniciar sesión",clearTimeout(ze),ze=null,e&&(ze=setTimeout(()=>{t.textContent="Despertando el servidor… puede tardar unos segundos"},Ke))}async function sn(e){var i;e.preventDefault();const a=document.getElementById("auth-modal"),t=a.querySelector("#auth-email").value.trim(),n=a.querySelector("#auth-password").value,o=rn();if(o){j(o);return}ua(!0),j(null);try{if(h==="register"){const r=a.querySelector("#auth-username").value.trim()||void 0,s=a.querySelector("#auth-display").value.trim()||void 0,c=a.querySelector("#auth-coupon").value.trim()||void 0,u=G("signup_submitted");await Ua({email:t,password:n,username:r,display_name:s,coupon_code:c,marketing_consent:((i=a.querySelector("#auth-marketing-consent"))==null?void 0:i.checked)===!0}),u&&G("signup_acknowledged"),Ma({title:"Casi listo: revisá tu correo",text:`Te enviamos un correo a ${t}. Abrilo para terminar y después iniciá sesión. Revisá también el spam.`,resend:!1})}else{let r;try{r=await ja({email:t,password:n})}catch(s){if(s&&s.status===403){await ee(),N(),k(),E("unverified");return}throw s}if(r&&r.requires_totp){nn(r.challenge_token);return}G("login_succeeded"),await ee(),a.classList.add("hidden"),N(),k(),document.dispatchEvent(new CustomEvent("vyneural:auth",{detail:{type:"login"}})),Da()}}catch(r){j(we(r))}finally{ua(!1)}}async function cn(e){e.preventDefault();const a=document.getElementById("auth-modal"),t=a.querySelector("#forgot-email").value.trim();if(!_a.test(t)){X("Ingresá un email válido.");return}const n=a.querySelector("#forgot-submit"),o=n.textContent;n.disabled=!0,X(null);const i=setTimeout(()=>{n.textContent="Despertando el servidor… puede tardar unos segundos"},Ke);try{await Qa(t),Ma({title:"Revisá tu correo",text:"Si esa cuenta existe, te enviamos un enlace para restablecer tu contraseña (válido por 30 minutos).",resend:!1})}catch(r){X(we(r))}finally{clearTimeout(i),n.disabled=!1,n.textContent=o}}function Ma({title:e,text:a,resend:t}){const n=document.getElementById("auth-modal");n&&(E("sent"),n.querySelector("#sent-title").textContent=e||"Revisá tu correo",n.querySelector("#sent-text").textContent=a||"",n.querySelector("#sent-resend").style.display="none")}async function la(){if(!_()){oe("Para reenviarte el correo necesitamos tu sesión abierta, y todavía no la tenés. Buscá el correo de confirmación que ya te mandamos (revisá el spam) o escribinos por Instagram (@vyneural.cl) y lo resolvemos.",!0);return}const e=document.getElementById("auth-modal"),a=e&&e.querySelector("#unverified-resend, #sent-resend");a&&(a.disabled=!0,a.dataset.resendLabel=a.textContent,a.textContent="Enviando…");try{const t=await Ya();t&&t.email_sent===!1?oe("No pudimos enviar el correo: el servidor de correo no está funcionando en este momento. Escribinos por Instagram (@vyneural.cl) y te ayudamos.",!0):oe("Correo reenviado. Revisá tu bandeja (y el spam).",!1)}catch(t){oe(we(t),!0)}finally{a&&(a.textContent=a.dataset.resendLabel||a.textContent,a.disabled=!1)}}function oe(e,a){const t=document.getElementById("auth-modal");if(!t)return;const n=t.querySelector("#auth-view-sent"),o=t.querySelector("#sent-title"),i=t.querySelector("#sent-text"),r=t.querySelector("#sent-resend"),s=!n.hidden;o.textContent=a?"No se pudo reenviar":"Correo reenviado",i&&(i.textContent=e,i.classList.toggle("auth-resend-error",!!a)),r&&(r.style.display=a||s?"":"none"),s||E("sent")}function un(e,a){return e&&e.detail||a}function we(e){const a=e&&e.status,t=un(e,"");return a===429?"Demasiados intentos. Esperá un momento y volvé a intentar.":a===409?/verificad/i.test(t)?"Tu correo ya está confirmado. Iniciá sesión normalmente.":"Ese nombre de usuario ya está en uso. Probá con otro.":a===401?"Email o contraseña incorrectos.":a===404||a>=500?"El servidor de cuentas no está disponible en este momento. Intentá en unos minutos o escribinos por Instagram (@vyneural.cl).":a===403?/confirmá tu correo/i.test(t)?"Tenés que confirmar tu correo para iniciar sesión. Revisá tu bandeja.":"Tu cuenta está inactiva. Contactanos por Instagram (@vyneural.cl).":a===422?/contraseña/i.test(t)?"La contraseña debe tener al menos 8 caracteres e incluir letras y números.":/email/i.test(t)?"Ingresá un email válido.":/username/i.test(t)?"El nombre de usuario no es válido (letras, números, . _ -, 3 a 64 caracteres).":"Revisá los datos ingresados.":a===0?"No hay conexión con el servidor. Revisá tu conexión e intentá de nuevo.":t&&typeof t=="string"?t.slice(0,200):"Algo salió mal. Intentá de nuevo."}async function ee(){if(!_()){p=null;return}try{p=await Ka()}catch{p=null}}async function ln(){const e=[3e3,6e3,12e3,2e4,3e4,3e4,3e4,3e4,3e4,3e4,3e4,3e4,3e4];for(let a=0;;a++){if(await ee(),p||!_()||a>=e.length)return;await new Promise(t=>setTimeout(t,e[a]))}}function Da(){const e=pt().catch(()=>!1);Promise.all([e,Sa().catch(()=>!1)]).catch(()=>{}),Va()}const Oa="vyneural_push_banner_dismissed";function dn(){try{return localStorage.getItem(Oa)==="true"}catch{return!1}}function da(){try{localStorage.setItem(Oa,"true")}catch{}}function mn(){return typeof window<"u"&&!!(window.AndroidBridge||window.AndroidBridgeNative)}function pn(){if(document.getElementById("vyneural-push-banner"))return;const e=document.createElement("div");e.id="vyneural-push-banner",e.className="push-banner",e.innerHTML=`
    <span class="push-banner-text">🔔 Activá notificaciones para que tus recordatorios avisen aunque cierres el navegador.</span>
    <span class="push-banner-actions">
      <button type="button" class="push-banner-btn" id="push-banner-accept">Activar</button>
      <button type="button" class="push-banner-btn push-banner-btn-ghost" id="push-banner-dismiss">Ahora no</button>
    </span>`,document.body.appendChild(e);const a=()=>e.remove();e.querySelector("#push-banner-dismiss").addEventListener("click",()=>{da(),a()}),e.querySelector("#push-banner-accept").addEventListener("click",async t=>{const n=t.currentTarget;n.disabled=!0,n.textContent="Activando…",await Fe().catch(()=>{}),da(),a()})}async function Va(){if(!mn()&&!(typeof Notification>"u"||!("serviceWorker"in navigator)||!("PushManager"in window))){if(Notification.permission==="granted"){Fe().catch(()=>{});return}if(!(Notification.permission!=="default"||dn())&&!(typeof location<"u"&&location.pathname.replace(/\/+$/,"")==="/cuenta")){try{const e=await va();if(!e||!e.configured)return}catch{return}pn()}}}function ma(){he(),p=null,N(),k(),document.dispatchEvent(new CustomEvent("vyneural:auth",{detail:{type:"logout"}}))}async function Ye(){try{await Ja()}catch{he()}p=null,N(),k(),document.dispatchEvent(new CustomEvent("vyneural:auth",{detail:{type:"logout"}}))}function He(e){an();const a=document.getElementById("auth-modal");if(!a)return;const t=a.classList.contains("hidden");E(e||"login"),a.classList.remove("hidden"),t&&h==="register"&&G("signup_viewed"),Qt(),setTimeout(()=>{const n=h==="forgot"?a.querySelector("#forgot-email"):h==="totp"?a.querySelector("#totp-code"):a.querySelector("#auth-email");n&&n.focus()},30)}function pa(){La(),N(),k(),_()&&(ln().finally(()=>{N(),k(),Sa().catch(()=>{})}),Va()),window.__vyneuralAuth={open:He,onAuthChange:$t,isLoggedIn:_,getProfile:()=>p,refresh:()=>ee().then(()=>{N(),k()}),logout:Ye,expireSession:ma},document.addEventListener("vyneural:session-expired",ma)}typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?document.addEventListener("DOMContentLoaded",pa,{once:!0}):pa());export{Wn as $,Et as A,hn as B,gn as C,wa as D,_a as E,vn as F,yn as G,Cn as H,En as I,T as J,Mn as K,In as L,Ct as M,Fn as N,Bn as O,Yn as P,ti as Q,ft as R,I as S,x as T,ni as U,G as V,Be as W,Pn as X,Jn as Y,v as Z,Ga as _,Qn as a,Kn as a0,Gn as a1,pt as a2,$n as a3,Xn as a4,me as a5,ii as a6,fe as a7,w as a8,Hn as a9,Un as aa,zn as ab,Sn as ac,bn as ad,ai as ae,ve as af,Ie as ag,jn as ah,Vn as ai,Ge as aj,ye as ak,kt as al,ri as am,Zn as an,ei as ao,oi as ap,si as aq,Pt as ar,$a as as,Xa as at,gt as b,Nn as c,Ln as d,un as e,ya as f,xn as g,qn as h,Dn as i,ht as j,ot as k,kn as l,Ka as m,On as n,Se as o,va as p,Tn as q,yt as r,Fe as s,S as t,_n as u,Rn as v,Ya as w,An as x,Yt as y,wn as z};
