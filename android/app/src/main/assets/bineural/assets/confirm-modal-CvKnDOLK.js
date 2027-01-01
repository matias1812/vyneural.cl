function m(){return`
  <dialog class="auth-modal" id="confirm-modal">
    <div class="auth-card">
      <button type="button" class="auth-close" id="confirm-modal-close" aria-label="Cerrar">✕</button>
      <h3 id="confirm-modal-title"></h3>
      <p id="confirm-modal-text" class="rutina-hint"></p>
      <button type="button" class="auth-submit" id="confirm-modal-ok"></button>
    </div>
  </dialog>`}let c=!1,o=null;function s(){if(c)return;c=!0;const n=document.createElement("div");n.innerHTML=m(),document.body.appendChild(n.firstElementChild);const t=document.getElementById("confirm-modal"),e=l=>{if(o){const i=o;o=null,i(l)}t.open&&t.close()};t.querySelector("#confirm-modal-close").addEventListener("click",()=>e(!1)),t.querySelector("#confirm-modal-ok").addEventListener("click",()=>e(!0)),t.addEventListener("click",l=>{l.target===t&&e(!1)}),t.addEventListener("close",()=>{o&&e(!1)})}function r({title:n,text:t,confirmLabel:e,danger:l}){if(s(),o){const d=o;o=null,d(!1)}const i=document.getElementById("confirm-modal");document.getElementById("confirm-modal-title").textContent=n,document.getElementById("confirm-modal-text").textContent=t;const a=document.getElementById("confirm-modal-ok");return a.textContent=e,a.classList.toggle("cuenta-btn-danger",!!l),i.open||i.showModal(),new Promise(d=>{o=d})}function u({title:n,text:t,confirmLabel:e="Confirmar",danger:l=!1}){return r({title:n,text:t,confirmLabel:e,danger:l})}function f({title:n,text:t,confirmLabel:e="Entendido"}){return r({title:n,text:t,confirmLabel:e,danger:!1})}export{u as c,f as n};
