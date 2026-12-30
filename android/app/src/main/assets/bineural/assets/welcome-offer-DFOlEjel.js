import{X as C,t as r,J as f}from"./auth-Bm9Jh-Hx.js";import{getAccessToken as y}from"./client-BqnjU3_8.js";import{m as E,c as w}from"./premium-pricing-BmII_VTb.js";import{G as s}from"./site-DiD1DEQS.js";import{c as L}from"./price-celebration-4Xac6Qby.js";import"./premium-gate-bn6pthrU.js";import"./marketing-mmcaP663.js";const v="vyneural-welcome-premium-v1";let b=!1;async function B({premium:h,isIdle:i,onDismiss:l}){var p;if(b||!i()||!s())return!1;b=!0;try{if(localStorage.getItem(v))return!1}catch{return!1}const g=y();let c=!1,u;const o=()=>{c=!0};document.addEventListener("pointerdown",o,{capture:!0}),document.addEventListener("keydown",o,{capture:!0});let n;try{n=await Promise.race([Promise.all([h(),C()]),new Promise(a=>{u=setTimeout(()=>a(null),2e3)})])}catch{return c?null:!1}finally{clearTimeout(u),document.removeEventListener("pointerdown",o,!0),document.removeEventListener("keydown",o,!0)}if(c)return null;if(!n||y()!==g||n[0]||!i()||!s())return!1;const m=(p=n[1])==null?void 0:p.plans,t=E(m==null?void 0:m.monthly);if(!t)return!1;const P=!!(window.AndroidBridge||window.AndroidBridgeNative),$=location.protocol==="file:"?"./":"/",e=document.createElement("dialog");e.id="welcome-premium-modal",e.className="premium-offer welcome-premium",e.setAttribute("aria-labelledby","welcome-premium-title"),e.setAttribute("aria-describedby","welcome-premium-desc"),e.innerHTML=`
    <div class="welcome-premium-header">
      <img src="${$}icons/icon-192.png" width="48" height="48" alt="">
      <span>Vyneural Premium</span>
      <button type="button" class="premium-offer-close" aria-label="${r("Cerrar oferta","Close offer")}" autofocus>✕</button>
    </div>
    <div class="premium-offer-body">
      <span class="welcome-premium-label">✦ ${r("Conoce Premium","Discover Premium")}</span>
      <h2 id="welcome-premium-title">${r("¡Tu momento es ahora!","Your moment is now!")}</h2>
      <p id="welcome-premium-desc">${r("Descubre todas las experiencias Premium desde tu primer período.","Discover every Premium experience from your first period.")}</p>
      <div class="welcome-premium-deal price-celebration">
        <span class="price-celebration-sparks" aria-hidden="true"></span>
        <span class="price-celebration-label">${r("Precio actual del plan mensual","Current monthly plan price")}</span>
        <p class="welcome-premium-price price-celebration-amount"><strong></strong><span></span></p>
        <p class="welcome-premium-daily"></p>
      </div>
      <ul class="welcome-premium-benefits">
        <li>${r("Frecuencias personalizadas","Custom frequencies")}</li>
        <li>${r("Alarmas y rutinas ilimitadas","Unlimited alarms and routines")}</li>
        <li>${r("Acceso a todas las experiencias Premium","Access to all Premium experiences")}</li>
      </ul>
      <a class="premium-offer-cta" href="${location.protocol==="file:"?"./premium.html":"/premium"}?via=welcome#plan-monthly">${r("Ver plan mensual","View monthly plan")} <span aria-hidden="true">→</span></a>
      <p class="premium-offer-terms"></p>
      <button class="welcome-premium-free" type="button">${r("Continuar gratis","Continue for free")}</button>
    </div>`,e.querySelector(".welcome-premium-price strong").textContent=w.format(t.amount),e.querySelector(".welcome-premium-price span").textContent=` / ${t.days} ${r("días","days")}`,e.querySelector(".welcome-premium-daily").textContent=r(t.daily,t.amount/t.days<100?"Less than $100 a day":`Equivalent to ${w.format(Math.round(t.amount/t.days))} a day`),e.querySelector(".premium-offer-terms").textContent=P?r("Precio web de referencia en CLP. Consulta el precio final y la renovación en Google Play.","Web reference price in CLP. Check the final price and renewal on Google Play."):r(`Renovación cada ${t.days} días. Cancela cuando quieras desde tu cuenta.`,`Renews every ${t.days} days. Cancel whenever you want from your account.`);let d=!1;e.querySelector("a").addEventListener("click",()=>{d=!0,f("offer_clicked","welcome","monthly")}),e.querySelectorAll("button").forEach(a=>a.addEventListener("click",()=>e.close())),e.addEventListener("click",a=>{a.target===e&&e.close()}),e.addEventListener("close",()=>{e.remove(),!d&&i()&&s()&&(l==null||l())},{once:!0}),document.body.append(e);try{e.showModal()}catch{return e.remove(),!1}L(e.querySelector(".price-celebration"));try{localStorage.setItem(v,"1")}catch{}return f("offer_viewed","welcome","monthly"),!0}export{s as idleForWelcome,B as showWelcomeOffer};
