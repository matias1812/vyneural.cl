// A small optional second pass on the SAME cymatics WebGL atlas. The atlas
// has already been composited into the visible canvas when this is called.
// No extra canvas/context, framebuffer, textures, RAF, timer or history.
const programs = new WeakMap();
const VERTEX = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv=(aPos+1.0)*0.5; gl_Position=vec4(aPos,0.0,1.0); }
`;
const FRAGMENT = `
precision highp float;
varying vec2 vUv;
uniform vec2 uSize;
uniform vec4 uLines[4];
uniform vec3 uColors[4];
uniform int uCount;
uniform float uProgress;
uniform float uRunning;
uniform vec2 uHead;
uniform vec3 uHeadColor;
void main(){
  vec2 point=vec2(vUv.x,1.0-vUv.y)*uSize;
  vec3 rgb=vec3(0.0); float a=0.0;
  for(int i=0;i<4;i++){
    if(i>=uCount) continue;
    vec2 start=uLines[i].xy*uSize;
    vec2 end=uLines[i].zw*uSize;
    vec2 delta=end-start;
    float t=clamp(dot(point-start,delta)/max(dot(delta,delta),0.01),0.0,1.0);
    float d=length(point-start-delta*t);
    float along=mix(uLines[i].x,uLines[i].z,t);
    float head=0.03125+0.9375*uProgress;
    float behind=head-along;
    // Only emit light actually traversed by the head: no fixed channel,
    // and the tail vanishes smoothly after a short fraction of the cycle.
    float trail=step(0.0,behind)*exp(-max(0.0,behind)*16.0)
      *(1.0-smoothstep(0.085,0.14,behind))*uRunning;
    float weight=trail*(0.82*exp(-d*d/1.6)+0.27*exp(-d*d/18.0));
    vec3 ink=mix(uColors[i],vec3(0.96,0.94,1.0),trail*0.4);
    rgb+=ink*weight; a+=weight;
  }
  float d=length(point-uHead*uSize);
  float hot=uRunning*(0.94*exp(-d*d/5.0)+0.25*exp(-d*d/37.0));
  rgb+=mix(uHeadColor,vec3(1.0),0.75)*hot; a+=hot;
  gl_FragColor=vec4(rgb/max(a,0.0001),clamp(a,0.0,1.0));
}
`;

function shader(gl, kind, text) {
  const obj = gl.createShader(kind);
  if (!obj) return null;
  gl.shaderSource(obj, text);
  gl.compileShader(obj);
  if (!gl.getShaderParameter(obj, gl.COMPILE_STATUS)) { gl.deleteShader(obj); return null; }
  return obj;
}

function getProgram(atlas) {
  const {gl, isGL2, prog} = atlas;
  if (programs.has(gl)) return programs.get(gl);
  programs.set(gl, null); // failure is sticky; leave accessible SVG visible
  const vsSource = isGL2 ? '#version 300 es\n' + VERTEX.replace('attribute','in').replace('varying','out') : VERTEX;
  const fsSource = isGL2 ? '#version 300 es\n' + FRAGMENT
    .replace('varying vec2 vUv;', 'in vec2 vUv; out vec4 fragColor;')
    .replace('gl_FragColor', 'fragColor') : FRAGMENT;
  const vs = shader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = shader(gl, gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) { if(vs) gl.deleteShader(vs); if(fs) gl.deleteShader(fs); return null; }
  const p = gl.createProgram();
  if (!p) { gl.deleteShader(vs); gl.deleteShader(fs); return null; }
  gl.attachShader(p,vs); gl.attachShader(p,fs);
  // Match the existing quad's attribute index, preserving its buffer/VAO.
  gl.bindAttribLocation(p, gl.getAttribLocation(prog,'aPos'), 'aPos');
  gl.linkProgram(p);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl.deleteProgram(p); return null; }
  const loc = name => gl.getUniformLocation(p,name);
  const result = { p, size:loc('uSize'), count:loc('uCount'), progress:loc('uProgress'),
    running:loc('uRunning'), head:loc('uHead'), color:loc('uHeadColor'),
    lines:Array.from({length:4},(_,i)=>loc(`uLines[${i}]`)),
    colors:Array.from({length:4},(_,i)=>loc(`uColors[${i}]`)) };
  programs.set(gl,result);
  return result;
}

export function renderBreathingPass(atlas, ctx, w, h, view, colors) {
  if (!atlas || !view || view.reduced || !view.segments.length || view.segments.length > 4 || !colors) return false;
  const {gl, canvas} = atlas;
  if (gl.isContextLost()) return false;
  const p = getProgram(atlas);
  if (!p) return false;
  const b = view.bounds;
  const dw = b.width*w, dh = b.height*h;
  const sw = Math.min(canvas.width,Math.round(dw)), sh = Math.min(canvas.height,Math.round(dh));
  if (sw < 2 || sh < 2) return false;
  const color = phase => colors[phase === 'inhale' ? 0 : phase === 'exhale' ? 2 : 1].map(c=>c/255);
  // The current atlas content has already been copied into the visible
  // Canvas2D compositor. Draw just a shallow strip then crop it out.
  try {
    gl.clearColor(0,0,0,0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(p.p);
    gl.viewport(0,0,sw,sh);
    gl.uniform2f(p.size,b.pixelWidth,b.pixelHeight);
    gl.uniform1i(p.count,view.segments.length);
    gl.uniform1f(p.progress,view.progress);
    gl.uniform1f(p.running,view.running ? 1 : 0);
    for(let i=0;i<view.segments.length;i++){
      const s=view.segments[i];
      gl.uniform4f(p.lines[i],s.x/320,s.y/84,s.x2/320,s.y2/84);
      gl.uniform3fv(p.colors[i],color(s.phaseId));
    }
    const s=view.segments[view.index];
    gl.uniform2f(p.head,(s.x+(s.x2-s.x)*view.phaseProgress)/320,(s.y+(s.y2-s.y)*view.phaseProgress)/84);
    gl.uniform3fv(p.color,color(s.phaseId));
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
    ctx.drawImage(canvas,0,canvas.height-sh,sw,sh,b.x*w,b.y*h,dw,dh);
    return !gl.isContextLost();
  } catch (_) {
    return false;
  } finally {
    // Next droplet frame gets its regular program and viewport again.
    if (!gl.isContextLost()) gl.useProgram(atlas.prog);
  }
}
