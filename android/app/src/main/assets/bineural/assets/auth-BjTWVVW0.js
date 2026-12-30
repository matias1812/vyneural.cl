import{post as p,clearSession as he,cachedGet as fe,storeSession as ma,patch as pa,get as L,del as ae,getAccessToken as q,request as Va}from"./client-BqnjU3_8.js";typeof document<"u"&&typeof CSS<"u"&&CSS.supports("selector(select:open)")&&document.addEventListener("keydown",e=>{e.key==="Escape"&&document.querySelector("select:open")&&e.stopImmediatePropagation()},!0);const Ha="modulepreload",Oa=function(e,a){return new URL(e,a).href},Ye={},pt=function(a,n,t){let i=Promise.resolve();if(n&&n.length>0){let r=function(u){return Promise.all(u.map(h=>Promise.resolve(h).then(g=>({status:"fulfilled",value:g}),g=>({status:"rejected",reason:g}))))};const s=document.getElementsByTagName("link"),c=document.querySelector("meta[property=csp-nonce]"),l=(c==null?void 0:c.nonce)||(c==null?void 0:c.getAttribute("nonce"));i=r(n.map(u=>{if(u=Oa(u,t),u in Ye)return;Ye[u]=!0;const h=u.endsWith(".css"),g=h?'[rel="stylesheet"]':"";if(!!t)for(let d=s.length-1;d>=0;d--){const ne=s[d];if(ne.href===u&&(!h||ne.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${u}"]${g}`))return;const S=document.createElement("link");if(S.rel=h?"stylesheet":Ha,h||(S.as="script"),S.crossOrigin="",S.href=u,l&&S.setAttribute("nonce",l),document.head.appendChild(S),h)return new Promise((d,ne)=>{S.addEventListener("load",d),S.addEventListener("error",()=>ne(new Error(`Unable to preload CSS for ${u}`)))})}))}function o(r){const s=new Event("vite:preloadError",{cancelable:!0});if(s.payload=r,window.dispatchEvent(s),!s.defaultPrevented)throw r}return i.then(r=>{for(const s of r||[])s.status==="rejected"&&o(s.reason);return a().catch(o)})};async function Ba({email:e,password:a,username:n,display_name:t,coupon_code:i,marketing_consent:o=!1}){return p("/api/v1/auth/register",{email:e,password:a,username:n,display_name:t,coupon_code:i,marketing_consent:o===!0})}async function ja({email:e,password:a}){const n=await p("/api/v1/auth/login",{email:e,password:a});return n&&n.requires_totp||ma(n),n}async function Fa({challenge_token:e,code:a,recovery_code:n}){const t=await p("/api/v1/auth/login/verify-totp",{challenge_token:e,code:a||void 0,recovery_code:n||void 0});return ma(t),t}async function ht(){return p("/api/v1/auth/2fa/enroll")}async function ft(e){return p("/api/v1/auth/2fa/confirm",{code:e})}async function gt({password:e,code:a,recovery_code:n}){return p("/api/v1/auth/2fa/disable",{password:e,code:a||void 0,recovery_code:n||void 0})}async function yt(e){return p("/api/v1/auth/2fa/recovery-codes/regenerate",{password:e})}async function Ga(){try{const e=localStorage.getItem("vyneural_refresh_token");e&&await p("/api/v1/auth/logout",{refresh_token:e})}catch{}finally{he()}}async function Wa(){return fe("/api/v1/auth/me")}async function vt(e){return p("/api/v1/auth/verify-email",{token:e})}async function Ua(){return p("/api/v1/auth/resend-verification")}async function Ka(e){return p("/api/v1/auth/forgot-password",{email:e})}async function bt(e,a){return p("/api/v1/auth/reset-password",{token:e,password:a})}async function wt(e,a){return p("/api/v1/users/me/password",{current_password:e,new_password:a})}async function St({display_name:e,email:a,current_password:n}={}){return pa("/api/v1/users/me",{display_name:e,email:a,current_password:n})}async function At(e){const a=await p("/api/v1/users/me/delete",{password:e});return he(),a}async function Et(){return L("/api/v1/users/me/export")}async function Ct(){return L("/api/v1/payments/plans")}async function qt(e){return p("/api/v1/payments/create",{plan:e})}async function Pt(){return L("/api/v1/payments/status")}async function zt(e){return p("/api/v1/payments/coupon/redeem",{code:e})}async function Tt(e){return L(`/api/v1/payments/coupon/lookup?code=${encodeURIComponent(e)}`)}async function kt(){return p("/api/v1/payments/coupon/cancel")}async function It(){return L("/api/v1/admin/coupons")}async function Rt({code:e,label:a,trial_days:n,max_redemptions:t,commission_rate:i}){return p("/api/v1/admin/coupons",{code:e,label:a,trial_days:n,max_redemptions:t,commission_rate:i})}async function Nt(e,a){return pa(`/api/v1/admin/coupons/${encodeURIComponent(e)}`,a)}async function xt(e){return ae(`/api/v1/admin/coupons/${encodeURIComponent(e)}`)}async function Lt(e,a){const n=new URLSearchParams;e&&n.set("from_date",e),a&&n.set("to_date",a);const t=n.toString();return L(`/api/v1/admin/coupons/sales${t?`?${t}`:""}`)}async function _t(e,a=!1){return p("/api/v1/payments/oneclick/inscribe",{plan:e,force_new_card:a})}async function Mt(){return L("/api/v1/payments/oneclick/status")}async function Dt(){return ae("/api/v1/payments/oneclick")}async function Vt(e,a){return p("/api/v1/payments/google-play/verify",{purchase_token:e,product_id:a})}async function Ht(e){return p("/api/v1/payments/coupon/google-play-code",{plan:e})}const Ot={monthly:"premium_monthly",annual:"premium_annual",lifetime:"premium_lifetime"},Bt="com.vyneural.bineural",Ja=Object.freeze(["GET_PLATFORM_CAPABILITIES","START_BACKGROUND_AUDIO","STOP_BACKGROUND_AUDIO","PAUSE_BACKGROUND_AUDIO","RESUME_BACKGROUND_AUDIO","SCHEDULE_ALARM","CANCEL_ALARM","REQUEST_NOTIFICATION_PERMISSION","REQUEST_EXACT_ALARM_PERMISSION","REQUEST_IGNORE_BATTERY_OPTIMIZATIONS","REQUEST_AUTOSTART_SETTINGS","OPEN_EXPERIMENT","OPEN_SETTINGS","SET_FULLSCREEN","SET_ORIENTATION","TEST_NOTIFICATION","SAVE_ICS","SET_WAVE","SET_AUDIO_LEVEL","RETUNE_BACKGROUND_AUDIO","GET_AUDIO_STATE","GET_MEDIA_SESSION_STATE","GET_NAV_STATE","OPEN_NOTIFICATION_SETTINGS","OPEN_ALARM_CHANNEL_SETTINGS","OPEN_DND_ACCESS_SETTINGS","SESSION_END","START_PLAY_PURCHASE","PICK_ALARM_SOUND","CHECK_PLAY_PURCHASES"]);function Oe(e={}){if(e.bridge!==void 0){const i=e.bridge;return!i||typeof i.postMessage!="function"?null:{present:!0,platform:"android",version:typeof i.version=="string"&&i.version?i.version:"unknown"}}if(typeof window>"u")return null;const a=window.AndroidBridge,n=window.AndroidBridgeNative,t=a&&typeof a.postMessage=="function"?a:n;return!t||typeof t.postMessage!="function"?null:{present:!0,platform:"android",version:typeof t.version=="string"&&t.version?t.version:"unknown"}}function Ya(e,a){if(typeof e!="string"||!Ja.includes(e))return{ok:!1,error:"DENIED"};if(a!=null){if(typeof a!="object"||Array.isArray(a))return{ok:!1,error:"INVALID"};try{JSON.stringify(a)}catch{return{ok:!1,error:"INVALID"}}for(const n of Object.keys(a))if(!/^[A-Za-z0-9_]+$/.test(n))return{ok:!1,error:"INVALID"}}return{ok:!0,command:e}}function jt(e){try{if(!e||!e.ok)return null;let a=e.response;return typeof a=="string"&&(a=JSON.parse(a)),a&&typeof a=="object"&&a.data?a.data:null}catch{return null}}function Se(e){if(!e||typeof e.getPlatformInfo!="function")return null;try{const a=e.getPlatformInfo();if(typeof a=="string")try{return JSON.parse(a)}catch{return null}return a&&typeof a=="object"?a:null}catch{return null}}const Qa=300*1e3;let $a=0;const K=new Map;typeof window<"u"&&!window.__vyneuralPlayPurchaseResponse&&(window.__vyneuralPlayPurchaseResponse=(e,a)=>{const n=K.get(e);if(!n)return;K.delete(e),clearTimeout(n.timer);let t=null;try{t=JSON.parse(a)}catch{t=null}if(!t){n.reject(new Error("BRIDGE_ERROR"));return}n.resolve(t)});function Ft(e,a=!0){return new Promise((n,t)=>{if(typeof window>"u"){t(new Error("NOT_SUPPORTED"));return}const i=window.AndroidBridgeNative;if(!i||typeof i.postMessage!="function"){t(new Error("NOT_SUPPORTED"));return}const o=++$a,r=setTimeout(()=>{K.delete(o),t(new Error("TIMEOUT"))},Qa);K.set(o,{resolve:n,reject:t,timer:r});let s=null;try{s=i.postMessage(JSON.stringify({command:"START_PLAY_PURCHASE",payload:{id:o,productId:e,isSubscription:a}}))}catch{s=null}let c=null;try{c=typeof s=="string"?JSON.parse(s):s}catch{c=null}(!c||c.status!=="ACCEPTED")&&(clearTimeout(r),K.delete(o),t(new Error("BRIDGE_ERROR")))})}const Xa=10*1e3;let Za=0;const J=new Map;typeof window<"u"&&!window.__vyneuralCheckPurchasesResponse&&(window.__vyneuralCheckPurchasesResponse=(e,a)=>{const n=J.get(e);if(!n)return;J.delete(e),clearTimeout(n.timer);let t=null;try{t=JSON.parse(a)}catch{t=null}n.resolve(t&&typeof t=="object"?t:{found:!1})});function Gt(e){return new Promise(a=>{if(typeof window>"u"){a({found:!1});return}const n=window.AndroidBridgeNative;if(!n||typeof n.postMessage!="function"){a({found:!1});return}const t=++Za,i=setTimeout(()=>{J.delete(t),a({found:!1})},Xa);J.set(t,{resolve:a,timer:i});let o=null;try{o=n.postMessage(JSON.stringify({command:"CHECK_PLAY_PURCHASES",payload:{id:t,productIds:e}}))}catch{o=null}let r=null;try{r=typeof o=="string"?JSON.parse(o):o}catch{r=null}(!r||r.status!=="ACCEPTED")&&(clearTimeout(i),J.delete(t),a({found:!1}))})}const en=120*1e3;let an=0;const Y=new Map;typeof window<"u"&&!window.__vyneuralSoundPickResponse&&(window.__vyneuralSoundPickResponse=(e,a)=>{const n=Y.get(e);if(!n)return;Y.delete(e),clearTimeout(n.timer);let t=null;try{t=JSON.parse(a)}catch{t=null}n.resolve(t||{error:"BRIDGE_ERROR"})});function Wt(){return new Promise(e=>{const a=typeof window<"u"?window.AndroidBridgeNative:null;if(!a||typeof a.postMessage!="function"){e({error:"NOT_SUPPORTED"});return}const n=++an,t=setTimeout(()=>{Y.delete(n),e({error:"TIMEOUT"})},en);Y.set(n,{resolve:e,timer:t});let i=null;try{i=a.postMessage(JSON.stringify({command:"PICK_ALARM_SOUND",payload:{id:n}}))}catch{i=null}let o=null;try{o=typeof i=="string"?JSON.parse(i):i}catch{o=null}(!o||o.status!=="ACCEPTED")&&(clearTimeout(t),Y.delete(n),e({error:"BRIDGE_ERROR"}))})}function Ut(e={}){const a=e.bridge!==void 0?e.bridge:typeof window<"u"&&(window.AndroidBridge||window.AndroidBridgeNative)||null,n=Oe(e);let t=Se(a),i=n?t?"CONNECTED":"PENDING":"UNAVAILABLE";function o(s,c){const l=Ya(s,c);if(!l.ok)return{ok:!1,error:l.error};if(!n)return{ok:!1,error:"NOT_SUPPORTED",platform:"web"};try{const u=JSON.stringify({command:s,payload:c||null}),h=a.postMessage(u);return{ok:!0,pending:!0,response:h!==void 0?h:null,platform:"android"}}catch{return i="ERROR",{ok:!1,error:"BRIDGE_ERROR",platform:"android"}}}async function r({timeoutMs:s=250}={}){if(!n)return{status:"UNAVAILABLE",platform:"web"};const c=Se(a);if(c&&(t=c),t)return i="CONNECTED",{status:"CONNECTED",platform:"android",info:t};try{const l=o("GET_PLATFORM_CAPABILITIES");if(l.ok&&l.response&&typeof l.response=="object")return t=l.response,i="CONNECTED",{status:"CONNECTED",platform:"android",info:t}}catch{}return await new Promise(l=>setTimeout(l,s)),i=t?"CONNECTED":"UNAVAILABLE",{status:i,platform:"android",info:t||null}}return{present:!!n,info:t||null,platform:n?"android":"web",bridgeStatus:i,handshake:r,startBackgroundAudio:s=>o("START_BACKGROUND_AUDIO",s),stopBackgroundAudio:()=>o("STOP_BACKGROUND_AUDIO"),pauseBackgroundAudio:()=>o("PAUSE_BACKGROUND_AUDIO"),resumeBackgroundAudio:()=>o("RESUME_BACKGROUND_AUDIO"),retuneBackgroundAudio:s=>o("RETUNE_BACKGROUND_AUDIO",s),setWave:s=>o("SET_WAVE",typeof s=="string"?{wave:s}:null),setAudioLevel:s=>o("SET_AUDIO_LEVEL",typeof s=="object"&&s!==null?s:null),scheduleAlarm:s=>o("SCHEDULE_ALARM",s),cancelAlarm:s=>o("CANCEL_ALARM",typeof s=="string"?{alarmId:s}:null),requestNotificationPermission:()=>o("REQUEST_NOTIFICATION_PERMISSION"),requestExactAlarmPermission:()=>o("REQUEST_EXACT_ALARM_PERMISSION"),requestIgnoreBatteryOptimizations:()=>o("REQUEST_IGNORE_BATTERY_OPTIMIZATIONS"),requestAutostartSettings:()=>o("REQUEST_AUTOSTART_SETTINGS"),openNotificationSettings:()=>o("OPEN_NOTIFICATION_SETTINGS"),openAlarmChannelSettings:()=>o("OPEN_ALARM_CHANNEL_SETTINGS"),openDndAccessSettings:()=>o("OPEN_DND_ACCESS_SETTINGS"),getAudioState:()=>o("GET_AUDIO_STATE"),getMediaSessionState:()=>o("GET_MEDIA_SESSION_STATE"),getNavState:()=>o("GET_NAV_STATE"),openExperiment:s=>o("OPEN_EXPERIMENT",typeof s=="string"?{experimentId:s}:null),setFullscreen:s=>o("SET_FULLSCREEN",typeof s=="object"?s:null),setOrientation:s=>o("SET_ORIENTATION",typeof s=="object"?s:null),testNotification:()=>o("TEST_NOTIFICATION"),sessionEnd:s=>o("SESSION_END",s),saveIcs:(s,c)=>o("SAVE_ICS",{fileName:String(s||""),content:String(c||"")}),getState(){const s=Se(a);return s&&(t=s),t&&(i="CONNECTED"),{present:this.present,platform:this.platform,bridgeStatus:i,version:a&&a.version?a.version:null,info:t,supported:{backgroundAudio:!!t&&!!t.backgroundService,exactAlarms:!!t&&!!t.exactAlarms,nativeAudio:!!t&&!!t.nativeAudio,notifications:!!t&&!!t.notifications,retuneNative:!!t&&!!t.retuneNative}}}}}let ha=null;function Q(e){ha=e||null}function Kt(){return ha}async function fa(){const e=await fe("/api/v1/push/status");return Q(e),e}async function Be(){var a;if(((a=Oe())==null?void 0:a.platform)==="android")return await nn().catch(()=>{}),{configured:!1,subscribed:!1,reason:"native-push-covers-apk"};if(!("serviceWorker"in navigator)||!("PushManager"in window))return{configured:!1,subscribed:!1,reason:"unsupported"};let e;try{e=await fa()}catch{return Q({supported:!0,configured:!1}),{configured:!1,subscribed:!1,reason:"backend-offline"}}if(!e.configured||!e.public_key)return Q(e),{configured:!1,subscribed:!1,reason:"backend-not-configured"};try{let n=await navigator.serviceWorker.getRegistration();if(!n)try{n=await navigator.serviceWorker.register("sw.js")}catch{}if(!n)return{configured:!0,subscribed:!1,reason:"no-service-worker"};const t=tn(e.public_key);let i=await n.pushManager.getSubscription();return i||(i=await n.pushManager.subscribe({userVisibleOnly:!0,applicationServerKey:t})),await p("/api/v1/push/subscribe",{endpoint:i.endpoint,p256dh:btoa(String.fromCharCode(...new Uint8Array(i.getKey("p256dh")))),auth:btoa(String.fromCharCode(...new Uint8Array(i.getKey("auth")))),user_agent:navigator.userAgent.slice(0,500)}),Q({...e,subscription_count:1}),{configured:!0,subscribed:!0}}catch(n){const t=String(n&&n.message||n);return{configured:!0,subscribed:!1,reason:/push service error/i.test(t)?"browser-blocked-push-service":t}}}async function nn(){if(!("serviceWorker"in navigator))return!1;try{const e=await navigator.serviceWorker.getRegistration();if(!e)return!1;const a=await e.pushManager.getSubscription();return a?(await ae("/api/v1/push/subscribe",{endpoint:a.endpoint,p256dh:"",auth:""}).catch(()=>{}),await a.unsubscribe(),Q(null),!0):!1}catch{return!1}}function tn(e){const a="=".repeat((4-e.length%4)%4),n=(e+a).replace(/-/g,"+").replace(/_/g,"/"),t=atob(n),i=new Uint8Array(t.length);for(let o=0;o<t.length;o+=1)i[o]=t.charCodeAt(o);return i}const Qe="vyneural_last_sync_at",$e="vyneural_sync_queue";function on(){try{const e=JSON.parse(localStorage.getItem($e)||"[]");return localStorage.removeItem($e),e}catch{return[]}}async function rn(e){const a=e?`?since=${encodeURIComponent(e)}`:"";return L(`/api/v1/sync${a}`)}async function sn(e){return await p("/api/v1/sync",{entities:e})}async function cn(e){const a=localStorage.getItem(Qe)||void 0,n=await sn(on()),t=await rn(a);return localStorage.setItem(Qe,new Date().toISOString()),{result:n,changes:t}}const k={OFFLINE:"OFFLINE",CONNECTING:"CONNECTING",ONLINE:"ONLINE",SYNCING:"SYNCING",SYNCED:"SYNCED",ERROR:"ERROR",AUTH_REQUIRED:"AUTH_REQUIRED"},ze=new Set;let re=typeof navigator<"u"&&navigator.onLine?k.ONLINE:k.OFFLINE;function Jt(){return re}function H(e){e!==re&&(re=e,ze.forEach(a=>{try{a(re)}catch{}}))}function Yt(e){return ze.add(e),()=>ze.delete(e)}typeof window<"u"&&(window.addEventListener("online",()=>H(k.ONLINE)),window.addEventListener("offline",()=>H(k.OFFLINE)));const ln={};function un(){if(typeof import.meta<"u"&&ln&&"https://vyneural-backend.onrender.com")return!0;try{return!!(localStorage.getItem("vyneural_backend")==="1"||q())}catch{return!1}}async function dn(){if(!un())return!1;H(k.SYNCING);try{let e=null;if(q()&&"serviceWorker"in navigator&&"PushManager"in window){e=await Be();try{const a=await navigator.serviceWorker.ready;a.active&&a.active.postMessage({type:"PUSH_CONFIG",configured:!!(e&&e.configured)})}catch{}}return q()?(await cn(),H(k.SYNCED)):H(k.ONLINE),!0}catch{return H(k.ERROR),!1}}const ga=()=>fe("/api/v1/frequencies"),mn=e=>p("/api/v1/frequencies",e),pn=e=>ae(`/api/v1/frequencies/${e}`),hn=()=>fe("/api/v1/favorites"),fn=e=>p(`/api/v1/favorites/${e}`),gn=e=>ae(`/api/v1/favorites/${e}`),ya="ob-favs-v1";function yn(){try{const e=JSON.parse(localStorage.getItem(ya)||"[]");return Array.isArray(e)?e.filter(Boolean):[]}catch{return[]}}function vn(e){try{localStorage.setItem(ya,JSON.stringify([...new Set(e)]))}catch{}}async function Qt(e){if(!q())return null;const{stateId:a,name:n,base:t,beat:i,band:o,wave:r}=e;if(!a||!n)return null;let s;try{s=await ga()}catch{return null}let c=s.find(l=>l.config&&l.config.state_id===a);if(!c)try{c=await mn({name:String(n).slice(0,120),carrier_frequency:Number(t)||220,beat_frequency:Number(i)||10,waveform:r&&["sine","square","triangle","sawtooth"].includes(r)?r:"sine",condition:"binaural",config:{state_id:a,band:o||"",base:Number(t)||220,beat:Number(i)||10,source:"generator"}})}catch{return null}try{await fn(c.id)}catch{return null}return c.id}async function $t(e){if(!(!q()||!e))try{const n=(await ga()).find(t=>t.config&&t.config.state_id===e);if(!n)return;try{await gn(n.id)}catch{}try{await pn(n.id)}catch{}}catch{}}async function va(){if(!q())return[];let e;try{e=await hn()}catch{return[]}const a=[],n=new Set(yn());return e.forEach(t=>{const i=t&&t.frequency,o=i&&i.config&&i.config.state_id;o&&!n.has(o)&&(n.add(o),a.push(o))}),a.length&&vn([...n]),a}const se=/[^0-9]/g;function bn(e,a){const n=String(e??"").replace(se,"").slice(0,6).length,t=Number.isFinite(Number(a))?Math.max(0,Math.floor(Number(a))):0;return Math.min(t,n)}function wn(e,a,n){if(!Array.isArray(e)||e.length===0)return-1;const t=e.findIndex(r=>a>=r.left&&a<=r.right&&n>=r.top&&n<=r.bottom);if(t>=0)return t;let i=-1,o=1/0;return e.forEach((r,s)=>{const c=(r.left+r.right)/2,l=(r.top+r.bottom)/2,u=(a-c)**2+(n-l)**2;u<o&&(i=s,o=u)}),i}function Sn(e,{errorId:a}={}){if(!e||e.dataset.otpSlotsEnhanced==="true")return e;const n=e.parentNode;if(!n)return e;const t=document.createElement("div");if(t.className="otp-slots-control",t.dataset.invalid="false",n.insertBefore(t,e),t.appendChild(e),e.dataset.otpSlotsEnhanced="true",e.classList.add("otp-slots-input"),e.type="text",e.inputMode="numeric",e.autocomplete="one-time-code",e.spellcheck=!1,e.removeAttribute("maxlength"),e.removeAttribute("pattern"),e.setAttribute("aria-invalid","false"),a){const r=new Set((e.getAttribute("aria-describedby")||"").split(/\s+/).filter(Boolean));r.add(a),e.setAttribute("aria-describedby",[...r].join(" "))}const i=document.createElement("div");i.className="otp-slots",i.setAttribute("aria-hidden","true");for(let r=0;r<6;r+=1){const s=document.createElement("span");s.className="otp-slot",s.dataset.index=String(r),i.appendChild(s)}t.appendChild(i);const o=()=>{const r=i.children,s=e.value.replace(se,"").slice(0,6),c=document.activeElement===e?Math.min(e.selectionStart??s.length,5):-1;for(let l=0;l<6;l+=1)r[l].textContent=s[l]||"",r[l].classList.toggle("is-active",l===c);t.classList.toggle("is-focused",document.activeElement===e)};return e.addEventListener("input",()=>{const r=e.value,s=e.selectionStart??r.length,c=r.replace(se,"").slice(0,6);if(r!==c){const l=Math.min(r.slice(0,s).replace(se,"").length,c.length);e.value=c;try{e.setSelectionRange(l,l)}catch{}}o()}),e.addEventListener("focus",o),e.addEventListener("blur",o),e.addEventListener("click",r=>{if(r.detail!==0){const s=[...i.children].map(l=>l.getBoundingClientRect()),c=wn(s,r.clientX,r.clientY);if(c>=0){const l=bn(e.value,c);try{e.setSelectionRange(l,l)}catch{}}}o()}),e.addEventListener("keyup",o),o(),e}function ba(e){e&&e.dispatchEvent(new Event("input",{bubbles:!0}))}function An(e,a){if(!e)return;e.setAttribute("aria-invalid",a?"true":"false");const n=e.closest(".otp-slots-control");n&&(n.dataset.invalid=a?"true":"false")}function me(e=globalThis.crypto){try{if(typeof(e==null?void 0:e.randomUUID)=="function")return e.randomUUID()}catch{}try{if(typeof(e==null?void 0:e.getRandomValues)!="function")return null;const a=e.getRandomValues(new Uint8Array(16));a[6]=a[6]&15|64,a[8]=a[8]&63|128;const n=Array.from(a,t=>t.toString(16).padStart(2,"0")).join("");return[n.slice(0,8),n.slice(8,12),n.slice(12,16),n.slice(16,20),n.slice(20)].join("-")}catch{return null}}function Xt({choice:e,noReminder:a,shownInVisit:n}){return e==="accepted"||a||n?!1:e===null||e==="rejected"}const je=Object.freeze(["vyneural-cookie-consent-v5","vyneural-cookie-consent-v4","vyneural-cookie-consent-v3","vyneural-cookie-consent-v2"]),ge=je[0],Te="vyneural-cookie-no-reminder-v3",En="vyneural-cookie-prompt-visit-v5";function ye(e){try{return e.getItem(ge)==="accepted"}catch{return!1}}function Zt(e,a){const n=e.getItem(ge),t=n===null?e.getItem(Te)==="1":n==="rejected_durable",i=n==="accepted"?"accepted":n==="rejected"||n==="rejected_durable"?"rejected":null,o=n===null?je.slice(1).map(s=>e.getItem(s)).find(s=>s!==null):null,r=n===null&&o==="rejected"&&["vyneural-cookie-prompt-visit-v4","vyneural-cookie-prompt-visit-v3"].some(s=>a.getItem(s)==="1");return{choice:i,noReminder:t,shownInVisit:a.getItem(En)==="1"||r}}function eo(e,a,n=!1){if(a!=="accepted"&&a!=="rejected")return;const t=a==="rejected"&&n;e.setItem(ge,t?"rejected_durable":a);for(const i of je.slice(1))e.setItem(i,a);t?e.setItem(Te,"1"):e.removeItem(Te)}function C(){try{const e=q().split(".")[1].replace(/-/g,"+").replace(/_/g,"/");return JSON.parse(atob(e)).sub||null}catch{return null}}const Z="vy-measure-device",wa=new Set(["signup_invite_shown","signup_invite_clicked","signup_viewed","signup_submitted","signup_acknowledged","login_succeeded"]),Cn=new Set(["signup_hero","signup_favorites","signup_summary"]),qn=new Set(["audio_web","audio_native"]),ke="vy-measure-activity-v3",Ie="vy-measure-diagnostics-v3",ve=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,Pn=40,ce=1500,Sa=6048e5,V=e=>"vy-measure-v3:"+e+":queue",Aa=e=>"vy-measure-v2:"+e+":queue";let Ae=!1,O=null,B=0;function w(){try{return ye(localStorage)}catch{return!1}}function Re(e){try{const a=JSON.parse(localStorage.getItem(e)||"[]");return Array.isArray(a)?a:[]}catch{return[]}}function Ea(){if(!w())return null;try{const e=localStorage.getItem(Z);if(e&&ve.test(e))return e;const a=me();return a?(localStorage.setItem(Z,a),a):null}catch{return null}}function M(e){if(w())try{const a=JSON.parse(localStorage.getItem(Ie)||"{}"),n={accepted:Number(a.accepted||0)+(e.accepted||0),invalid:Number(a.invalid||0)+(e.invalid||0),expired:Number(a.expired||0)+(e.expired||0),overflow:Number(a.overflow||0)+(e.overflow||0),accountSwitches:Number(a.accountSwitches||0)+(e.accountSwitches||0),lastStatus:e.status??a.lastStatus??null,lastAttempt:e.status==null?a.lastAttempt??null:new Date().toISOString()};localStorage.setItem(Ie,JSON.stringify(n))}catch{}}function zn(e){const a=Aa(e),n=Re(a);if(!n.length)return;const t=Re(V(e)),i=new Set(t.map(r=>{var s;return(s=r.event)==null?void 0:s.event_id})),o=n.filter(r=>r&&ve.test(r.event_id||"")&&Date.now()-Date.parse(r.at)<Sa&&!i.has(r.event_id)).map(r=>({owner:null,event:r}));localStorage.setItem(V(e),JSON.stringify([...t,...o].slice(-ce))),localStorage.removeItem(a)}function $(e){zn(e);const a=Re(V(e)),n=a.filter(i=>(i==null?void 0:i.event)&&ve.test(i.event.event_id||"")&&Date.now()-Date.parse(i.event.at)<Sa),t=a.length-n.length;return t&&(localStorage.setItem(V(e),JSON.stringify(n)),M({expired:t})),n}function Xe(e,a){const n=new Set(a);localStorage.setItem(V(e),JSON.stringify($(e).filter(t=>!n.has(t.event.event_id))))}function Ze(e=500){O||!w()||(O=setTimeout(()=>{O=null,z()},e))}function ea(e,a){return w()&&B===a&&localStorage.getItem(Z)===e}function Tn(e,a){const n=e==null?void 0:e.validationLocations;return!Array.isArray(n)||!n.length?[]:n.some(t=>t[0]!=="body"||!Number.isInteger(t[1])||t[1]<0||t[1]>=a)?[]:[...new Set(n.map(t=>t[1]))]}const Ee=new Set(["started","heartbeat","paused","resumed","completed","stopped"]);function ao(){let e=C(),a=null,n=!1,t=B,i=w();return(o,r,s,c,l=0)=>{const u=C();if(!w()){i=!1,e=u;return}if(!i||t!==B){i=!0,t=B,e=u,n=!0,a=me(),a&&Ee.has(o)&&(T("started",r,"",a,0),(o==="paused"||o==="stopped"||o==="completed")&&T(o,r,s,a,0));return}if(u!==e){e=u,n=!0,a=me(),M({accountSwitches:1}),a&&Ee.has(o)&&(T("started",r,"",a,0),(o==="paused"||o==="stopped"||o==="completed")&&T(o,r,s,a,0));return}n&&(!a||!Ee.has(o))||T(o,r,s,a||c,l)}}async function z(){if(Ae||!w()||!navigator.onLine)return;const e=Ea();if(!e)return;Ae=!0;const a=B;try{const n=C(),t=$(e).filter(r=>r.owner==null||r.owner===n);if(!t.length)return;const i=t[0].owner??null,o=t.filter(r=>(r.owner??null)===i).slice(0,Pn);if(i!==null&&C()!==i)return;try{const r=await Va("/api/v1/engagement",{method:"POST",body:o.map(s=>s.event),headers:{"X-Vy-Device":e},auth:i!==null,retry:i!==null,keepalive:!0,expectedSubject:i===null?void 0:i});if(!ea(e,a))return;Xe(e,o.map(s=>s.event.event_id)),M({status:200,accepted:Number((r==null?void 0:r.accepted)||0),invalid:Math.max(0,o.length-Number((r==null?void 0:r.accepted)||0))}),$(e).some(s=>s.owner==null||s.owner===C())&&Ze()}catch(r){if(!ea(e,a))return;const s=Number((r==null?void 0:r.status)||0);if(M({status:s}),s===422){const c=Tn(r,o.length);c.length&&(Xe(e,c.map(l=>o[l].event.event_id)),M({invalid:c.length}),$(e).some(l=>l.owner==null||l.owner===C())&&Ze())}}}catch{}finally{Ae=!1}}function Fe(e,a){var n;try{return!wa.has(e)||!w()||!ye(localStorage)||/(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(((n=window.location)==null?void 0:n.pathname)||"")||(e==="signup_invite_shown"||e==="signup_invite_clicked"?!Cn.has(a):a!=="account")||e==="signup_invite_shown"&&document.visibilityState!=="visible"?!1:e==="login_succeeded"?!!C():!q()}catch{return!1}}function no(){return Fe("signup_invite_shown","signup_hero")}function j(e,a="account"){return Fe(e,a)?T(e,a)===!0:!1}function Ca(e){var a;try{return!qn.has(e)||!w()||!ye(localStorage)||/(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(((a=window.location)==null?void 0:a.pathname)||"")?!1:!q()||!!C()}catch{return!1}}function to(e){return Ca(e)?T("playback_start_failed",e)===!0:!1}function T(e,a,n="",t=null,i=0){try{if(!w()||wa.has(e)&&(!Fe(e,a)||n!==""||t!==null||i!==0)||e==="playback_start_failed"&&(!Ca(a)||n!==""||t!==null||i!==0))return;const o=Ea();if(!o)return;const r=window.AndroidBridge||window.AndroidBridgeNative?"android":matchMedia("(display-mode: standalone)").matches?"pwa":"web";if(t&&!ve.test(t)){M({invalid:1});return}const s=me();if(!s)return;const c={event_id:s,session:t||s,at:new Date().toISOString(),kind:e,source:a,platform:r,plan:n,seconds:Math.max(0,Math.min(86400,Math.floor(Number.isFinite(i)?i:0)))},l=$(o);return l.length>=ce&&M({overflow:l.length-ce+1}),localStorage.setItem(V(o),JSON.stringify([...l.slice(-(ce-1)),{owner:C(),event:c}])),z(),!0}catch{}}function Ge(){if(B++,w()){z();return}O&&(clearTimeout(O),O=null);try{const e=localStorage.getItem(Z);e&&(localStorage.removeItem(V(e)),localStorage.removeItem(Aa(e)));for(let a=(localStorage.length||0)-1;a>=0;a--){const n=localStorage.key(a);(n!=null&&n.startsWith("vy-measure-v2:")||n!=null&&n.startsWith("vy-measure-v3:"))&&localStorage.removeItem(n)}localStorage.removeItem(Z),localStorage.removeItem(Ie),localStorage.removeItem(ke)}catch{}}function P(){var e;try{if(!ye(localStorage)||document.visibilityState!=="visible"||/(?:^|\/)admin(?:\.html)?(?:\/|$)/.test(((e=window.location)==null?void 0:e.pathname)||""))return;const a=C(),n=Date.now(),t=JSON.parse(localStorage.getItem(ke)||"null");if(t&&t.owner===a&&n-t.at<3e5&&n>=t.at)return;T("activity_ping","site")&&localStorage.setItem(ke,JSON.stringify({owner:a,at:n}))}catch{}}let Ne=!1;function oo(){Ne||(Ne=!0,document.addEventListener("vyneural:cookie-consent-changed",P),document.addEventListener("vyneural:auth",P),document.addEventListener("visibilitychange",P),window.addEventListener("focus",P),window.addEventListener("pageshow",P),setInterval(P,6e4),P())}document.addEventListener("vyneural:cookie-consent-changed",Ge);window.addEventListener("storage",e=>{e.key!==null&&e.key!==ge||(Ge(),Ne&&w()&&P())});window.addEventListener("online",z);window.addEventListener("vyneural:resumed",()=>{var e;typeof((e=window.AndroidBridgeNative)==null?void 0:e.postMessage)=="function"&&(P(),z())});window.addEventListener("pagehide",z);document.addEventListener("visibilitychange",()=>{document.visibilityState==="hidden"&&z()});setInterval(z,3e4);w()?z():Ge();function kn(e){const a=typeof location<"u"?location:{};return!!Oe()||a.protocol==="file:"&&/^\/android_asset\/bineural\//.test(a.pathname||"")}const xe=Object.freeze([{id:"home",label:"Inicio",file:"index.html"},{id:"routine",label:"Rutina",file:"rutina.html"},{id:"profile",label:"Perfil",file:"cuenta.html"}]);function pe(e){return"./"+e}function In(e){var n;const a=String(e||"/").replace(/\/+$/,"").split("/").pop();return!a||a==="index"||a==="index.html"?"home":((n=xe.find(t=>a===t.file||a===t.file.replace(/\.html$/,"")))==null?void 0:n.id)||null}function Rn({loggedIn:e,isAdmin:a}){return[...e&&a===!0?["admin"]:[],"permissions","faq",...e?["logout"]:[]]}const Nn=`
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
42 frequency states|42 estados de frequência|42 états de fréquence|42 Frequenzzustände|42 stati di frequenza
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
`,qa=e=>String(e??"").replace(/\s+/g," ").trim(),le=new Map(Nn.split(`
`).map(e=>e.trim()).filter(Boolean).map(e=>{const[a,n,t,i,o]=e.split("|");return[qa(a),{pt:n,fr:t,de:i,it:o}]}));le.size;function xn(e,a){var i;if(typeof e!="string")return;const n=qa(e);let t=(i=le.get(n))==null?void 0:i[a];if(!t){const o=n.match(/^(\d+ Hz · )(.+)$/u);o&&le.has(o[2])&&(t=o[1]+le.get(o[2])[a])}if(t)return e.match(/^\s*/)[0]+t+e.match(/\s*$/)[0]}const We="vyneural-ui-language-v1",Ln=Object.freeze(["es","en","pt","fr","de","it"]),Pa=e=>{const a=typeof e=="string"?e.trim().toLowerCase().replace(/_/g,"-").split("-")[0]:"";return Ln.includes(a)?a:null};function za(e=typeof navigator<"u"?navigator:{}){for(const a of[...Array.isArray(e.languages)?e.languages:[],e.language]){const n=Pa(a);if(n)return n}return"es"}const Ue=e=>Pa(e)||"auto";function Ta(){try{return Ue(localStorage.getItem(We))}catch{return"auto"}}let W=Ta(),F=W==="auto"?za():W;const Le=new Set;function _e(){return F}function _n(){return W}function ka(e,a,n=F,t){return n==="es"?e:n==="en"?a??e:(t==null?void 0:t[n])??xn(a,n)??e}function b(e,a,n){return ka(e,a,F,n)}function be(e){return Le.add(e),()=>Le.delete(e)}function Me(e){const a=Ue(e),n=a==="auto"?za():a;if(!(n===F&&a===W)){W=a,F=n;for(const t of Le)try{t(F)}catch(i){console.error("Language update failed",i)}}}function Mn(e){const a=Ue(e);try{localStorage.setItem(We,a)}catch{}Me(a)}typeof window<"u"&&(window.addEventListener("storage",e=>{(e.key===We||e.key===null)&&Me(Ta())}),window.addEventListener("languagechange",()=>{W==="auto"&&Me("auto")}));const Dn=[["Migajas de pan","Breadcrumbs"],["Inicio","Home"],["Beneficios","Benefits"],["¿Para qué sirven las ondas binaurales?","What are binaural beats used for?"],["Un solo sonido, muchos estados: dormir más profundo, meditar más fácil, concentrarte mejor y soltar el estrés del día.","One sound, many states: sleep more deeply, meditate more easily, focus better and let go of the day's stress."],["Encontrar mi estado","Find my state"],["😴 Dormir más profundo","😴 Sleep more deeply"],["Las bandas","The bands"],["delta","delta"],["(0,5–4 Hz) acompañan al cerebro hacia el sueño profundo. Muchas personas las usan antes de dormir para soltar la mente y descansar mejor. Mira la","(0.5–4 Hz) accompany the brain toward deep sleep. Many people use them before bedtime to relax their minds and rest better. See the"],["guía de ondas Delta para dormir","Delta waves guide for sleep"],["🧘 Meditar con más facilidad","🧘 Meditate more easily"],["Las ondas","The waves"],["theta","theta"],["(4–8 Hz) son las de la meditación profunda: ayudan a aquietar el diálogo interno y a entrar en el estado meditativo con menos esfuerzo. Mira la","(4–8 Hz) are associated with deep meditation: they help quiet internal dialogue and ease the transition into a meditative state. See the"],["guía de ondas Theta para meditar","Theta waves guide for meditation"],["🌿 Reducir el estrés","🌿 Reduce stress"],["alfa","alpha"],["(8–13 Hz) favorecen la calma de un despierto tranquilo. Una sesión corta de alfa o theta puede ser un respiro en mitad del día.","(8–13 Hz) promote calm wakefulness. A short alpha or theta session can provide a moment of respite in the middle of the day."],["🎯 Concentrarte y estudiar","🎯 Focus and study"],["beta","beta"],["(13–30 Hz) se asocian a la atención sostenida. Ideales para estudiar, trabajar o leer sin distraerte. Mira la","(13–30 Hz) are associated with sustained attention. Ideal for studying, working or reading without distractions. See the"],["guía de ritmos binaurales para estudiar","binaural beats guide for studying"],["💡 Aprender y recordar","💡 Learn and remember"],["gamma","gamma"],["(30 Hz o más) se relacionan con el procesamiento rápido, la memoria y la consolidación del aprendizaje.","(30 Hz and above) are associated with rapid processing, memory and learning consolidation."],["✨ Creatividad e intuición","✨ Creativity and intuition"],["En la frontera entre alfa y theta nace el flujo creativo: ideas que conectan, imágenes mentales y soluciones que llegan solas.","At the boundary between alpha and theta lies creative flow: connected ideas, mental images and solutions that come naturally."],['🌟 963 Hz · la "Frecuencia de Dios"','🌟 963 Hz · the "God Frequency"'],["La","The"],["963 Hz","963 Hz"],["(Solfeggio divino) es la favorita de quienes buscan una meditación profunda: se le atribuye —sin respaldo científico físico— activar la glándula pineal, conectar con la conciencia superior y armonizar con la unidad cósmica. Está en el grupo","(divine Solfeggio) is a favorite among people seeking deep meditation: it is said — without scientific physical evidence — to activate the pineal gland, connect with higher consciousness and harmonize with cosmic unity. It is in the"],["Especiales","Specials"],["del generador. También puedes probar el resto de la familia, incluida la","group of the generator. You can also try the rest of the family, including the"],["portadora Solfeggio de 528 Hz","528 Hz Solfeggio carrier"],["¿Cómo aprovecharlos al máximo?","How to get the most out of them?"],["Los mejores resultados llegan con la constancia y el contexto adecuado. Una sesión de 15 a 30 minutos con audífonos, en un lugar tranquilo y con la luz baja, suele ser la combinación ideal. Combina las ondas con","The best results come with consistency and the right setting. A 15–30 minute session with headphones somewhere quiet and dimly lit is often the ideal combination. Combine the waves with"],["sonidos de ambiente","ambient sounds"],["—lluvia, río, bosque, pájaros, océano o fuego— para crear una atmósfera completa que respire con el latido.","— rain, river, forest, birds, ocean or fire — to create a complete atmosphere that breathes with the beat."],["No esperes efectos mágicos: las ondas binaurales son una","Do not expect magical effects: binaural beats are a"],["herramienta de acompañamiento","supportive tool"],[", no un sustituto de dormir bien, moverse o descansar. Úsalas con curiosidad y descubre qué bandas resuenan contigo.",", not a substitute for sleeping well, moving or resting. Use them with curiosity and discover which bands resonate with you."],["Código abierto","Open source"],["Vyneural es un proyecto de código abierto: la web, las simulaciones y la app de Android están disponibles en GitHub para que cualquiera pueda revisar el código, entender qué hace (y qué no hace) y verificar cómo se construye. Todo el detalle está en la","Vyneural is an open-source project: the website, simulations and Android app are available on GitHub so anyone can review the code, understand what it does (and does not do), and verify how it is built. See all the details on the"],["página de código abierto","open-source page"],["github.com/matias1812/vyneural.cl →","github.com/matias1812/vyneural.cl →"],["Empieza con una banda","Start with a band"],["Explorar los estados","Explore the states"],["Sobre nosotros","About us"],["Nuestra historia","Our story"],["Hacer que la ciencia de las ondas binaurales sea accesible, bella y relajante. Un experimento personal convertido en una herramienta gratuita para todos.","Making the science of binaural beats accessible, beautiful and relaxing. A personal experiment turned into a free tool for everyone."],["Probar la herramienta","Try the tool"],["El origen","The beginning"],["Vyneural","Vyneural"],["nació como un experimento personal: una noche, con unos audífonos y un generador de tonos, descubrimos que dos frecuencias casi iguales podían cambiar por completo cómo se sentía una habitación. De ahí a construir algo bello, científico y accesible hubo un solo paso.","began as a personal experiment: one night, with headphones and a tone generator, we discovered that two nearly identical frequencies could completely change how a room felt. Building something beautiful, scientific and accessible was the natural next step."],["Hoy es una herramienta","Today it is a"],["gratuita","free"],["que genera frecuencias binaurales y sonidos de ambiente en tiempo real, con la estética y el cuidado que nos gustaría encontrar en cada rincón de internet.","tool that generates binaural frequencies and ambient sounds in real time, with the aesthetics and care we would like to see everywhere on the internet."],["Nuestra tecnología","Our technology"],["Todo se genera en tu navegador con la","Everything is generated in your browser using the"],["Web Audio API","Web Audio API"],["Privacidad por diseño:","Privacy by design:"],["sin cuenta, sin muros de pago.","no account, no paywalls."],["Vyneural Premium","Vyneural Premium"],["es opcional, para quien quiere los presets especiales, personalizar su propia frecuencia, guardarla, alarmas e itinerarios en su rutina diaria.","is optional, for people who want special presets, to personalize and save their own frequencies, and to use alarms and schedules in their daily routine."],["En tiempo real:","In real time:"],["los sonidos se sintetizan al momento, sincronizados con el latido binaural.","sounds are synthesized on the spot, synchronized with the binaural beat."],["Un proyecto en beta","A beta project"],["Estamos en","We are in"],[": cada detalle, sonido y visualización lo construimos y pulimos día a día. Tu experiencia —lo que te funciona, lo que te sobra, lo que te haría volver— es lo que nos ayuda a mejorar.",": we build and refine every detail, sound and visualization day by day. Your experience — what works, what you do not need, what would bring you back — helps us improve."],["💬 Escríbenos","💬 Write to us"],["¿Ideas, bugs o simplemente quieres contarnos cómo te fue con tu primera sesión? Usá la burbuja 🐞 (abajo a la derecha, en cualquier página). Leemos todo.","Ideas, bugs or simply want to tell us about your first session? Use the 🐞 bubble (bottom right, on any page). We read everything."],["Y si prefieres lo visual, síguenos en","And if you prefer visuals, follow us at"],["@vyneural.cl","@vyneural.cl"],["en Instagram.","on Instagram."],["Preguntas frecuentes","Frequently asked questions"],["Ayuda","Help"],["Las respuestas claras sobre cómo funciona Vyneural, tu cuenta, las alarmas y la APK. Si no encontrás lo que buscás, usá la burbuja","Clear answers about how Vyneural works, your account, alarms and the APK. If you cannot find what you are looking for, use the bubble"],["🐞 Reportar un problema","🐞 Report a problem"],["(abajo a la derecha).","(bottom right)."],["🎧 El generador y las ondas","🎧 The generator and the waves"],["🔐 Cuenta y sincronización","🔐 Account and synchronization"],["⏰ Alarmas, itinerarios y notificaciones","⏰ Alarms, schedules and notifications"],["📲 La APK de Android","📲 The Android APK"],["🤝 ¿Todavía tenés dudas?","🤝 Still have questions?"],["Usá la burbuja 🐞 (abajo a la derecha, en cualquier página) para reportar un problema o dejarnos tu pregunta. Leemos todo.","Use the 🐞 bubble (bottom right, on any page) to report a problem or leave us your question. We read everything."],["Estudiar","Study"],["Estudiar y concentración","Studying and concentration"],["Ritmos binaurales para estudiar sin distraerte","Binaural beats for distraction-free study"],["Ondas Beta generadas en tiempo real, con un visualizador reactivo que acompaña tu sesión. Sin registro, 100% online y gratis.","Real-time Beta waves, with a responsive visualizer that accompanies your session. No registration, 100% online and free."],["Comenzar sesión de estudio →","Start studying →"],["Por qué Beta y no cualquier ruido de fondo","Why Beta instead of just any background noise?"],["Beta (12–30 Hz)","Beta (12–30 Hz)"],["se asocian a la atención sostenida y a la activación mental de un despierto alerta: el estado que buscas al leer, resolver ejercicios o memorizar. El estado","are associated with sustained attention and alert wakefulness: the state you seek when reading, solving exercises or memorizing. The"],["Estudio","Study"],['de Vyneural usa una portadora de 245 Hz con un ritmo binaural de 15 Hz —dentro de esa banda— generado en vivo con la Web Audio API, no un archivo de audio pregrabado. Eso significa que el tono es puro, estable y sin las variaciones de compresión de un mp3 de música "para estudiar" de YouTube.','state in Vyneural uses a 245 Hz carrier with a 15 Hz binaural beat — within that band — generated live with the Web Audio API, not a prerecorded audio file. This means a pure, stable tone with none of the compression variations of a YouTube "study music" MP3.'],["A diferencia de un ruido blanco o una playlist lo-fi, el objetivo no es enmascarar sonido ambiente: es ofrecerle al cerebro un pulso constante en la frecuencia asociada a la concentración, para que sea más fácil sostener la atención en la tarea y no en el entorno.","Unlike white noise or a lo-fi playlist, the aim is not to mask ambient sound: it is to offer the brain a steady pulse at a frequency associated with concentration, so it is easier to stay focused on the task rather than your surroundings."],["Cómo combinarlo con la técnica Pomodoro","How to combine it with the Pomodoro technique"],['Una sesión de estudio con ritmos Beta encaja bien con bloques de 25 a 50 minutos: actívala al empezar el bloque, ponte audífonos y déjala de fondo mientras trabajas. En el descanso entre bloques, bájale el volumen o pausa —el pulso constante pierde sentido si tu atención ya se fue a otro lado—. Repetir el mismo estado sesión tras sesión también ayuda a tu cerebro a asociar ese sonido con "modo estudio", como un ritual de arranque.','A Beta beat study session works well with 25–50 minute blocks: activate it at the start of your block, put on your headphones and let it play in the background as you work. During breaks, lower the volume or pause — the steady pulse loses its purpose when your attention has shifted elsewhere. Repeating the same state from session to session also helps your brain associate the sound with "study mode", like a starting ritual.'],["Reducir la fatiga cognitiva en sesiones largas","Reducing cognitive fatigue in long sessions"],["El volumen importa tanto como la frecuencia: un tono binaural demasiado alto compite con tu concentración en lugar de sostenerla, y puede sumar fatiga auditiva a la fatiga mental de horas de estudio. La recomendación es un volumen bajo, apenas perceptible por encima del silencio de tu espacio, y sesiones de no más de un par de horas seguidas sin una pausa real —de pie, agua, luz natural— antes de retomar.","Volume matters as much as frequency: a binaural tone that is too loud competes with your concentration rather than sustaining it and can add auditory fatigue to the mental fatigue of hours of study. We recommend a low volume, barely perceptible above the silence of your surroundings, and sessions no longer than a couple of hours at a time without a real break — stand up, drink water, get natural light — before resuming."],["La evidencia sobre las ondas binaurales y la atención es moderada, no concluyente. Son un acompañamiento, no un sustituto de dormir bien o de técnicas de estudio probadas.","Evidence on binaural beats and attention is moderate, not conclusive. They are a supportive tool, not a substitute for sleeping well or proven study techniques."],["¿Debo estudiar con audífonos estéreo o con parlantes?","Should I study with stereo headphones or speakers?"],["Con audífonos estéreo, siempre. El efecto binaural depende de que cada oído reciba una frecuencia ligeramente distinta; con parlantes ambas se mezclan en el aire antes de llegar a tus oídos y el efecto no se produce.","With stereo headphones, always. The binaural effect depends on each ear receiving a slightly different frequency; with speakers the two mix in the air before reaching your ears and the effect does not occur."],["¿A qué volumen debo configurar los ritmos binaurales para no fatigarme?","What volume should I use for binaural beats to avoid fatigue?"],["Un volumen bajo o medio, apenas por encima del silencio ambiente de tu espacio de estudio. El objetivo es que el tono acompañe en segundo plano, no que compita con tu concentración ni te fatigue el oído en sesiones largas.","A low or medium volume, barely above the ambient silence in your study space. The aim is for the tone to play in the background, not compete with your concentration or tire your ears during long sessions."],["¿Cuánto debería durar una sesión para estudiar?","How long should a study session last?"],["Entre 25 y 50 minutos suele ser un buen punto de partida: encaja con bloques de técnica Pomodoro y con la curva natural de atención antes de que aparezca la fatiga.","Between 25 and 50 minutes is usually a good starting point: it fits Pomodoro blocks and the natural attention curve before fatigue sets in."],["Empieza tu sesión de estudio","Start your study session"],["El estado Estudio ya viene configurado en 245 Hz con ritmo Beta de 15 Hz.","The Study state is already set to 245 Hz with a 15 Hz Beta beat."],["Dormir","Sleep"],["Sueño e insomnio","Sleep and insomnia"],["Ondas Delta para dormir profundo","Delta waves for deep sleep"],["Ondas Delta generadas en tiempo real, con paisajes sonoros nocturnos como lluvia u océano. Sin registro, 100% online y gratis.","Real-time Delta waves, with nighttime soundscapes such as rain or ocean. No registration, 100% online and free."],["Comenzar sesión de sueño →","Start your sleep session →"],["Por qué Delta para conciliar el sueño","Why Delta for falling asleep?"],["Delta (0,5–4 Hz)","Delta (0.5–4 Hz)"],["son las de mayor evidencia dentro de la investigación en ondas binaurales: se asocian al sueño profundo y a la relajación total del cuerpo. El estado","have the strongest evidence within binaural-beat research: they are associated with deep sleep and total bodily relaxation. The"],["Sueño profundo","Deep sleep"],['de Vyneural usa una portadora de 170 Hz con un ritmo binaural de 2 Hz, generado en vivo con la Web Audio API —un tono estable, sin los cortes ni la compresión de un video de "ruido para dormir" de horas de duración.','state in Vyneural uses a 170 Hz carrier with a 2 Hz binaural beat, generated live with the Web Audio API — a steady tone without the interruptions or compression of an hours-long "sleep noise" video.'],["A diferencia de una playlist de música relajante, el objetivo no es entretener el oído sino ofrecer un pulso constante y predecible mientras el cuerpo baja su nivel de alerta. Combinarlo con un paisaje sonoro suave —lluvia, océano, fuego— ayuda a cubrir ruidos externos que podrían despertarte a mitad de la noche.","Unlike a relaxing music playlist, the aim is not to entertain your ears but to offer a constant, predictable pulse as your body becomes less alert. Combining it with a soft soundscape — rain, ocean, fire — helps cover external noises that could wake you in the middle of the night."],["Cómo armar tu rutina antes de dormir","How to build your bedtime routine"],['Actívalo entre 20 y 40 minutos antes de acostarte: apaga pantallas, baja las luces y déjalo sonar de fondo mientras te preparas para dormir. No hace falta que suene toda la noche —usa el temporizador del generador para que se corte solo después de un rango de tiempo razonable—. Repetir el mismo estado noche tras noche ayuda a que tu cuerpo lo asocie con la señal de "hora de dormir".','Activate it 20–40 minutes before bedtime: turn off your screens, dim the lights and let it play in the background as you get ready for bed. It does not need to play all night — use the generator timer to switch it off automatically after a reasonable duration. Repeating the same state night after night helps your body associate it with a "time to sleep" signal.'],["Volumen y expectativas realistas","Volume and realistic expectations"],["Un volumen bajo, casi imperceptible, es suficiente: el tono no necesita competir con el silencio de la habitación, solo acompañarlo. Ten en cuenta que las ondas binaurales son una ayuda dentro de una buena higiene del sueño —horarios regulares, poca luz azul antes de dormir— no un reemplazo de esos hábitos.","A low, barely perceptible volume is enough: the tone does not need to compete with the silence of the room, only accompany it. Remember that binaural beats are an aid to good sleep hygiene — regular schedules and little blue light before bed — not a replacement for those habits."],["¿Cuánto tiempo antes de acostarme debo escuchar ondas Delta?","How long before bedtime should I listen to Delta waves?"],["Entre 20 y 40 minutos antes de dormir suele bastar: el tiempo de bajar el ritmo, apagar pantallas y dejar que el cuerpo entre en modo descanso mientras suena de fondo.","20–40 minutes before bedtime is usually enough: time to slow down, turn off your screens and let your body enter rest mode while the sound plays in the background."],["¿Puedo dejarlo sonando toda la noche?","Can I leave it playing all night?"],["Técnicamente sí, pero no es necesario: la mayoría de las personas solo necesita el estímulo durante la fase de conciliar el sueño. Puedes usar el temporizador del generador para que se apague solo.","Technically yes, but it is not necessary: most people only need the stimulus during the process of falling asleep. You can use the generator timer to turn it off automatically."],["Empieza tu sesión de sueño","Start your sleep session"],["El estado Sueño profundo ya viene configurado en 170 Hz con ritmo Delta de 2 Hz.","The Deep sleep state is already set to 170 Hz with a 2 Hz Delta beat."],["Meditar","Meditate"],["Meditación y ansiedad","Meditation and anxiety"],["Ondas Theta para meditar y calmar la mente","Theta waves for meditation and a calmer mind"],["Ritmos binaurales en tiempo real y visualizadores reactivos. Tu espacio de meditación instantánea. Sin registro, 100% online y gratis.","Real-time binaural beats and responsive visualizers. Your instant meditation space. No registration, 100% online and free."],["Comenzar sesión de meditación →","Start your meditation session →"],["Por qué Theta para meditar","Why Theta for meditation?"],["Theta (4–8 Hz)","Theta (4–8 Hz)"],["son las que suelen aparecer en meditación profunda: el estado entre la vigilia y el sueño donde el diálogo interno se aquieta. El estado","are often observed during deep meditation: the state between wakefulness and sleep where internal dialogue quiets. The"],["Meditación","Meditation"],["de Vyneural usa una portadora de 210 Hz con un ritmo binaural de 6 Hz, generado en vivo con la Web Audio API y acompañado de un visualizador reactivo que responde al propio pulso del sonido —una superficie visual para sostener la atención, no una distracción.","state in Vyneural uses a 210 Hz carrier with a 6 Hz binaural beat, generated live with the Web Audio API and accompanied by a responsive visualizer that follows the sound's own pulse — a visual surface to sustain attention, not a distraction."],["A diferencia de una meditación guiada por voz, aquí no hay instrucciones que seguir: es un fondo sonoro constante para que definas tú el ritmo de tu práctica, ya sea respiración consciente, body scan o simplemente sentarte en silencio.","Unlike voice-guided meditation, there are no instructions to follow: it is a steady sound background for you to set the pace of your own practice, whether mindful breathing, a body scan or simply sitting in silence."],["Cómo empezar si nunca meditaste","How to start if you have never meditated"],['Siéntate en un lugar tranquilo, ponte audífonos y activa el estado. No hace falta "hacer nada" especial: deja que el tono suene de fondo, cierra los ojos y vuelve la atención a tu respiración cada vez que la mente se distraiga. Sesiones cortas de 10 a 20 minutos son un buen punto de partida —la constancia importa más que la duración.',"Sit somewhere quiet, put on your headphones and activate the state. You do not need to do anything special: let the tone play in the background, close your eyes and return your attention to your breathing whenever your mind wanders. Short 10–20 minute sessions are a good starting point — consistency matters more than duration."],["Meditación y ansiedad: qué esperar","Meditation and anxiety: what to expect"],["¿Necesito experiencia previa en meditación para usar esto?","Do I need prior meditation experience?"],["No. El sonido acompaña tanto a quien recién empieza como a quien ya medita: siéntate cómodo, respira y deja que el tono Theta sostenga el fondo mientras vuelves la atención a tu respiración.","No. The sound accompanies both newcomers and experienced meditators: sit comfortably, breathe and let the Theta tone provide the background while you return your attention to your breathing."],["¿Cuánto debería durar una sesión de meditación?","How long should a meditation session last?"],["Entre 10 y 20 minutos es un buen punto de partida. Puedes extenderla con la práctica, pero no hace falta empezar largo para notar la calma.","10–20 minutes is a good starting point. You can extend it with practice, but you do not need to begin with long sessions to notice the calm."],["Empieza tu sesión de meditación","Start your meditation session"],["El estado Meditación ya viene configurado en 210 Hz con ritmo Theta de 6 Hz.","The Meditation state is already set to 210 Hz with a 6 Hz Theta beat."],["Solfeggio","Solfeggio"],["Frecuencias Solfeggio","Solfeggio frequencies"],["Generador de frecuencias Solfeggio: 528 Hz","Solfeggio frequency generator: 528 Hz"],["Portadora Solfeggio de 528 Hz en tiempo real, combinable con cualquier ritmo binaural que elijas. Sin registro, 100% online y gratis.","A real-time 528 Hz Solfeggio carrier, combinable with any binaural beat you choose. No registration, 100% online and free."],["Probar 528 Hz →","Try 528 Hz →"],["Qué es la portadora Solfeggio","What is the Solfeggio carrier?"],["En Vyneural, la","In Vyneural, the"],["portadora","carrier"],['(el tono base o "f1") y el','(the base tone or "f1") and the'],["ritmo binaural","binaural beat"],["(el latido, o Δf) son independientes: el ritmo define qué banda cerebral se busca —Theta para meditar, Delta para dormir, Beta para concentrarse—, y la portadora define la afinación tonal sobre la que suena ese ritmo. La familia","(the beat, or Δf) are independent: the beat defines which brainwave band is targeted — Theta for meditation, Delta for sleep, Beta for concentration — and the carrier defines the tonal tuning on which that beat plays. The"],["reafina cualquier estado a 528 Hz, escalando de forma proporcional la referencia de 432 Hz que usa Vyneural como estándar. Elige","family retunes any state to 528 Hz, proportionally scaling the 432 Hz reference used as Vyneural's standard. Select"],["desde el generador y se combina automáticamente con el estado que ya tenías seleccionado.","in the generator and it automatically combines with the state you already selected."],["El origen de 528 Hz","The origin of 528 Hz"],['Las frecuencias Solfeggio provienen de una escala musical antigua reconstruida en el siglo XX, popularizada mucho después en círculos de sanación sonora y bienestar alternativo. A 528 Hz se le llama informalmente la "frecuencia del amor" o de la transformación. Es un origen cultural y matemático interesante, pero conviene separarlo con claridad de una afirmación científica: no hay evidencia física ni clínica rigurosa de que 528 Hz tenga un efecto distinto a cualquier otra frecuencia usada como portadora.','Solfeggio frequencies come from an old musical scale reconstructed in the 20th century, popularized much later in sound healing and alternative wellness circles. At 528 Hz it is informally called the "frequency of love" or transformation. It is an interesting cultural and mathematical origin, but it should be clearly distinguished from a scientific claim: there is no rigorous physical or clinical evidence that 528 Hz has an effect different from any other carrier frequency.'],["Cómo usarla en el generador","How to use it in the generator"],["Si buscas relajación general, combínala con el estado","If you want general relaxation, combine it with the"],["o","or"],["Relajación","Relaxation"],["; si prefieres algo más activo, funciona igual sobre","; if you prefer something more active, it works just as well with"],["Concentración","Concentration"],[". El cambio de portadora no altera el ritmo binaural elegido, solo el tono base sobre el que se construye —así que puedes experimentar libremente sin perder el estado que ya armaste.",". Changing the carrier does not alter your selected binaural beat, only its base tone — so you can experiment freely without losing the state you have created."],["¿Qué es exactamente la frecuencia 528 Hz?","What exactly is the 528 Hz frequency?"],['Es una de las llamadas frecuencias Solfeggio, una escala de afinación alternativa popularizada fuera del ámbito científico. Se le atribuye ser la "frecuencia del amor" o de la transformación, sin respaldo físico o clínico riguroso.','It is one of the so-called Solfeggio frequencies, an alternative tuning scale popularized outside the scientific field. It is said to be the "frequency of love" or transformation, without rigorous physical or clinical evidence.'],["¿528 Hz reemplaza al ritmo binaural que ya elegí?","Does 528 Hz replace the binaural beat I already selected?"],["No. La portadora (528 Hz) y el ritmo binaural (por ejemplo, Theta para meditar) son independientes: eliges la familia de portadora y el generador la combina con el estado que ya tengas seleccionado, escalando proporcionalmente su tono base.","No. The carrier (528 Hz) and the binaural beat (for example, Theta for meditation) are independent: choose the carrier family and the generator combines it with your selected state, proportionally scaling its base tone."],["¿Hay evidencia científica de sus efectos?","Is there scientific evidence for its effects?"],["No hay respaldo físico o clínico riguroso para las propiedades atribuidas a 528 Hz específicamente. El generador la ofrece como una opción de afinación más, no como un tratamiento probado.","There is no rigorous physical or clinical evidence for the properties attributed specifically to 528 Hz. The generator offers it as another tuning option, not a proven treatment."],["Prueba la portadora Solfeggio","Try the Solfeggio carrier"],["Actívala y combínala con cualquier estado del generador, afinado a 528 Hz.","Activate it and combine it with any generator state, tuned to 528 Hz."],["Qué son las ondas binaurales","What are binaural beats?"],["Guía","Guide"],["¿Qué son las ondas binaurales?","What are binaural beats?"],["Dos frecuencias ligeramente distintas, una en cada oído, y tu cerebro percibe la diferencia como un latido que lo invita a entrar en un estado concreto.","Two slightly different frequencies, one in each ear, and your brain perceives the difference as a beat that invites it into a particular state."],["Probar el generador","Try the generator"],["El efecto binaural","The binaural effect"],["Cuando reproducimos en un oído una frecuencia de, por ejemplo,","When we play in one ear a frequency of, for example,"],["210 Hz","210 Hz"],["y en el otro una de","and in the other a frequency of"],["216 Hz","216 Hz"],[", el cerebro no escucha dos tonos separados: percibe un",", the brain does not hear two separate tones: it perceives a"],["latido de 6 Hz","6 Hz beat"],[", la diferencia entre ambos. Ese latido no existe físicamente en el aire; nace dentro de tu sistema auditivo.",", the difference between them. That beat does not physically exist in the air; it arises within your auditory system."],["Este fenómeno se conoce como","This phenomenon is known as"],["respuesta de seguimiento de frecuencia","frequency following response"],["(frequency following response): el cerebro tiende a sincronizar su actividad eléctrica con el ritmo que percibe. Si escuchas un latido lento de ondas delta, tu actividad cerebral tiende a hacerse más lenta; si escuchas uno rápido de beta, tiende a acelerarse.","(frequency following response): the brain tends to synchronize its electrical activity with the rhythm it perceives. If you listen to a slow delta beat, your brain activity tends to slow; if you listen to a fast beta beat, it tends to accelerate."],["solo funciona con audífonos","only works with headphones"],[": cada oído debe recibir su propia frecuencia sin que se mezclen en el aire.",": each ear must receive its own frequency without the two mixing in the air."],["Las bandas de frecuencia","The frequency bands"],["Las ondas binaurales se organizan en bandas, igual que la actividad cerebral natural. Cada banda se asocia con un estado distinto:","Binaural beats are organized into bands, just like natural brain activity. Each band is associated with a different state:"],["Banda","Band"],["Rango","Range"],["Estado asociado","Associated state"],["Delta","Delta"],["0,5 – 4 Hz","0.5 – 4 Hz"],["Sueño profundo y reparador","Deep, restorative sleep"],["Theta","Theta"],["4 – 8 Hz","4 – 8 Hz"],["Meditación, creatividad, sueño ligero","Meditation, creativity, light sleep"],["Alfa","Alpha"],["8 – 13 Hz","8 – 13 Hz"],["Relajación, calma, estado despierto tranquilo","Relaxation, calm, relaxed wakefulness"],["Beta","Beta"],["13 – 30 Hz","13 – 30 Hz"],["Concentración, alerta, estudio","Concentration, alertness, study"],["Gamma","Gamma"],["30 – 50 Hz","30 – 50 Hz"],["Aprendizaje, memoria, procesamiento rápido","Learning, memory, rapid processing"],["Existen también frecuencias especiales con significado propio, como la","There are also special frequencies with meanings of their own, such as the"],["resonancia de Schumann","Schumann resonance"],["(7,83 Hz), la frecuencia electromagnética natural de la Tierra, muy popular para la calma y la conexión.","(7.83 Hz), Earth's natural electromagnetic frequency, very popular for calm and connection."],["La portadora y el latido: qué es medible y qué es simbólico","The carrier and beat: what is measurable and what is symbolic?"],["(la frecuencia base que se reproduce en cada oído) y el","(the base frequency played in each ear) and the"],["latido","beat"],["(Δf, la diferencia entre ambos oídos) son dos selectores independientes. El efecto neurológico del latido lo determina solo el Δf: la portadora cambia el timbre y la sensación subjetiva del sonido, no el estado.","(Δf, the difference between the two ears) are two independent selectors. The neurological effect of the beat is determined only by Δf: the carrier changes the timbre and subjective feel of the sound, not the state."],["Las portadoras","The carriers"],["528 Hz","528 Hz"],["y","and"],["(escala Solfeggio) y","(Solfeggio scale) and"],["136,1 Hz","136.1 Hz"],["(llamada “ancestral”) tienen valor simbólico y cultural, y mucha gente las elige por el concepto que representan. La 963 Hz es conocida como la “frecuencia de Dios” o de la divinidad: se afirma que activa la glándula pineal, conecta con la conciencia superior y armoniza con la unidad cósmica. No hay evidencia científica de propiedades curativas asociadas a estas frecuencias; aquí se ofrecen como variantes estéticas de portadora, con el mismo criterio honesto que el resto de la web.","(called “ancestral”) have symbolic and cultural value, and many people select them for what they represent. 963 Hz is known as the “God frequency” or frequency of divinity: it is claimed to activate the pineal gland, connect with higher consciousness and harmonize with cosmic unity. There is no scientific evidence of healing properties associated with these frequencies; here they are offered as aesthetic carrier variations, with the same honest approach as the rest of the website."],["La afinación de referencia de Vyneural es","Vyneural's reference tuning is"],["A = 432 Hz","A = 432 Hz"],[": las familias de portadora se escalan sobre esa referencia, de forma que cada estado conserva su tono relativo dentro de la familia — un preset grave sigue sonando más grave que uno agudo, con el mismo latido.",": carrier families are scaled around that reference, so each state retains its relative tone within the family — a low preset still sounds lower than a high one, with the same beat."],["¿Qué son y qué no son?","What are they and what are they not?"],["Son una","They are a"],["herramienta de relajación y foco","relaxation and focus tool"],[": un sonido que acompaña tu respiración, tu meditación o tu estudio. Muchas personas las usan para dormir mejor, entrar en meditación más rápido o mantener la atención, y los resultados varían de persona a persona.",": a sound that accompanies your breathing, meditation or studying. Many people use them to sleep better, enter meditation faster or maintain attention, and results vary from person to person."],["Escucha la diferencia ahora","Hear the difference now"],["Elige un estado y deja que las frecuencias te lleven. Gratis, sin cuenta.","Choose a state and let the frequencies guide you. Free, no account required."],["Abrir el generador","Open the generator"],["Cómo usar","How to use"],["Guía práctica","Practical guide"],["Cómo usar ondas binaurales","How to use binaural beats"],["Cinco pasos y menos de un minuto para empezar. Todo ocurre en tu navegador, sin cuentas ni instalaciones.","Five steps and less than a minute to get started. Everything happens in your browser, with no account or installation."],["Ir al generador","Go to the generator"],["Ponte audífonos.","Put on headphones."],["Es el paso más importante: el efecto binaural necesita un tono en cada oído. Sin audífonos no hay latido.","This is the most important step: the binaural effect needs a separate tone in each ear. Without headphones, there is no beat."],["Elige tu estado.","Choose your state."],["En la cuadrícula del generador selecciona lo que buscas: sueño profundo, meditación, relajación, concentración, energía… Cada estado tiene su frecuencia exacta ya ajustada.","Select what you need in the generator grid: deep sleep, meditation, relaxation, concentration, energy… Each state has its exact frequency already set."],["Ajusta la duración.","Adjust the duration."],["Pon un temporizador de 15, 30 o 60 minutos, o déjalo en infinito. Para dormir, el temporizador apaga todo solo.","Set a timer for 15, 30 or 60 minutes, or leave it unlimited. For sleep, the timer turns everything off automatically."],["Ajusta el volumen.","Adjust the volume."],["Un nivel cómodo, alrededor del 40–60%, es suficiente: las ondas no necesitan volumen alto.","A comfortable level around 40–60% is enough: the waves do not need a high volume."],["Añade sonido de ambiente.","Add ambient sound."],["Lluvia, río, bosque, pájaros, océano o fuego, generados en tiempo real y sincronizados con el latido. Puedes combinar varios a la vez con el mezclador.","Rain, river, forest, birds, ocean or fire, generated in real time and synchronized with the beat. Combine several at once using the mixer."],["Consejos para cada momento","Tips for every occasion"],["😴 Antes de dormir","😴 Before bedtime"],["Elige","Choose"],["(delta), baja la luz, pon el temporizador a 30 o 60 minutos y deja que el latido te lleve.","(delta), dim the lights, set the timer for 30 or 60 minutes and let the beat guide you."],["🧘 Para meditar","🧘 For meditation"],["(theta, 6 Hz) te ayuda a aquietar la mente. Siéntate cómodo, cierra los ojos y respira con el latido.","(theta, 6 Hz) helps quiet the mind. Sit comfortably, close your eyes and breathe with the beat."],["💻 Para trabajar","💻 For work"],["Foco profundo","Deep focus"],["(beta) mantienen la atención. Combínalos con lluvia suave de fondo.","(beta) sustain attention. Combine them with soft rain in the background."],["⚡ Para empezar el día","⚡ To start the day"],["Energía","Energy"],["Vitalidad","Vitality"],["(beta alta) dan un empujón de alerta y motivación por la mañana.","(high beta) provide a boost of alertness and motivation in the morning."],["¿Cuánto tiempo debo escucharlas?","How long should I listen?"],["Entre 15 y 30 minutos por sesión suele ser suficiente. Para dormir, puedes dejarlas toda la noche a volumen bajo con un temporizador que las apague solo.","15–30 minutes per session is usually enough. For sleep, you can leave them playing overnight at low volume with a timer to switch them off automatically."],["¿Necesito audífonos?","Do I need headphones?"],["Sí, imprescindibles. El efecto binaural requiere un tono distinto en cada oído, así que sin audífonos no se produce el latido.","Yes, they are essential. The binaural effect requires a different tone in each ear, so without headphones the beat does not occur."],["¿A qué volumen debo escucharlas?","What volume should I listen at?"],["A un nivel cómodo y suave, alrededor del 40–60%. Las frecuencias se perciben sin necesidad de volumen alto y así evitas la fatiga auditiva.","At a comfortable, gentle level, around 40–60%. The frequencies can be heard without high volume, avoiding auditory fatigue."],["¿Puedo usar varias bandas en una sesión?","Can I use several bands in a session?"],["Sí: puedes cambiar de estado mientras se reproduce y el audio se adapta al instante. Muchas personas empiezan con beta para trabajar y terminan con theta para relajarse.","Yes: you can change states during playback and the audio adjusts instantly. Many people start with beta for work and finish with theta for relaxation."],["Tu primera sesión te espera","Your first session awaits"],["Abre el generador, ponte los audífonos y elige tu estado.","Open the generator, put on your headphones and choose your state."],["Android","Android"],["✅ Disponible ahora","✅ Available now"],["Vyneural ya está en Google Play","Vyneural is now on Google Play"],["La misma simulación de la web, con lo que la web no puede garantizar: audio en segundo plano, controles en la pantalla bloqueada, notificaciones y alarmas con la app cerrada. Descárgala gratis desde Google Play.","The same simulation as the web, with what the web cannot guarantee: background audio, lock-screen controls, notifications and alarms when the app is closed. Download it free from Google Play."],["Descargar en Google Play","Download on Google Play"],["¿Por qué la APK?","Why the APK?"],["La versión web (y la PWA) están limitadas por el navegador: cuando la pestaña pasa a segundo plano o la pantalla se bloquea, el audio y las notificaciones dependen de políticas que el sitio no controla. La APK envuelve la misma simulación con una capa nativa de Android que sí controla esas capacidades — y nada más:","The web version (and PWA) are limited by the browser: when a tab moves into the background or the screen locks, audio and notifications depend on policies outside the website's control. The APK wraps the same simulation with a native Android layer that controls those capabilities — and nothing more:"],["el núcleo científico es exactamente el mismo código que la web","the scientific core is exactly the same code as the web version"],["Capacidad","Capability"],["Web / PWA","Web / PWA"],["APK Android","Android APK"],["Audio en primer plano","Foreground audio"],["Audio en segundo plano / pantalla bloqueada","Background audio / locked screen"],["Limitado por el navegador","Limited by the browser"],["✓ Foreground Service nativo","✓ Native Foreground Service"],["Controles en lock screen / centro de control","Lock-screen / control center controls"],["Depende del navegador","Depends on the browser"],["✓ Media Session nativa","✓ Native Media Session"],["Notificaciones con la app cerrada","Notifications with the app closed"],["No garantizado","Not guaranteed"],["✓ Canales nativos","✓ Native channels"],["Alarmas exactas","Exact alarms"],["✓ AlarmManager del sistema","✓ System AlarmManager"],["Permisos reales bajo demanda","Real on-demand permissions"],["Los que permite el navegador","Those supported by the browser"],["✓ Dialogos del sistema","✓ System dialogs"],["Funciona sin Internet","Works offline"],["✓ (PWA instalada)","✓ (Installed PWA)"],["✓ (assets locales)","✓ (Local assets)"],["Misma simulación / mismo core","Same simulation / same core"],["✓ idéntico en ambos","✓ Identical in both"],["Proyecto de código abierto","Open-source project"],["Vyneural es un proyecto de código abierto. Esta página es sobre la app nativa de Android; el repositorio con el código completo, la documentación y los pasos para compilarla vos mismo tiene su propia","Vyneural is an open-source project. This page is about the native Android app; the repository with the complete code, documentation and steps to build it yourself has its own"],["Transparencia","Transparency"],["Todo lo que hace Vyneural —la web, las simulaciones y el shell Android— está publicado en GitHub. Podés revisar el código, ver cómo se construye la APK y verificar por ti mismo qué hace (y qué no hace) la aplicación.","Everything Vyneural does — the web, simulations and Android shell — is published on GitHub. You can review the code, see how the APK is built and verify for yourself what the application does (and does not do)."],["Ver el repositorio en GitHub →","View the repository on GitHub →"],["Un solo repositorio, tres piezas","One repository, three parts"],["El proyecto vive en","The project lives at"],["github.com/matias1812/vyneural.cl","github.com/matias1812/vyneural.cl"],[". No es una caja negra: cada pieza tiene su código fuente y su documentación.",". It is not a black box: every part has source code and documentation."],["Web y PWA:","Web and PWA:"],["generador de ondas binaurales en tiempo real con Web Audio API (Vite, JavaScript puro, sin frameworks).","real-time binaural beat generator using the Web Audio API (Vite, plain JavaScript, no frameworks)."],["Núcleo científico:","Scientific core:"],["la simulación matemática, los modelos de estados y la reproducción de experimentos, separados de la interfaz para poder verificarlos.","the mathematical simulation, state models and reproduction of experiments, separate from the interface for verification."],["Shell Android:","Android shell:"],["la app (Kotlin + WebView) que envuelve la misma web con capacidades nativas: audio en segundo plano, controles en pantalla bloqueada, notificaciones y alarmas reales.","the app (Kotlin + WebView) that wraps the same website with native capabilities: background audio, lock-screen controls, notifications and real alarms."],["El núcleo de la web y el de la APK es","The web and APK cores are"],["exactamente el mismo código","exactly the same code"],[": la app no tiene lógica aparte, solo una capa nativa que la web no puede ofrecer.",": the app has no separate logic, just a native layer the web cannot offer."],["¿Por qué código abierto?","Why open source?"],["Verificable:","Verifiable:"],["Reproducible:","Reproducible:"],["la APK se construye con los pasos publicados; podés compilar la tuya y comparar el SHA-256.","the APK is built using the published steps; you can build your own and compare the SHA-256."],["Sin sorpresas:","No surprises:"],["Mejorable:","Improvable:"],["si encontrás un bug o se te ocurre una idea, el código está ahí para que la propongas.","if you find a bug or have an idea, the code is there for you to propose changes."],["Compilalo vos mismo","Build it yourself"],["La web se compila con Vite y la APK con Gradle. Los pasos exactos están en el README del repositorio; en esencia son dos comandos:","The web is built with Vite and the APK with Gradle. The exact steps are in the repository README; essentially, they are two commands:"],["npm install npm run build # → web en dist/","npm install npm run build # → web in dist/"],["cd android ./gradlew assembleRelease # → APK firmada","cd android ./gradlew assembleRelease # → signed APK"],["La firma de la APK que se distribuye usa un keystore propio del proyecto que","The distributed APK is signed with the project's own keystore, which is"],["nunca se sube al repositorio","never uploaded to the repository"],[": por eso conviene verificar el SHA-256 publicado en la página de descarga contra el archivo que recibís.",": so it is best to verify the SHA-256 published on the download page against the file you receive."],["¿Cómo contribuir?","How to contribute?"],["Hay muchas formas de aportar, y casi todas empiezan por una conversación:","There are many ways to contribute, and almost all start with a conversation:"],["Reportá un bug","Report a bug"],["con un issue: qué hiciste, qué esperabas y qué pasó.","with an issue: what you did, what you expected and what happened."],["Proponé una mejora","Suggest an improvement"],[": un estado nuevo, un ambiente, una visualización.",": a new state, ambient sound or visualization."],["Enviá un pull request","Submit a pull request"],["con el cambio explicado; se revisa con la misma honestidad con la que está escrito el código.","with an explanation of your change; it is reviewed with the same honesty with which the code is written."],["Compartí el proyecto","Share the project"],[": la mayor contribución es que alguien más lo use y lo verifique.",": the greatest contribution is for someone else to use and verify it."],["¿Preferís hablar antes de escribir código? Abrí un","Prefer to talk before writing code? Open an"],["issue en el repositorio","issue in the repository"],["📦 Repositorio","📦 Repository"],["Todo el código fuente, la documentación y los pasos de construcción:","All source code, documentation and build steps:"],["Hoja de ruta","Roadmap"],["Crecemos contigo","We grow with you"],["El MVP ya está en vivo. Esto es lo que viene.","The MVP is live. Here is what comes next."],["Vyneural crece con vos: cada semana subimos actualizaciones a la web y a la APK de Android. Acá ves qué funciona hoy, qué se está construyendo, qué se prueba y qué viene — con la misma honestidad con la que reportamos lo que todavía no se puede.","Vyneural grows with you: every week we upload updates to the web and the Android APK. Here you can see what works today, what is being built, what is being tested and what is next — with the same honesty with which we report what is not possible yet."],["El MVP hoy","The MVP today"],["Disponible","Available"],["Web y PWA","Web and PWA"],["En vivo","Live"],["APK para Android","Android APK"],["En vivo en Google Play","Live on Google Play"],["La misma simulación con lo que la web no puede garantizar: audio nativo en segundo plano y con pantalla bloqueada, controles en la pantalla de bloqueo (Media Session), alarmas reales con la app cerrada y recuperación ante cierres forzados. Funciona sin internet.","The same simulation with what the web cannot guarantee: native background and lock-screen audio, lock-screen controls (Media Session), real alarms with the app closed and recovery after forced shutdowns. Works offline."],["Cuentas y sincronización","Accounts and synchronization"],["Creá una cuenta gratis (con confirmación de correo y recuperación de contraseña) y tus favoritos, frecuencias personalizadas, alarmas, itinerarios y notificaciones push viajan entre web, PWA y APK. Todo sigue funcionando local sin cuenta: la sincronización es aditiva y opcional.","Create a free account (with email confirmation and password recovery) and your favorites, custom frequencies, alarms, schedules and push notifications move between web, PWA and APK. Everything still works locally without an account: synchronization is additive and optional."],["Notificaciones push","Push notifications"],["Con sesión iniciada, activás el push desde tu","After signing in, activate push from your"],["página de cuenta","account page"],[": el servidor guarda la suscripción del dispositivo y los avisos llegan aunque cierres la pestaña (web/PWA). Como siempre, un aviso nunca reproduce audio solo: el gesto lo ponés vos.",": the server stores the device subscription and notifications arrive even if you close the tab (web/PWA). As always, a notification never plays audio on its own: you provide the gesture."],["Auriculares Bluetooth","Bluetooth headphones"],["Validado en hardware físico: controles de play/pausa desde el auricular y comportamiento correcto al conectar o desconectar el Bluetooth durante una sesión.","Validated on physical hardware: play/pause controls from headphones and correct behavior when connecting or disconnecting Bluetooth during a session."],["En desarrollo","In development"],["Se está construyendo","Under construction"],["Más estados, ambientes y sonidos","More states, ambient sounds and audio"],["Nuevas combinaciones de frecuencia, más paisajes sonoros y control fino del mezclador de ambientes.","New frequency combinations, more soundscapes and fine control over the ambient mixer."],["Exposición del núcleo científico","Exposing the scientific core"],["Abrir el motor de simulación como módulo reutilizable (y en el futuro compilado a WASM) para que cualquiera pueda usarlo y verificarlo.","Opening the simulation engine as a reusable module (and eventually compiling it to WASM) so anyone can use and verify it."],["En prueba","In testing"],["Se está validando","Being validated"],["La parte técnica está probada en laboratorio (emulador Android y navegador real). Ahora validamos en teléfonos físicos los caminos que dependen del hardware:","The technical side has been tested in the lab (Android emulator and a real browser). We are now validating hardware-dependent paths on physical phones:"],["Ducking por llamada real","Ducking during real calls"],["Verificado con llamada simulada (el audio pausa y se recupera). Falta confirmarlo con llamadas de operadora en un teléfono físico.","Verified with a simulated call (audio pauses and resumes). Still to be confirmed with carrier calls on a physical phone."],["Safari en iPhone","Safari on iPhone"],["El camino de audio específico de iOS (ancla muda + reproducción directa) está implementado; falta validarlo en Safari real.","The iOS-specific audio path (silent anchor + direct playback) is implemented; validation in real Safari is still pending."],["Estado de las alarmas (lo que pasa de verdad)","Alarm status (what really happens)"],["Es el punto que más dudas genera, así que lo explicamos sin vueltas. Cuando guardás un recordatorio en la","This is the point that raises most questions, so we explain it plainly. When you save a reminder in the"],["APK","APK"],["La alarma vive en el reloj del sistema","The alarm lives in the system clock"],["Verificado","Verified"],["Se programa con el","It is scheduled with"],["AlarmManager","AlarmManager"],["de Android, no con un temporizador de la web. Sigue en pie con la app cerrada, la pantalla bloqueada y tras un reinicio.","on Android, not a web timer. It remains scheduled with the app closed, the screen locked and after a reboot."],["Verificado en emulador: notificación nativa entregada con el proceso muerto.","Verified in an emulator: native notification delivered while the process was stopped."],["Rutina con repetición por días","Routine with recurring days"],["Solo APK","APK only"],["En la APK podés elegir los días (lunes y jueves, toda la semana…) y la alarma se reprograma sola con vibración, aunque cierres la app. Es una función exclusiva de la APK: la web solo ofrece recordatorios de una sola vez, porque el navegador no puede reprogramar con la pestaña cerrada.","In the APK you can select days (Monday and Thursday, the entire week…) and the alarm automatically reschedules itself with vibration, even if you close the app. It is an APK-exclusive feature: the web only offers one-time reminders because the browser cannot reschedule them with the tab closed."],["La página “Tu rutina” y el selector de días solo aparecen dentro de la APK.","The “Your routine” page and day selector appear only within the APK."],["No aparece en la app Reloj de tu teléfono","It does not appear in your phone's Clock app"],["Android no permite que las apps escriban en la app de Reloj. La hora la dispara el sistema y","Android does not allow apps to write to the Clock app. The system triggers the time and"],["Vyneural muestra su propia notificación","Vyneural displays its own notification"],["a esa hora.","at that time."],["Necesita 2 permisos para avisar con la app cerrada","Two permissions are needed to notify you with the app closed"],["Notificaciones","Notifications"],["(para mostrar el aviso) y","(to display the notification) and"],["alarmas exactas","exact alarms"],["(para disparar a la hora justa; sin él, la alarma es aproximada ±1 min). La app los pide al guardar el recordatorio y muestra el estado real en el modal.","(to trigger at an exact time; without it, the alarm is approximate, ±1 min). The app requests them when you save the reminder and shows the actual status in the dialog."],["Xiaomi, Huawei y Samsung pueden no avisar","Xiaomi, Huawei and Samsung may not deliver notifications"],["Si cerrás la app con “Eliminar” desde recientes o la forzás a detener, Android congela sus alarmas y la notificación no llega. Es una limitación de los fabricantes, no de la app: no fuerces el cierre.","If you close the app with “Remove” from recent apps or force it to stop, Android freezes its alarms and notifications do not arrive. This is a manufacturer limitation, not an app limitation: do not force it to close."],["Próximamente","Coming soon"],["En el radar","On the radar"],["Horarios más inteligentes","Smarter schedules"],["Editar los pasos de un itinerario después de crearlo, duplicar itinerarios y asignarles horarios de arranque con repetición, integrados con las alarmas.","Edit itinerary steps after creation, duplicate itineraries and assign recurring start times, integrated with alarms."],["Chat de soporte en tiempo real","Real-time support chat"],["Hoy el chat de soporte funciona con consultas cortas y periódicas (mejor opción mientras el backend duerme por inactividad en el hosting actual). El objetivo es pasarlo a una conexión en vivo (WebSocket) cuando el plan de hosting lo sostenga bien, para respuestas instantáneas sin ninguna espera.","Today the support chat works with short, periodic requests (the best option while the backend sleeps after inactivity on the current hosting service). The aim is to switch to a live connection (WebSocket) when the hosting plan can support it reliably, for instantaneous responses without waiting."],["Registro de actualizaciones","Update log"],["MVP — lanzamiento","MVP — launch"],["Generador completo en la web: 31 estados (incluye gamma experimental 60/100 Hz y armónicas de Schumann), ambientes en tiempo real, temporizador, favoritos e historial.","Complete web generator: 31 states (including experimental gamma 60/100 Hz and Schumann harmonics), real-time ambient sounds, timer, favorites and history."],["APK para Android con audio nativo, controles en pantalla bloqueada, alarmas con la app cerrada y recuperación ante cierres forzados.","Android APK with native audio, lock-screen controls, alarms with the app closed and recovery after forced shutdowns."],["PWA instalable desde el navegador.","PWA installable from the browser."],["Agosto 2026","August 2026"],["Alarmas y rutinas recurrentes","Alarms and recurring routines"],["Alarmas: estado real exacta/inexacta en el modal, aviso honesto sobre la app Reloj y los fabricantes (Xiaomi/Huawei/Samsung).","Alarms: actual exact/inexact status in the dialog, honest notice regarding the Clock app and manufacturers (Xiaomi/Huawei/Samsung)."],["Rutinas recurrentes: elegí los días de la semana (lunes y jueves, toda la semana…) y la alarma se reprograma sola, con vibración y con la app cerrada.","Recurring routines: choose days of the week (Monday and Thursday, the entire week…) and the alarm automatically reschedules itself, with vibration and the app closed."],["Página","Page"],["Tu rutina","Your routine"],[": todos tus recordatorios en un solo lugar, con repetición, frecuencia y próxima sesión.",": all your reminders in one place, with recurrence, frequency and next session."],["Los recordatorios recurrentes también se exportan al calendario (Google Calendar y .ics con repetición semanal).","Recurring reminders can also be exported to the calendar (Google Calendar and .ics with weekly recurrence)."],["Corrección: la forma de onda elegida (senoidal, cuadrada…) se respeta también en frecuencias personalizadas.","Fix: the selected waveform (sine, square…) is also respected in custom frequencies."],["API de control de la web (play/pausa/anterior/siguiente) expuesta para integraciones.","Web control API (play/pause/previous/next) exposed for integrations."],["Reporte de problemas integrado en todas las páginas (burbuja 🐞, con contexto técnico automático).","Integrated problem reporting on every page (🐞 bubble, with automatic technical context)."],["Validación en hardware físico (Bluetooth, llamadas reales, iPhone).","Physical hardware validation (Bluetooth, real calls, iPhone)."],["Notificaciones push (requiere backend) y primeros pasos hacia Google Play.","Push notifications (requires a backend) and first steps toward Google Play."],["Cuentas, sincronización y push","Accounts, synchronization and push"],["Cuentas opcionales con confirmación de correo (token de verificación, reenvío y estado en la página de cuenta) y recuperación de contraseña con enlace temporal.","Optional accounts with email confirmation (verification token, resend and status on the account page), and password recovery via a temporary link."],["Mi cuenta","My account"],[": perfil, favoritos, frecuencias personalizadas, alarmas, itinerarios con vista de horario (pasos + alarmas) y estado real de notificaciones push por dispositivo.",": profile, favorites, custom frequencies, alarms, itineraries with a schedule view (steps + alarms) and actual push notification status per device."],["Guardar frecuencias personalizadas desde el generador (botón en “Ajusta tu frecuencia”) y desde la cuenta, con el mismo modal.","Save custom frequencies from the generator (button in “Adjust your frequency”) and from the account, with the same dialog."],["Sincronización de favoritos del generador con la nube al marcar/desmarcar la estrella.","Synchronize generator favorites with the cloud when toggling the star."],["Notificaciones push web con VAPID: suscripción por dispositivo desde la página de cuenta, con estado real del navegador.","Web push notifications with VAPID: per-device subscription from the account page, with actual browser status."],["Página nueva de","New"],["preguntas frecuentes","frequently asked questions"],["con acordeón accesible.","page with an accessible accordion."],["Itinerarios con horario y alarma automática","Itineraries with schedules and automatic alarms"],["Cada paso de un itinerario puede tener su propio horario (y días de repetición): al guardarlo se crea sola una alarma de recordatorio vinculada, sin pasos extra.","Each itinerary step can have its own time (and recurring days): when saved, a linked reminder alarm is automatically created without extra steps."],["El recordatorio llega por notificación push a cualquier dispositivo con sesión — ya no es exclusivo de la APK.","The reminder arrives by push notification to any signed-in device — it is no longer APK-exclusive."],["ahora también se ve y se gestiona desde la web (antes era solo APK).","can now also be viewed and managed from the web (previously APK only)."],["Frecuencias guardadas con una portada visual autogenerada según su forma de onda.","Saved frequencies with an automatically generated visual cover based on their waveform."],["APK: al tocar la notificación de una alarma (manual o de itinerario), la app abre directo en la frecuencia configurada en vez de la pantalla por defecto.","APK: when tapping an alarm notification (manual or itinerary), the app opens directly to the configured frequency instead of the default screen."],['Mejoras de sesión: aviso honesto cuando el inicio de sesión tarda (el servidor puede estar "despertando").',"Session improvements: an honest notice when sign-in takes time (the server may be “waking up”)."],["18 de agosto de 2026","August 18, 2026"],["🤝 Crecé con nosotros","🤝 Grow with us"],["Cada actualización que ves acá empezó como un reporte o una sugerencia. Si algo no te funciona o querés pedir una función, usá la burbuja","Every update you see here started as a report or suggestion. If something does not work for you or you want to request a feature, use the bubble"],["(abajo a la derecha, en cualquier página). Leemos todo.","(bottom right, on any page). We read everything."],["¿Necesito audífonos para que funcione?","Do I need headphones for it to work?"],["Sí, es imprescindible. El efecto binaural se produce cuando cada oído recibe una sola frecuencia ligeramente distinta. Sin audífonos estéreo, ambos oídos escuchan la mezcla y el efecto desaparece.","Yes, they are essential. The binaural effect occurs when each ear receives a single, slightly different frequency. Without stereo headphones, both ears hear the mixture and the effect disappears."],["¿Qué es la portadora y qué es el ritmo?","What are the carrier and the beat?"],["La portadora es la frecuencia base que suena en ambos oídos (define el tono). El ritmo (o latido) es la diferencia entre lo que oye cada oído: 10 Hz de ritmo con portadora 220 Hz significa 220 Hz en un oído y 230 Hz en el otro. El efecto binaural depende solo del ritmo; la portadora cambia el timbre.","The carrier is the base frequency that plays in both ears (it defines the tone). The rhythm (or beat) is the difference between what each ear hears: a 10 Hz beat with a 220 Hz carrier means 220 Hz in one ear and 230 Hz in the other. The binaural effect depends only on the beat; the carrier changes the timbre."],["¿Para qué sirve crear una cuenta?","What is the benefit of creating an account?"],["Con una cuenta, tus favoritos, frecuencias personalizadas, alarmas, itinerarios y el estado de las notificaciones viven en la nube y viajan entre web, PWA y APK. Es opcional y gratuita: sin cuenta, todo sigue funcionando local.","With an account, your favorites, custom frequencies, alarms, itineraries and notification status live in the cloud and move between the web, PWA and APK. It is optional and free: everything still works locally without an account."],["¿Por qué me piden confirmar el correo al registrarme?","Why am I asked to confirm my email when registering?"],["Para proteger tu cuenta: si olvidás la contraseña, el correo confirmado es la vía segura para recuperarla. Te llega un enlace de confirmación (revisá el spam). Podés reenviarlo desde tu página de cuenta.","To protect your account: if you forget your password, a confirmed email is the secure way to recover it. You receive a confirmation link (check your spam folder). You can resend it from your account page."],["Olvidé mi contraseña, ¿cómo la recupero?","I forgot my password. How do I recover it?"],["En el modal de inicio de sesión tocá “¿Olvidaste tu contraseña?”. Te enviamos un enlace válido por 30 minutos para crear una nueva. Al restablecerla, cerramos la sesión en todos tus dispositivos por seguridad.","In the sign-in dialog, tap “Forgot your password?”. We send you a link valid for 30 minutes to create a new one. When it is reset, you are signed out of all your devices for security."],["Cambié mi contraseña y me cerró la sesión en otros dispositivos. ¿Por qué?","I changed my password and was signed out on other devices. Why?"],["Es una medida de seguridad: al cambiar la contraseña (o restablecerla), invalidamos las sesiones antiguas para que solo los dispositivos donde vuelvas a iniciar sesión con la nueva clave accedan a tu cuenta.","It is a security measure: when you change or reset your password, we invalidate old sessions so that only devices where you sign in again with the new password can access your account."],["¿Qué diferencia hay entre una alarma y un itinerario?","What is the difference between an alarm and an itinerary?"],["Una alarma es un recordatorio a una hora concreta (una vez o con repetición). Un itinerario es una secuencia planificada: una lista de frecuencias con su duración, en orden. En tu página de cuenta, cada itinerario tiene una vista de horario con sus pasos y sus alarmas.","An alarm is a reminder at a specific time (once or recurring). An itinerary is a planned sequence: an ordered list of frequencies with their durations. On your account page, each itinerary has a schedule view with its steps and alarms."],["¿Las alarmas suenan solas en la web?","Do alarms go off automatically on the web?"],["En la web/PWA, la alarma es un dato sincronizado: la ejecución depende del cliente (notificación local cuando la pestaña o la PWA está activa). La APK es la única que garantiza avisos con la app cerrada y pantalla bloqueada.","On the web/PWA, the alarm is synchronized data: execution depends on the client (local notification when a tab or the PWA is active). Only the APK guarantees notifications with the app closed and the screen locked."],["¿Cómo funcionan las notificaciones push?","How do push notifications work?"],["Con sesión iniciada podés activar push desde tu página de cuenta. El servidor guarda la suscripción de tu dispositivo y te avisa aunque cierres la pestaña (requiere HTTPS; en localhost funciona igual). Un aviso push nunca reproduce audio solo: vos decidís con un gesto.","After signing in, you can enable push from your account page. The server stores your device's subscription and notifies you even if you close the tab (HTTPS required; localhost works too). A push notification never plays audio on its own: you decide with a gesture."],["¿Por qué no me llegan las notificaciones?","Why am I not receiving notifications?"],["Revisá: (1) que el dispositivo esté suscrito en tu página de cuenta (dice “este dispositivo ya está suscrito”), (2) que el navegador no tenga bloqueado el permiso de notificaciones, y (3) que estés en un contexto seguro (HTTPS o localhost).","Check: (1) that your device is subscribed on your account page (it says “this device is already subscribed”), (2) that the browser has not blocked notification permission, and (3) that you are in a secure context (HTTPS or localhost)."],["¿Qué es un itinerario sin pasos?","What is an itinerary with no steps?"],["Un itinerario puede existir solo como ancla de horario: sin pasos, funciona como un aviso de “arrancá tu sesión” a la hora que definas. Con pasos, además muestra la secuencia completa con sus duraciones.","An itinerary can exist only as a schedule anchor: without steps, it works as a “start your session” reminder at your selected time. With steps, it also displays the complete sequence with its durations."],["¿En qué se diferencia la APK de la web?","How does the APK differ from the website?"],["La cuenta, los favoritos y la sincronización son idénticos en todas las plataformas. La APK suma lo que la web no puede garantizar: audio nativo en segundo plano y con pantalla bloqueada, controles en la pantalla de bloqueo, alarmas exactas con la app cerrada y recuperación ante cierres forzados. Funciona sin internet.","Accounts, favorites and synchronization are identical on every platform. The APK adds what the website cannot guarantee: native background and lock-screen audio, lock-screen controls, exact alarms with the app closed and recovery after forced shutdowns. It works offline."],["¿Las alarmas de la APK aparecen en la app de Reloj del teléfono?","Do APK alarms appear in the phone's Clock app?"],["No. Android no permite que las apps escriban en la app de Reloj. La hora la dispara el sistema y Vyneural muestra su propia notificación a esa hora.","No. Android does not allow apps to write to the Clock app. The system triggers the time and Vyneural displays its own notification at that time."],["Mi teléfono (Xiaomi, Huawei, Samsung) no me avisa. ¿Qué hago?","My phone (Xiaomi, Huawei, Samsung) does not notify me. What should I do?"],["Si cerrás la app con “Eliminar” desde recientes o la forzás a detener, Android congela sus alarmas. Es una limitación de los fabricantes, no de la app: no fuerces el cierre y desactivá la optimización agresiva de batería para Vyneural si la ofrece tu teléfono.","If you close the app with “Remove” from recent apps or force it to stop, Android freezes its alarms. This is a manufacturer limitation, not an app limitation: do not force it to close and disable aggressive battery optimization for Vyneural if your phone offers it."],["La alarma llega pero sin sonido ni vibración (Honor/Magic OS y otros)","The alarm arrives without sound or vibration (Honor/Magic OS and others)"],["En algunos teléfonos (confirmado en Honor/Magic OS) Android baja la importancia del canal de alarma apenas concedés el permiso de notificaciones, sin que hayas descartado ninguna — es distinto al caso de cierre forzado de arriba. Si la app te muestra un aviso de “Las alarmas están silenciadas”, tocalo para ir directo al arreglo. Si no lo ves: abrí Ajustes del sistema → Apps → Vyneural → Notificaciones → canal “Alarmas Vyneural” → subí la Importancia a Urgente o Alta, y de paso desactivá la optimización de batería para Vyneural. Esto también puede pasar en Xiaomi (MIUI), Oppo (ColorOS) y OnePlus (OxygenOS).","On some phones (confirmed on Honor/Magic OS), Android reduces the alarm channel importance as soon as you grant notification permission, even if you have not dismissed any notifications — this is different from the forced shutdown case above. If the app shows an “Alarms are muted” notice, tap it to go directly to the fix. If not, open System Settings → Apps → Vyneural → Notifications → the “Vyneural Alarms” channel → raise Importance to Urgent or High, and disable battery optimization for Vyneural. This may also happen on Xiaomi (MIUI), Oppo (ColorOS) and OnePlus (OxygenOS)."],["Vyneural me avisa que un permiso quedó desactivado. ¿Qué significa?","Vyneural tells me that a permission has been disabled. What does this mean?"],["La app revisa, cada vez que abrís cualquier página, que los permisos que ya habías concedido sigan intactos — a veces el sistema (o el propio fabricante) se los saca solo, sin que hagas nada. El aviso puede ser por notificaciones revocadas, No Molestar sin permitir la alarma, canal en importancia baja (ver pregunta de arriba), alarmas exactas desautorizadas o la optimización de batería reactivada. Tocá “Arreglarlo” en el aviso para ir directo a la pantalla del sistema que lo resuelve; si lo cerrás, vuelve a aparecer a las 24 horas si el problema sigue.","Every time you open any page, the app checks that previously granted permissions are still intact — sometimes the system (or manufacturer) removes them without any action on your part. The notice may indicate revoked notifications, Do Not Disturb blocking the alarm, low channel importance (see the question above), revoked exact alarms or battery optimization being reactivated. Tap “Fix it” in the notice to go directly to the system screen where you can resolve it; if you dismiss it, the notice returns after 24 hours if the problem persists."],["Web Audio API. Audio generado en tu dispositivo, sin cuenta obligatoria.","Web Audio API. Audio generated on your device, without a mandatory account."],["y física de ondas en tiempo real: los tonos, los sonidos de ambiente y hasta las visualizaciones de agua que responden al latido. El audio se genera en tu dispositivo, sin cuenta obligatoria ni grabaciones. La sincronización de cuenta y las estadísticas opcionales usan servicios en línea.","and real-time wave physics: the tones, ambient sounds and even the water visualizations that respond to the beat. Audio is generated on your device, without a mandatory account or recordings. Account synchronization and optional analytics use online services."],["El audio se genera localmente; las funciones de cuenta y las estadísticas autorizadas usan los datos necesarios para funcionar.","Audio is generated locally; account features and consented analytics use the data needed to work."],["Presets clásicos, gratis para siempre:","Classic presets, free forever:"],["Hay estados listos para probar, cada uno con su frecuencia exacta.","There are states ready to try, each with its exact frequency."],["El audio y las simulaciones se generan en tu dispositivo. Las funciones de cuenta y las estadísticas autorizadas usan servicios en línea. La app comparte el núcleo de simulación de la web.","Audio and simulations are generated on your device. Account features and consented analytics use online services. The app shares the web simulation core."],["Una herramienta de relajación no debería exigirte fe ciega. Si vas a ponerle audífonos y dejarte llevar, lo mínimo es poder comprobar qué está sonando y cómo se usan tus datos:","A relaxation tool should not require blind faith. If you are going to put on headphones and let yourself go, the least you should be able to verify is what is playing and how your data is used:"],["puedes consultar el código y las opciones de privacidad","you can review the code and privacy options"],["podés leer el código y confirmar que el audio se genera localmente.","you can read the code and confirm that audio is generated locally."],["sin cuenta obligatoria para los estados clásicos; estadísticas bajo consentimiento.","no mandatory account for classic states; analytics with consent."],["Vyneural funciona en las tres plataformas con el mismo núcleo científico. Los estados clásicos siguen gratuitos; la cuenta es opcional y Premium ofrece funciones adicionales.","Vyneural runs on all three platforms with the same scientific core. Classic states remain free; an account is optional and Premium offers additional features."],["Generador de ondas binaurales en tiempo real con estados clásicos y especiales, sonidos de ambiente (lluvia, océano, fuego…), temporizador, favoritos e historial. Instalable como PWA; los estados clásicos no requieren cuenta.","Real-time binaural beat generator with classic and special states, ambient sounds (rain, ocean, fire…), timer, favorites and history. Installable as a PWA; classic states do not require an account."],["En el lanzamiento inicial: sin backend, sin cuentas y sin rastreo.","At the initial launch: no backend, accounts or tracking."]],Vn=`Cerrar|Close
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
42 estados de frecuencia|42 frequency states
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
Todo paso necesita un horario (desmarcá el aviso de arriba si preferís que quede solo agendado, sin notificación). Se repite cada semana en el día del itinerario; si el itinerario no tiene día, es de una sola vez.|Every step needs a time (uncheck the alert above if you only want it scheduled, without notification). It repeats weekly on the itinerary day; if the itinerary has no day, it runs once.`,Hn=Vn.split(`
`).map(e=>e.split("|")),On=new Map([...Dn,...Hn]),Bn=e=>String(e??"").replace(/\s+/g," ").trim();function De(e){return On.get(Bn(e))}function y(e){return b(e,De(e)||e)}const jn={home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',routine:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18m-12 5 2 2 4-4"/>',profile:'<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/>'};function ue(){const e=document.getElementById("site-links"),a=document.getElementById("nav-toggle");e==null||e.classList.remove("open"),a==null||a.setAttribute("aria-expanded","false"),a&&(a.textContent="☰",a.setAttribute("aria-label",y("Abrir menú")))}function io(){var s;if(document.body.classList.contains("has-app-navigation"))return;const e=document.querySelector(".site-nav"),a=document.getElementById("site-links"),n=document.getElementById("nav-toggle");if(!e||!a||!n)return;document.documentElement.classList.add("in-app"),document.body.classList.add("has-app-navigation");const t=e.querySelector(".site-brand");t&&(t.href=pe("index.html")),[...a.children].filter(c=>c.id!=="auth-nav-slot").forEach(c=>c.remove()),a.setAttribute("aria-label",y("Menú de la aplicación")),n.setAttribute("aria-controls","site-links"),n.addEventListener("click",()=>{n.setAttribute("aria-label",y(a.classList.contains("open")?"Cerrar menú":"Abrir menú"))});const i=document.createElement("nav");i.className="app-bottom-nav",i.setAttribute("aria-label",y("Navegación de la aplicación"));const o=In(location.pathname);for(const c of xe){const l=document.createElement("a");l.className="app-bottom-tab",l.href=pe(c.file),l.setAttribute("aria-label",y(c.label)),l.title=y(c.label),l.dataset.appTab=c.id,c.id===o&&l.setAttribute("aria-current","page"),l.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${jn[c.id]}</svg>`,i.append(l)}document.body.append(i),be(()=>{a.setAttribute("aria-label",y("Menú de la aplicación")),i.setAttribute("aria-label",y("Navegación de la aplicación")),n.setAttribute("aria-label",y(a.classList.contains("open")?"Cerrar menú":"Abrir menú"));for(const c of xe){const l=i.querySelector(`[data-app-tab="${c.id}"]`);l.setAttribute("aria-label",y(c.label)),l.title=y(c.label)}}),document.addEventListener("keydown",c=>{c.key==="Escape"&&a.classList.contains("open")&&(ue(),n.focus())}),document.addEventListener("pointerdown",c=>{e.contains(c.target)||ue()});const r=()=>{var u;const c=document.activeElement,l=(u=c==null?void 0:c.matches)==null?void 0:u.call(c,'textarea, [contenteditable]:not([contenteditable="false"]), input:not([type]), input:is([type="text"],[type="email"],[type="password"],[type="search"],[type="url"],[type="tel"],[type="number"])');document.body.classList.toggle("app-nav-input-focus",!!l&&c.getClientRects().length>0),l&&ue()};document.addEventListener("focusin",r),document.addEventListener("focusout",()=>setTimeout(r,0)),(s=window.visualViewport)==null||s.addEventListener("resize",r)}const aa=new WeakSet,na=new WeakMap;let D=[];const te=new WeakMap,Fn="script,style,svg,textarea,[contenteditable],#auth-nav-slot,.app-bottom-nav,.auth-menu-who,[data-i18n-skip]";function ta(e){return e&&!e.closest(Fn)&&!(e.closest("option")&&!e.closest("option").hasAttribute("value"))}function oa(e,a,n,t){const i=n.match(/^(\s*)([\s\S]*?)(\s*)$/),o=a?t:i[1]+t+i[3];o!==n&&D.push({node:e,attribute:a,original:n,english:o,last:n})}function Ia(e){const{node:a,attribute:n,original:t,english:i,last:o}=e;if(!a.isConnected)return;const r=n?a.getAttribute(n):a.data;if(r!==o&&r!==t)return;const s=ka(t,i);if(r!==s&&(n?a.setAttribute(n,s):a.data=s),e.last=s,!n){const c=a.parentElement;c&&c.children.length===0&&[...c.childNodes].every(l=>l===a||!l.textContent.trim())&&(te.has(c)||te.set(c,c.getAttribute("lang")),_e()!=="es"?c.setAttribute("lang",s===t?"es":_e()):te.get(c)===null?c.removeAttribute("lang"):c.setAttribute("lang",te.get(c)))}}function Gn(){D=D.filter(e=>e.node.isConnected);for(const e of D)Ia(e)}be(Gn);function U(e){if(!e)return;const a=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),n=D.length;for(let t=a.nextNode();t;t=a.nextNode()){if(aa.has(t)||!ta(t.parentElement))continue;const i=De(t.data);if(!i){const o=t.parentElement;o.children.length===0&&new RegExp("\\p{L}","u").test(t.data)&&!o.hasAttribute("lang")&&o.setAttribute("lang","es");continue}aa.add(t),oa(t,null,t.data,i)}for(const t of[e,...e.querySelectorAll("[title],[aria-label],[placeholder]")]){if(!ta(t))continue;let i=na.get(t);i||(i=new Set,na.set(t,i));for(const o of["title","aria-label","placeholder"]){if(i.has(o)||!t.hasAttribute(o))continue;const r=t.getAttribute(o),s=De(r);s&&(i.add(o),oa(t,o,r,s))}}for(let t=n;t<D.length;t++)Ia(D[t])}const Wn=e=>{const a=String(e||"/").replace(/\/+$/,"").split("/").pop();return a?a.replace(/\.html$/,""):"index"},ia=new Set(["index","cuenta","rutina","premium"]),ra=new Set(["beneficios","sobre-nosotros","preguntas-frecuentes","estudiar","dormir","meditar","solfeggio","que-son-las-ondas-binaurales","como-usar","descargar","codigo-abierto","hoja-de-ruta"]);function ro(){var c,l;const e=document.querySelector(".site-nav");if(e!=null&&e.querySelector(".vy-language-toggle"))return;const a=Wn(location.pathname);for(const u of document.querySelectorAll(".site-nav, .site-footer, .skip-link"))U(u);if((ia.has(a)||ra.has(a))&&U(document.querySelector("main")||document.querySelector(".wrap")),a==="index")for(const u of["#loader","#quickstart","#history-modal","#permissions-modal","#summary-modal","#pending-modal","#lamp-color-dialog","#experiment-modal","#alarm-modal"])U(document.querySelector(u));if(U(document.getElementById("cookie-banner")),!e)return;const n=document.createElement("select");n.className="vy-language-toggle",n.setAttribute("data-i18n-skip","");const t=[["auto","Auto"],["es","Español"],["en","English"],["pt","Português"],["fr","Français"],["de","Deutsch"],["it","Italiano"]];for(const[u,h]of t){const g=document.createElement("option");g.value=u,g.textContent=h,u!=="auto"&&(g.lang=u),n.append(g)}(c=e.querySelector(".site-brand"))==null||c.insertAdjacentElement("afterend",n),n.isConnected||e.append(n);const i=document.createElement("p");i.className="vy-language-note",e.insertAdjacentElement("afterend",i);const o=document.title,r={index:["Vyneural · Ondas binaurales","Vyneural · Binaural beats",{pt:"Vyneural · Batimentos binaurais",fr:"Vyneural · Battements binauraux",de:"Vyneural · Binaurale Beats",it:"Vyneural · Battiti binaurali"}],cuenta:["Mi cuenta | Vyneural","My account | Vyneural",{pt:"Minha conta | Vyneural",fr:"Mon compte | Vyneural",de:"Mein Konto | Vyneural",it:"Il mio account | Vyneural"}],rutina:["Mi rutina | Vyneural","My routine | Vyneural",{pt:"Minha rotina | Vyneural",fr:"Ma routine | Vyneural",de:"Meine Routine | Vyneural",it:"La mia routine | Vyneural"}]};!ia.has(a)&&!ra.has(a)&&((l=document.querySelector("main, .wrap"))==null||l.setAttribute("lang","es"));const s=()=>{const u=_e();document.documentElement.lang=u,document.documentElement.dataset.uiLanguage=u,n.value=_n(),n.dataset.active=u;const h=n.options[0];h.textContent="Auto · "+u.toUpperCase(),h.setAttribute("aria-label",b("Automático","Automatic")+" · "+u.toUpperCase()),h.lang=u,n.setAttribute("aria-label",b("Idioma","Language")),n.setAttribute("title",b("Idioma","Language")),i.lang=u,i.textContent=b("Algunos detalles y textos legales originales permanecen en español.","Some details and legal originals remain in Spanish."),i.hidden=u==="es",document.title=u==="es"?o:r[a]?b(...r[a]):o};n.addEventListener("change",()=>Mn(n.value)),be(s),s()}const Un={BASE_URL:"./",DEV:!1,MODE:"production",PROD:!0,SSR:!1,VITE_API_URL:"https://vyneural-backend.onrender.com"},Ra=/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/,Kn=/^[a-zA-Z0-9_.-]{3,64}$/;function Jn(e){return e.length<8?"La contraseña debe tener al menos 8 caracteres.":!/[a-zA-Z]/.test(e)||!/\d/.test(e)?"La contraseña debe incluir letras y números.":null}let m=null;const Ve=new Set;let Ce=null,f="login",qe=null,I=null,v=!1;function Yn(){try{fetch(`${typeof import.meta<"u"&&Un&&"https://vyneural-backend.onrender.com"||""}/health`,{method:"GET"}).catch(()=>{})}catch{}}function x(){return!!q()}function R(){Ve.forEach(e=>{try{e({loggedIn:x(),profile:m})}catch{}})}function Qn(e){return Ve.add(e),()=>Ve.delete(e)}function Na(){const e=document.querySelector(".site-links");if(!e)return null;let a=e.querySelector("#auth-nav-slot");return a||(a=document.createElement("div"),a.id="auth-nav-slot",a.className="auth-nav-slot",e.appendChild(a)),a}const $n='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6 8-6s8 2 8 6"/></svg>',Pe=new WeakMap;function de(){const e=document.getElementById("auth-nav-slot");if(e)for(const a of e.querySelectorAll(".auth-nav-btn span,.auth-menu-item span,[data-app-menu-action]"))Pe.has(a)||Pe.set(a,a.textContent),a.textContent=y(Pe.get(a))}be(de);function Xn(e){e.classList.add("app-auth-menu");const a={admin:"Panel de admin",permissions:"Permisos",faq:"FAQ",logout:"Cerrar sesión"};for(const n of Rn({loggedIn:x(),isAdmin:(m==null?void 0:m.is_admin)===!0})){const t=n==="admin"?"admin.html":n==="faq"?"preguntas-frecuentes.html":null,i=document.createElement(t?"a":"button");i.className="app-menu-action",i.dataset.appMenuAction=n,i.textContent=a[n],t?i.href=pe(t):i.type="button",i.addEventListener("click",()=>{var o;ue(),n==="logout"&&Je(),n==="permissions"&&(typeof((o=window.__vyneural)==null?void 0:o.openPermissions)=="function"?window.__vyneural.openPermissions():window.location.href=pe("index.html")+"#permisos")}),e.append(i)}}function N(){var S;const e=Na();if(!e)return;if(e.innerHTML="",kn()){Xn(e),de();return}if(!x()){const d=document.createElement("button");d.type="button",d.className="auth-nav-btn",d.innerHTML=`${$n}<span>Iniciar sesión</span>`,d.addEventListener("click",()=>He("login")),e.appendChild(d),de();return}const a=(m==null?void 0:m.display_name)||(m==null?void 0:m.username)||((S=m==null?void 0:m.email)==null?void 0:S.split("@")[0])||"Cuenta",n=oe((a[0]||"?").toUpperCase()),t=document.createElement("div");t.className="auth-chip-wrap";const i=document.createElement("button");i.type="button",i.className="auth-chip",i.setAttribute("aria-expanded","false"),i.setAttribute("aria-haspopup","menu"),i.innerHTML=`<span class="auth-avatar" aria-hidden="true">${n}</span><span class="auth-chip-name">${oe(a)}</span>`;const o=document.createElement("div");o.className="auth-menu",o.setAttribute("role","menu"),o.hidden=!0;const r=document.createElement("div");if(r.className="auth-menu-who",r.innerHTML=`<b>${oe(a)}</b><small>${oe((m==null?void 0:m.email)||"")}</small>`,o.appendChild(r),m&&m.email_verified===!1){const d=document.createElement("button");d.type="button",d.className="auth-menu-item auth-menu-warn",d.setAttribute("role","menuitem"),d.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/></svg><span>Confirmar mi correo</span>',d.addEventListener("click",()=>{E(),He("unverified")}),o.appendChild(d)}const c=document.createElement("button");if(c.type="button",c.className="auth-menu-item",c.setAttribute("role","menuitem"),c.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg><span>Mi cuenta</span>',c.addEventListener("click",()=>{E(),!window.location.pathname.replace(/\/+$/,"").endsWith("/cuenta")&&(window.location.href="/cuenta")}),o.appendChild(c),m&&m.is_admin){const d=document.createElement("button");d.type="button",d.className="auth-menu-item",d.setAttribute("role","menuitem"),d.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.5 8 8 10 4.5-2 8-5 8-10V6z"/><path d="m9 12 2 2 4-4"/></svg><span>Panel de admin</span>',d.addEventListener("click",()=>{E(),window.location.href="/admin"}),o.appendChild(d)}const l=document.createElement("button");l.type="button",l.className="auth-menu-item",l.setAttribute("role","menuitem"),l.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/></svg><span>Tu rutina</span>',l.addEventListener("click",()=>{E(),!window.location.pathname.replace(/\/+$/,"").endsWith("/rutina")&&(window.location.href="/rutina")}),o.appendChild(l);const u=document.createElement("button");u.type="button",u.className="auth-menu-item",u.setAttribute("role","menuitem"),u.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg><span>Permisos</span>',u.addEventListener("click",()=>{var d;if(E(),typeof((d=window.__vyneural)==null?void 0:d.openPermissions)=="function"){window.__vyneural.openPermissions();return}window.location.href="/#permisos"}),o.appendChild(u);const h=document.createElement("button");h.type="button",h.className="auth-menu-item",h.setAttribute("role","menuitem"),h.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 2-3 4"/><path d="M12 17h.01"/></svg><span>FAQ</span>',h.addEventListener("click",()=>{E(),!window.location.pathname.replace(/\/+$/,"").endsWith("/preguntas-frecuentes")&&(window.location.href="/preguntas-frecuentes")}),o.appendChild(h);const g=document.createElement("button");g.type="button",g.className="auth-menu-item auth-menu-danger",g.setAttribute("role","menuitem"),g.innerHTML='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/></svg><span>Cerrar sesión</span>',g.addEventListener("click",()=>{E(),Je()}),o.appendChild(g);function E(){o.hidden=!0,i.setAttribute("aria-expanded","false")}i.addEventListener("click",d=>{d.stopPropagation(),o.hidden=!o.hidden,i.setAttribute("aria-expanded",String(!o.hidden))}),document.addEventListener("click",d=>{t.contains(d.target)||E()}),document.addEventListener("keydown",d=>{d.key==="Escape"&&E()}),t.append(i,o),e.appendChild(t),de()}function oe(e){return String(e??"").replace(/[&<>"']/g,a=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[a])}function Zn(){return`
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
  </div>`}function et(){document.getElementById("auth-modal")||(Ce=document.createElement("div"),Ce.innerHTML=Zn(),document.body.appendChild(Ce.firstElementChild),U(document.getElementById("auth-modal")),at())}function at(){const e=document.getElementById("auth-modal");if(!e)return;const a=()=>{e.classList.add("hidden"),I&&(I=null,A("login"))};e.querySelector("#auth-close").addEventListener("click",a),e.addEventListener("click",o=>{o.target===e&&a()}),document.addEventListener("keydown",o=>{o.key==="Escape"&&!e.classList.contains("hidden")&&a()}),e.querySelectorAll(".auth-tab").forEach(o=>{o.addEventListener("click",()=>A(o.dataset.mode))});const n=e.querySelector("#auth-password"),t=e.querySelector("#auth-pw-toggle");t.addEventListener("click",()=>{const o=n.type==="password";n.type=o?"text":"password",t.textContent=o?"🙈":"👁",t.setAttribute("aria-label",y(o?"Ocultar contraseña":"Mostrar contraseña"))}),e.querySelector("#auth-form").addEventListener("submit",it),e.querySelector("#forgot-form").addEventListener("submit",rt),e.querySelector("#totp-form").addEventListener("submit",tt);const i=e.querySelector("#totp-code");Sn(i,{errorId:"totp-error"}),e.querySelector("#totp-toggle-recovery").addEventListener("click",()=>{v=!v,xa()}),e.querySelector("#totp-back").addEventListener("click",()=>{I=null,A("login")}),e.querySelector("#auth-forgot-link").addEventListener("click",()=>A("forgot")),e.querySelector("#forgot-back").addEventListener("click",()=>A("login")),e.querySelector("#sent-resend").addEventListener("click",()=>ca()),e.querySelector("#sent-done").addEventListener("click",a),e.querySelector("#unverified-resend").addEventListener("click",()=>ca()),e.querySelector("#unverified-close").addEventListener("click",a)}function A(e){const a=document.getElementById("auth-modal");if(!a)return;const n=f;f=["register","forgot","sent","unverified","totp"].includes(e)?e:"login";const i=f==="login"||f==="register";if(a.querySelector("#auth-view-form").hidden=!i,a.querySelector("#auth-view-forgot").hidden=f!=="forgot",a.querySelector("#auth-view-sent").hidden=f!=="sent",a.querySelector("#auth-view-unverified").hidden=f!=="unverified",a.querySelector("#auth-view-totp").hidden=f!=="totp",a.querySelector(".auth-foot").style.display=i?"":"none",f==="totp"&&(a.querySelector("#auth-title").textContent=b("Verificación en dos pasos","Two-step verification"),a.querySelector("#auth-sub").textContent=b("Un paso más para confirmar que sos vos.","One more step to confirm it is you.")),!i){G(null),X(null),_(null);return}a.querySelectorAll(".auth-tab").forEach(r=>{const s=r.dataset.mode===f;r.classList.toggle("active",s),r.setAttribute("aria-selected",String(s))});const o=f==="register";o&&n!==f&&!a.classList.contains("hidden")&&j("signup_viewed"),a.querySelector("#auth-username-field").hidden=!o,a.querySelector("#auth-display-field").hidden=!o,a.querySelector("#auth-confirm-field").hidden=!o,a.querySelector("#auth-coupon-field").hidden=!o,a.querySelector("#auth-terms-field").hidden=!o,a.querySelector("#auth-title").textContent=y(o?"Crear cuenta":"Iniciar sesión"),a.querySelector("#auth-sub").textContent=o?b("Creá tu cuenta gratis y confirmá tu correo. Podés sincronizar favoritos entre dispositivos al iniciar sesión.","Create a free account and confirm your email. Sync favorites across devices when signed in."):b("Tu cuenta sincroniza favoritos, frecuencias y rutinas entre dispositivos.","Your account syncs favorites, frequencies and routines across devices."),a.querySelector("#auth-submit").textContent=y(o?"Crear cuenta":"Iniciar sesión"),a.querySelector("#auth-password").autocomplete=o?"new-password":"current-password",a.querySelector("#auth-pw-hint").classList.toggle("hidden",!o),a.querySelector("#auth-forgot-link").style.display=o?"none":"",G(null),X(null)}function G(e){const a=document.getElementById("auth-modal");if(!a)return;const n=a.querySelector("#auth-error");n.textContent=e||"",n.classList.toggle("hidden",!e)}function X(e){const a=document.getElementById("auth-modal");if(!a)return;const n=a.querySelector("#forgot-error");n.textContent=e||"",n.classList.toggle("hidden",!e)}function _(e){const a=document.getElementById("auth-modal");if(!a)return;const n=a.querySelector("#totp-error");n&&(n.textContent=e||"",n.classList.toggle("hidden",!e),An(a.querySelector("#totp-code"),!!e&&!v))}function xa(){const e=document.getElementById("auth-modal");if(!e)return;const a=e.querySelector("#totp-code-field"),n=e.querySelector("#totp-recovery-field"),t=e.querySelector("#totp-toggle-recovery"),i=e.querySelector("#totp-intro");a.hidden=v,n.hidden=!v,v?(e.querySelector("#totp-code").value="",ba(e.querySelector("#totp-code"))):e.querySelector("#totp-recovery").value="",t.textContent=v?b("Usar el código de mi app de autenticación","Use my authenticator app code"):y("Usar un código de recuperación"),i.textContent=v?b("Ingresá uno de los códigos de recuperación que guardaste al activar la verificación en dos pasos.","Enter one of the recovery codes you saved when enabling two-step verification."):b("Tu cuenta tiene verificación en dos pasos. Abrí tu app de autenticación e ingresá el código de 6 dígitos.","Your account uses two-step verification. Open your authenticator app and enter the 6-digit code."),_(null),setTimeout(()=>{const o=e.querySelector(v?"#totp-recovery":"#totp-code");o&&o.focus()},30)}function nt(e){I=e,v=!1,A("totp");const a=document.getElementById("auth-modal");a&&(a.querySelector("#totp-code").value="",ba(a.querySelector("#totp-code")),a.querySelector("#totp-recovery").value="",a.classList.remove("hidden")),xa()}async function tt(e){e.preventDefault();const a=document.getElementById("auth-modal");if(!a)return;if(!I){A("login"),G("La verificación venció. Volvé a iniciar sesión.");return}const n=a.querySelector("#totp-code").value.replace(/\s+/g,""),t=a.querySelector("#totp-recovery").value.trim();if(v){if(!t)return _("Ingresá uno de tus códigos de recuperación.")}else if(!/^\d{6}$/.test(n))return _("El código son 6 dígitos.");const i=a.querySelector("#totp-submit");i.disabled=!0,i.textContent="Verificando…",_(null);const o=setTimeout(()=>{i.textContent="Despertando el servidor… puede tardar unos segundos"},Ke);try{await Fa(v?{challenge_token:I,recovery_code:t}:{challenge_token:I,code:n}),j("login_succeeded"),I=null,await ee(),a.classList.add("hidden"),N(),R(),document.dispatchEvent(new CustomEvent("vyneural:auth",{detail:{type:"login"}})),_a()}catch(r){r&&r.status===401?_(v?"Ese código de recuperación no es válido o ya se usó. Probá con otro.":"El código no es correcto o venció. Revisá el código actual de tu app e intentá de nuevo."):_(we(r))}finally{clearTimeout(o),i.disabled=!1,i.textContent="Verificar"}}function ot(){const e=document.getElementById("auth-modal"),a=e.querySelector("#auth-email").value.trim(),n=e.querySelector("#auth-password").value;if(!Ra.test(a))return"Ingresá un email válido.";const t=Jn(n);if(t)return t;if(f==="register"){const i=e.querySelector("#auth-username").value.trim();if(i&&!Kn.test(i))return"El nombre de usuario solo puede tener letras, números, puntos, guiones y guiones bajos (3 a 64 caracteres).";if(e.querySelector("#auth-confirm").value!==n)return"Las contraseñas no coinciden.";if(!e.querySelector("#auth-terms").checked)return"Tenés que aceptar los Términos y condiciones para crear la cuenta.";if(!e.querySelector("#auth-age-18").checked)return"Tenés que confirmar que sos mayor de 18 años para crear una cuenta."}return null}const Ke=4e3;function sa(e){const a=document.getElementById("auth-modal");if(!a)return;const n=a.querySelector("#auth-submit");n.disabled=e,n.classList.toggle("auth-pending",e),n.textContent=e?f==="register"?"Creando cuenta…":"Ingresando…":f==="register"?"Crear cuenta":"Iniciar sesión",clearTimeout(qe),qe=null,e&&(qe=setTimeout(()=>{n.textContent="Despertando el servidor… puede tardar unos segundos"},Ke))}async function it(e){var o;e.preventDefault();const a=document.getElementById("auth-modal"),n=a.querySelector("#auth-email").value.trim(),t=a.querySelector("#auth-password").value,i=ot();if(i){G(i);return}sa(!0),G(null);try{if(f==="register"){const r=a.querySelector("#auth-username").value.trim()||void 0,s=a.querySelector("#auth-display").value.trim()||void 0,c=a.querySelector("#auth-coupon").value.trim()||void 0,l=j("signup_submitted");await Ba({email:n,password:t,username:r,display_name:s,coupon_code:c,marketing_consent:((o=a.querySelector("#auth-marketing-consent"))==null?void 0:o.checked)===!0}),l&&j("signup_acknowledged"),La({title:"Casi listo: revisá tu correo",text:`Te enviamos un correo a ${n}. Abrilo para terminar y después iniciá sesión. Revisá también el spam.`,resend:!1})}else{let r;try{r=await ja({email:n,password:t})}catch(s){if(s&&s.status===403){await ee(),N(),R(),A("unverified");return}throw s}if(r&&r.requires_totp){nt(r.challenge_token);return}j("login_succeeded"),await ee(),a.classList.add("hidden"),N(),R(),document.dispatchEvent(new CustomEvent("vyneural:auth",{detail:{type:"login"}})),_a()}}catch(r){G(we(r))}finally{sa(!1)}}async function rt(e){e.preventDefault();const a=document.getElementById("auth-modal"),n=a.querySelector("#forgot-email").value.trim();if(!Ra.test(n)){X("Ingresá un email válido.");return}const t=a.querySelector("#forgot-submit"),i=t.textContent;t.disabled=!0,X(null);const o=setTimeout(()=>{t.textContent="Despertando el servidor… puede tardar unos segundos"},Ke);try{await Ka(n),La({title:"Revisá tu correo",text:"Si esa cuenta existe, te enviamos un enlace para restablecer tu contraseña (válido por 30 minutos).",resend:!1})}catch(r){X(we(r))}finally{clearTimeout(o),t.disabled=!1,t.textContent=i}}function La({title:e,text:a,resend:n}){const t=document.getElementById("auth-modal");t&&(A("sent"),t.querySelector("#sent-title").textContent=e||"Revisá tu correo",t.querySelector("#sent-text").textContent=a||"",t.querySelector("#sent-resend").style.display="none")}async function ca(){if(!x()){ie("Para reenviarte el correo necesitamos tu sesión abierta, y todavía no la tenés. Buscá el correo de confirmación que ya te mandamos (revisá el spam) o escribinos por Instagram (@vyneural.cl) y lo resolvemos.",!0);return}const e=document.getElementById("auth-modal"),a=e&&e.querySelector("#unverified-resend, #sent-resend");a&&(a.disabled=!0,a.dataset.resendLabel=a.textContent,a.textContent="Enviando…");try{const n=await Ua();n&&n.email_sent===!1?ie("No pudimos enviar el correo: el servidor de correo no está funcionando en este momento. Escribinos por Instagram (@vyneural.cl) y te ayudamos.",!0):ie("Correo reenviado. Revisá tu bandeja (y el spam).",!1)}catch(n){ie(we(n),!0)}finally{a&&(a.textContent=a.dataset.resendLabel||a.textContent,a.disabled=!1)}}function ie(e,a){const n=document.getElementById("auth-modal");if(!n)return;const t=n.querySelector("#auth-view-sent"),i=n.querySelector("#sent-title"),o=n.querySelector("#sent-text"),r=n.querySelector("#sent-resend"),s=!t.hidden;i.textContent=a?"No se pudo reenviar":"Correo reenviado",o&&(o.textContent=e,o.classList.toggle("auth-resend-error",!!a)),r&&(r.style.display=a||s?"":"none"),s||A("sent")}function st(e,a){return e&&e.detail||a}function we(e){const a=e&&e.status,n=st(e,"");return a===429?"Demasiados intentos. Esperá un momento y volvé a intentar.":a===409?/verificad/i.test(n)?"Tu correo ya está confirmado. Iniciá sesión normalmente.":"Ese nombre de usuario ya está en uso. Probá con otro.":a===401?"Email o contraseña incorrectos.":a===404||a>=500?"El servidor de cuentas no está disponible en este momento. Intentá en unos minutos o escribinos por Instagram (@vyneural.cl).":a===403?/confirmá tu correo/i.test(n)?"Tenés que confirmar tu correo para iniciar sesión. Revisá tu bandeja.":"Tu cuenta está inactiva. Contactanos por Instagram (@vyneural.cl).":a===422?/contraseña/i.test(n)?"La contraseña debe tener al menos 8 caracteres e incluir letras y números.":/email/i.test(n)?"Ingresá un email válido.":/username/i.test(n)?"El nombre de usuario no es válido (letras, números, . _ -, 3 a 64 caracteres).":"Revisá los datos ingresados.":a===0?"No hay conexión con el servidor. Revisá tu conexión e intentá de nuevo.":n&&typeof n=="string"?n.slice(0,200):"Algo salió mal. Intentá de nuevo."}async function ee(){if(!x()){m=null;return}try{m=await Wa()}catch{m=null}}async function ct(){const e=[3e3,6e3,12e3,2e4,3e4,3e4,3e4,3e4,3e4,3e4,3e4,3e4,3e4];for(let a=0;;a++){if(await ee(),m||!x()||a>=e.length)return;await new Promise(n=>setTimeout(n,e[a]))}}function _a(){const e=dn().catch(()=>!1);Promise.all([e,va().catch(()=>!1)]).catch(()=>{}),Da()}const Ma="vyneural_push_banner_dismissed";function lt(){try{return localStorage.getItem(Ma)==="true"}catch{return!1}}function la(){try{localStorage.setItem(Ma,"true")}catch{}}function ut(){return typeof window<"u"&&!!(window.AndroidBridge||window.AndroidBridgeNative)}function dt(){if(document.getElementById("vyneural-push-banner"))return;const e=document.createElement("div");e.id="vyneural-push-banner",e.className="push-banner",e.innerHTML=`
    <span class="push-banner-text">🔔 Activá notificaciones para que tus recordatorios avisen aunque cierres el navegador.</span>
    <span class="push-banner-actions">
      <button type="button" class="push-banner-btn" id="push-banner-accept">Activar</button>
      <button type="button" class="push-banner-btn push-banner-btn-ghost" id="push-banner-dismiss">Ahora no</button>
    </span>`,document.body.appendChild(e);const a=()=>e.remove();e.querySelector("#push-banner-dismiss").addEventListener("click",()=>{la(),a()}),e.querySelector("#push-banner-accept").addEventListener("click",async n=>{const t=n.currentTarget;t.disabled=!0,t.textContent="Activando…",await Be().catch(()=>{}),la(),a()})}async function Da(){if(!ut()&&!(typeof Notification>"u"||!("serviceWorker"in navigator)||!("PushManager"in window))){if(Notification.permission==="granted"){Be().catch(()=>{});return}if(!(Notification.permission!=="default"||lt())&&!(typeof location<"u"&&location.pathname.replace(/\/+$/,"")==="/cuenta")){try{const e=await fa();if(!e||!e.configured)return}catch{return}dt()}}}function ua(){he(),m=null,N(),R(),document.dispatchEvent(new CustomEvent("vyneural:auth",{detail:{type:"logout"}}))}async function Je(){try{await Ga()}catch{he()}m=null,N(),R(),document.dispatchEvent(new CustomEvent("vyneural:auth",{detail:{type:"logout"}}))}function He(e){et();const a=document.getElementById("auth-modal");if(!a)return;const n=a.classList.contains("hidden");A(e||"login"),a.classList.remove("hidden"),n&&f==="register"&&j("signup_viewed"),Yn(),setTimeout(()=>{const t=f==="forgot"?a.querySelector("#forgot-email"):f==="totp"?a.querySelector("#totp-code"):a.querySelector("#auth-email");t&&t.focus()},30)}function da(){Na(),N(),R(),x()&&(ct().finally(()=>{N(),R(),va().catch(()=>{})}),Da()),window.__vyneuralAuth={open:He,onAuthChange:Qn,isLoggedIn:x,getProfile:()=>m,refresh:()=>ee().then(()=>{N(),R()}),logout:Je,expireSession:ua},document.addEventListener("vyneural:session-expired",ua)}typeof window<"u"&&typeof document<"u"&&(document.readyState==="loading"?document.addEventListener("DOMContentLoaded",da,{once:!0}):da());export{Qt as $,Sn as A,ht as B,ft as C,ba as D,Ra as E,gt as F,yt as G,Et as H,At as I,T as J,_t as K,Tt as L,An as M,Bt as N,Ot as O,Jt as P,ao as Q,mn as R,k as S,U as T,no as U,j as V,Oe as W,Ct as X,Ut as Y,y as Z,pt as _,Yt as a,$t as a0,Wt as a1,Kt as a2,jt as a3,dn as a4,me as a5,to as a6,_e as a7,w as a8,Ht as a9,Ft as aa,qt as ab,bt as ac,vt as ad,Gt as ae,Vt as af,je as ag,ye as ah,kn as ai,io as aj,Xt as ak,Zt as al,ge as am,En as an,oo as ao,ro as ap,eo as aq,Ja as ar,Ya as as,hn as b,Rt as c,xt as d,st as e,ga as f,Lt as g,Pt as h,Mt as i,pn as j,nn as k,It as l,Wa as m,Dt as n,be as o,fa as p,zt as q,gn as r,Be as s,b as t,Nt as u,kt as v,Ua as w,St as x,Jn as y,wt as z};
