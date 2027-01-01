import{getAccessToken as f}from"./client-BrDOoHXQ.js";import{h as A,J as g,W as P,t as m,X as C,T as S}from"./auth-D8NzqBO7.js";import{s as L}from"./site-D-ktB83S.js";function E(t){const r={alpha:!1,antialias:!1},n=t.getContext("webgl2",r),e=n||t.getContext("webgl",r);if(!e)return null;const o=e.createProgram(),a=n?`#version 300 es
`:"",i=n?"in":"attribute",l=n?"orbitColor":"gl_FragColor",s=[[e.VERTEX_SHADER,`${a}${i} vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`],[e.FRAGMENT_SHADER,`${a}
      precision mediump float;
      ${n?"out vec4 orbitColor;":""}
      uniform vec2 size;
      uniform float time;
      float hash(vec2 cell) {
        vec3 p = fract(vec3(cell.xyx) * .1031);
        p += dot(p, p.yzx + 33.33);
        return fract((p.x + p.y) * p.z);
      }
      float stars(vec2 p, float scale, float drift) {
        vec2 grid = p * scale + vec2(drift * time, 0.);
        vec2 cell = floor(grid);
        float seed = hash(cell);
        vec2 center = .25 + .5 * vec2(hash(cell + 13.), hash(cell + 47.));
        float point = length(fract(grid) - center);
        float twinkle = .64 + .36 * sin(time * 1.3 + seed * 80.);
        return (1. - smoothstep(.025, .10, point)) * step(.74, seed) * twinkle;
      }
      void main() {
        vec2 p = (2. * gl_FragCoord.xy - size) / size.y;
        float r = length(p);
        float a = atan(p.y, p.x);
        float turn = a - time * .34;
        float bloom = .5 + .5 * sin(time * .88);
        float petals = mix(cos(5. * turn), cos(8. * turn + .7), bloom);
        float contour = r - (.55 + .11 * petals + .06 * sin(time * 1.4));
        float threads = pow(.5 + .5 * cos(83. * contour - time * 3.2), 12.);
        float halo = exp(-6. * abs(contour));
        float crest = exp(-75. * abs(contour));
        float ripple = pow(.5 + .5 * cos(32. * r - time * 3.5), 10.);
        vec3 cyan = vec3(.12, .82, 1.);
        vec3 magenta = vec3(1., .16, .58);
        vec3 hue = mix(cyan, magenta, .5 + .5 * cos(2. * turn + r * 4.));
        float nebula = exp(-2.6 * abs(p.y + .24 * p.x - .13 * sin(p.x * 4. + time * .22)));
        nebula *= exp(-.65 * p.x * p.x);
        vec3 color = vec3(.025, .019, .075) + vec3(.15, .065, .26) * nebula;
        color += vec3(.68, .75, 1.) * stars(p, 18., .24) * .58;
        color += vec3(.94, .83, 1.) * stars(p + 3.1, 9., -.16) * .72;
        color += hue * halo * (.14 + .58 * threads);
        color += mix(hue, vec3(.85, .79, 1.), .65) * crest * .65;
        color += mix(magenta, cyan, bloom) * ripple * .20 * exp(-2.2 * r);
        color += vec3(.47, .24, .9) * (.14 + .09 * bloom) * exp(-7. * r);
        vec2 orbitPlane = vec2(p.x * .8 + p.y * .6, p.y * .8 - p.x * .6);
        orbitPlane.y *= 3.5;
        float orbit = length(orbitPlane);
        float orbitAngle = atan(orbitPlane.y, orbitPlane.x);
        float arc = exp(-100. * abs(orbit - .96)) + .44 * exp(-90. * abs(orbit - 1.16));
        vec3 ice = vec3(.38, .74, 1.);
        color += ice * arc * (.25 + .32 * pow(.5 + .5 * cos(orbitAngle - time * .65), 5.));

        float planetRadius = .40;
        float planet = 1. - smoothstep(planetRadius - .008, planetRadius + .008, r);
        float sunlight = pow(.5 + .5 * cos(a - 2.15), 3.);
        float atmosphere = exp(-45. * abs(r - planetRadius));
        vec3 planetColor = vec3(.022, .017, .06) + vec3(.12, .055, .22) * sunlight * r;
        color = mix(color, planetColor, planet);
        color += mix(magenta, ice, sunlight) * atmosphere * (.16 + .82 * sunlight);
        color += ice * arc * .36 * planet * smoothstep(-.03, .03, orbitPlane.y);

        vec2 satellite = vec2(.96 * cos(time * .8), .96 * sin(time * .8) / 3.5);
        float trail = length(vec2(dot(p, vec2(.8, .6)), dot(p, vec2(-.6, .8))) - satellite);
        color += ice * (.52 * exp(-34. * trail) + .9 * exp(-180. * trail));
        ${l} = vec4(color, 1.);
      }
    `]];for(const[h,w]of s){const p=e.createShader(h);e.shaderSource(p,w),e.compileShader(p),e.attachShader(o,p),e.deleteShader(p)}if(e.linkProgram(o),!e.getProgramParameter(o,e.LINK_STATUS))return e.deleteProgram(o),null;e.useProgram(o),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),e.STATIC_DRAW);const u=e.getAttribLocation(o,"p");e.enableVertexAttribArray(u),e.vertexAttribPointer(u,2,e.FLOAT,!1,0,0);const d=e.getUniformLocation(o,"size"),x=e.getUniformLocation(o,"time");return h=>e.isContextLost()?!1:(e.viewport(0,0,t.width,t.height),e.uniform2f(d,t.width,t.height),e.uniform1f(x,h),e.drawArrays(e.TRIANGLES,0,3),!0)}let c=null,v=0;const R=3e4;async function b({requireVerified:t=!1}={}){const r=f();if(!r)return!1;const n=v,e=Date.now();if(c&&c.token===r&&e-c.at<R)return c.value;const o=()=>n===v&&!!f();try{const a=await A();if(!o())return!1;if(f()!==r)return b({requireVerified:t});const i=!!(a&&a.is_premium);return c={value:i,at:Date.now(),token:r},i}catch{return o()?f()!==r?b({requireVerified:t}):t?!!((c==null?void 0:c.token)===r&&c.value):!0:!1}}function F(){c=null,v++}let y;function T(){const t=document.createElement("dialog");t.className="premium-offer",t.id="premium-required-modal",t.setAttribute("aria-labelledby","premium-offer-title"),t.setAttribute("aria-describedby","premium-required-text"),t.innerHTML=`
    <div class="premium-offer-visual" aria-hidden="true"><canvas width="480" height="240" hidden></canvas></div>
    <div class="premium-offer-brand">
      <span class="premium-offer-brand-icon"><img src="${location.protocol==="file:"?"./icons/icon-192.png":"/icons/icon-192.png"}" alt="" width="34" height="34"></span>
      Vyneural
    </div>
    <button type="button" class="premium-offer-close" aria-label="Cerrar oferta" autofocus>✕</button>
    <div class="premium-offer-body">
      <h2 id="premium-offer-title">Tu ritmo, a tu medida.</h2>
      <p id="premium-required-text"></p>
      <p class="premium-offer-benefits">Explora Especiales, personaliza tus frecuencias y guarda tus mezclas para volver a ellas cuando quieras.</p>
      <p class="premium-offer-price" data-price hidden></p>
      <a class="premium-offer-cta" href="${location.protocol==="file:"?"./premium.html":"/premium"}#premium-plans">
        Comparar planes Premium <span aria-hidden="true">↗</span>
      </a>
      <p class="premium-offer-terms"></p>
      <button type="button" class="premium-offer-continue">Seguir escuchando gratis</button>
    </div>`;const r=t.querySelector("canvas"),n=matchMedia("(prefers-reduced-motion: reduce)");let e,o;function a(){cancelAnimationFrame(e),r.hidden=!0}function i(){if(a(),!t.open||n.matches||(o??(o=E(r)),!o||!o(0)))return;r.hidden=!1;const l=performance.now();function s(u){if(!t.open||!o((u-l)/1e3))return a();e=requestAnimationFrame(s)}e=requestAnimationFrame(s)}return t.querySelector(".premium-offer-close").addEventListener("click",()=>t.close()),t.querySelector(".premium-offer-continue").addEventListener("click",()=>t.close()),t.addEventListener("click",l=>{l.target===t&&t.close()}),t.addEventListener("close",a),n.addEventListener("change",i),r.addEventListener("webglcontextlost",l=>{l.preventDefault(),a()}),r.addEventListener("webglcontextrestored",()=>{o=null,i()}),document.body.append(t),S(t),{modal:t,animate:i}}function $(t){var i;if(L())return;y??(y=T());const{modal:r,animate:n}=y;if(r.querySelector("#premium-required-text").textContent=t,r.open)return;r.showModal(),g("offer_viewed","gate");const e=r.querySelector(".premium-offer-cta");e.href=e.href.split("#")[0].split("?")[0]+"?via=gate#premium-plans",e.onclick=()=>g("offer_clicked","gate"),n();const o=r.querySelector("[data-price]");o.hidden=!0;const a=((i=P())==null?void 0:i.platform)==="android";r.querySelector(".premium-offer-terms").textContent=a?m("Mensual o anual con renovación en Google Play, o un único pago de por vida. Google Play muestra el precio final.","Monthly or annual renewal through Google Play, or a one-time lifetime payment. Google Play shows the final price."):m("Mensual o anual con renovación, o un único pago de por vida. Puedes comparar sin comprar.","Monthly or annual renewal, or a one-time lifetime payment. Compare without buying."),a||C().then(({plans:l})=>{const{amount:s,days:u}=(l==null?void 0:l.monthly)||{};if(!Number.isSafeInteger(s)||s<=0||!Number.isSafeInteger(u)||u<=0)return;const d=new Intl.NumberFormat("es-CL",{style:"currency",currency:"CLP"}).format(s);o.textContent=`${m("Plan mensual","Monthly plan")}: ${d} CLP ${m("cada","every")} ${u} ${m("días","days")}`,o.hidden=!1}).catch(()=>{})}export{F as a,b as i,$ as o};
