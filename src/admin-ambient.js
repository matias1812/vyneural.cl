// Decorative, bounded background for the authenticated admin overview.
// No data, network, audio, personal identifiers or dashboard interaction.
export function startAdminAmbient(canvas) {
  if (!canvas) return () => {};
  let gl, program, vertices, frame = 0, last = 0, visible = true, stopped = false, lost = false;
  let observer, resizeObserver, sizeUniform, timeUniform, unavailable=false;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const parent = canvas.parentElement;
  function cancel() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }
  function cleanupGL() {
    if (!gl || gl.isContextLost()) return;
    if (vertices) gl.deleteBuffer(vertices);
    if (program) gl.deleteProgram(program);
    vertices = program = null;
  }
  function setup() {
    gl = canvas.getContext('webgl', {alpha:true, premultipliedAlpha:false, antialias:false, depth:false, stencil:false, powerPreference:'low-power'});
    if (!gl) return false;
    program = gl.createProgram();
    const sources = [
      [gl.VERTEX_SHADER, 'attribute vec2 a_pos; void main(){gl_Position=vec4(a_pos,0.,1.);}'],
      [gl.FRAGMENT_SHADER, `
        precision mediump float;
        uniform vec2 u_size;
        uniform float u_time;
        void main() {
          vec2 p=gl_FragCoord.xy/u_size;
          float mask=smoothstep(.02,.42,p.x)*(1.-smoothstep(.82,1.,p.x));
          float total=0.;
          for(int i=0;i<5;i++){
            float f=float(i);
            float y=.5+(.10+f*.025)*sin(p.x*8.+u_time*.24+f*.72)
                   +.055*cos(p.x*13.-u_time*.16+f*.4);
            total+=.009/(.009+abs(p.y-y));
          }
          float haze=exp(-pow(abs(p.y-.5)*6.,2.));
          vec3 c=mix(vec3(.34,.18,.65),vec3(.19,.61,.69),p.x);
          gl_FragColor=vec4(c,min(total*.24+haze*.06,.55)*mask);
        }`]
    ];
    const shaders=[];
    for (const [type, source] of sources) {
      const sh=gl.createShader(type);
      gl.shaderSource(sh,source); gl.compileShader(sh);
      if (!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        for(const old of shaders) gl.deleteShader(old);
        cleanupGL();
        return false;
      }
      gl.attachShader(program,sh); shaders.push(sh);
    }
    gl.linkProgram(program);
    for(const sh of shaders) gl.deleteShader(sh);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)) { cleanupGL(); return false; }
    gl.useProgram(program);
    vertices=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vertices);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'a_pos');
    if(pos<0) {cleanupGL();return false;}
    gl.enableVertexAttribArray(pos); gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    sizeUniform=gl.getUniformLocation(program,'u_size');
    timeUniform=gl.getUniformLocation(program,'u_time');
    return true;
  }
  function schedule() {
    if (stopped || lost || motion.matches || document.hidden || !visible || !program || frame) return;
    frame=requestAnimationFrame(draw);
  }
  function draw(now) {
    frame=0;
    if(stopped || lost || motion.matches || document.hidden || !visible || !program || gl.isContextLost()) return;
    if(now-last>=1000/24) {
      last=now;
      const width=Math.max(1,Math.min(680,Math.round(canvas.clientWidth)));
      const height=Math.max(1,Math.min(260,Math.round(canvas.clientHeight)));
      if(canvas.width!==width || canvas.height!==height) {canvas.width=width;canvas.height=height;}
      gl.viewport(0,0,width,height);
      gl.uniform2f(sizeUniform,width,height);
      gl.uniform1f(timeUniform,(now%120000)/1000);
      gl.drawArrays(gl.TRIANGLES,0,6);
      parent.classList.add('admin-ambient-active');
    }
    schedule();
  }
  function sync() {
    cancel();
    if (motion.matches) {
      parent.classList.remove('admin-ambient-active');
      return;
    }
    if (!program && !lost && !unavailable) {
      try { unavailable=!setup(); } catch { unavailable=true; cleanupGL(); }
    }
    schedule();
  }
  function onLost(event) { event.preventDefault(); lost=true; cancel(); parent.classList.remove('admin-ambient-active'); }
  function onRestored() { lost=false; program=vertices=null; unavailable=false; sync(); }
  function stop() {
    stopped=true;cancel();observer?.disconnect();resizeObserver?.disconnect();
    document.removeEventListener('visibilitychange',sync);motion.removeEventListener?.('change',sync);
    canvas.removeEventListener('webglcontextlost',onLost);
    canvas.removeEventListener('webglcontextrestored',onRestored);
    window.removeEventListener('pagehide',stop);
    cleanupGL();parent.classList.remove('admin-ambient-active');
  }
  canvas.addEventListener('webglcontextlost',onLost);
  canvas.addEventListener('webglcontextrestored',onRestored);
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener?.('change',sync);
  window.addEventListener('pagehide',stop,{once:true});
  if ('IntersectionObserver' in window) {
    observer=new IntersectionObserver(entries=>{visible=entries.some(entry=>entry.isIntersecting);sync();});
    observer.observe(canvas);
  }
  if ('ResizeObserver' in window) {
    resizeObserver=new ResizeObserver(sync);resizeObserver.observe(canvas);
  }
  sync();
  return stop;
}
