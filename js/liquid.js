/* Drinks By Neat — hero "light pour": caustic light cast on the paper, as if sun came
   through a glass of something red on a linen tablecloth. Raw WebGL, decorative only
   (aria-hidden canvas, no text). The pool follows the pointer, leans with device tilt,
   and shimmers; pauses off-screen and in background tabs; lower resolution and 30 fps
   on small screens. */
var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
var FS = [
'precision mediump float;',
'uniform vec2 R;uniform float T;uniform vec2 M;uniform float L;uniform float K;uniform float P;uniform float Y;',
'float caus(vec2 p,float t){vec2 i=p;float c=1.;for(int n=0;n<4;n++){float tt=t*(1.-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1./length(vec2(p.x/(sin(i.x+tt)/.005),p.y/(cos(i.y+tt)/.005)));}c/=4.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.);}',
'void main(){',
' vec2 uv=gl_FragCoord.xy/R;float a=R.x/R.y;vec2 q=vec2(uv.x*a,uv.y);',
/* the light pool: where sun through a glass of something red lands on the linen */
' vec2 c0=vec2((L>.5?.5:.76)*a+(M.x-.5)*.08*a+K*.06*a,Y+(M.y-.5)*.04);',
' vec2 d=q-c0;d.x-=K*.25*d.y;',
' vec2 e=vec2(d.x/((L>.5?.42:.3)*min(a,1.6)*(1.+P*.6)),d.y/((L>.5?.07:.12)*(1.+P*.4)));',
' float r=length(e);',
' float pool=smoothstep(1.,.6,r);',
' float rim=exp(-pow((r-.93)*16.,2.))*smoothstep(.1,-.9,e.y);',
' vec2 cp=mod((e*vec2(1.3,.9)+vec2(T*.012,0.))*6.2832,6.2832)-250.;float c=caus(cp,T*.35+23.);c=clamp(pow(c,1.3)*1.8,0.,1.);',
' float flick=.85+.15*sin(T*.9+e.x*2.);',
' float sh=pool*.13;',
' float li=(min(c,1.)*pool*.9+rim*.55)*flick;',
' vec3 tint=vec3(.61,.23,.15);vec3 hot=vec3(.93,.42,.16);',
' vec3 rgb=tint*sh+hot*li;',
' float al=clamp(sh+li*.75,0.,.85);',
' gl_FragColor=vec4(min(rgb,vec3(al)),al);',
'}'].join('\n');

export function start(canvas) {
  var gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
  if (!gl) return;
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
  var pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var u = {}; ['R', 'T', 'M', 'L', 'K', 'P', 'Y'].forEach(function (k) { u[k] = gl.getUniformLocation(pr, k); });

  var small = window.matchMedia('(max-width: 48rem)').matches;
  var scale = small ? .5 : Math.min(window.devicePixelRatio || 1, 1.5) * .7;
  var minFrame = small ? 33 : 0;
  function size() { var r = canvas.getBoundingClientRect(); canvas.width = Math.max(1, r.width * scale | 0); canvas.height = Math.max(1, r.height * scale | 0); gl.viewport(0, 0, canvas.width, canvas.height); }
  size(); window.addEventListener('resize', size, { passive: true });

  var mx = .7, my = .3, tmx = .7, tmy = .3, push = 0, tilt = 0, ttilt = 0, level = 0, last = 0, t0 = performance.now(), visible = true, raf = 0;
  window.addEventListener('pointermove', function (e) {
    var r = canvas.getBoundingClientRect(); if (e.clientY > r.bottom) return;
    tmx = (e.clientX - r.left) / r.width; tmy = 1 - (e.clientY - r.top) / r.height; push = 1;
  }, { passive: true });
  window.addEventListener('deviceorientation', function (e) { if (e.gamma != null) ttilt = Math.max(-1, Math.min(1, e.gamma / 35)); }, { passive: true });

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    raf = requestAnimationFrame(frame);
    if (minFrame && now - last < minFrame) return; last = now;
    var t = (now - t0) / 1000, r = canvas.getBoundingClientRect();
    var vh = window.innerHeight, scrolled = Math.min(1, Math.max(0, -r.top / vh));
    level = small ? 1 : 0;
    mx += (tmx - mx) * .06; my += (tmy - my) * .06; push *= .985; tilt += (ttilt - tilt) * .05;
    gl.uniform2f(u.R, canvas.width, canvas.height); gl.uniform1f(u.T, t); gl.uniform2f(u.M, mx, my);
    gl.uniform1f(u.L, level); gl.uniform1f(u.K, tilt + (mx - .5) * .35); gl.uniform1f(u.P, scrolled); gl.uniform1f(u.Y, (r.bottom - vh * (small ? .9 : .78)) / r.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(canvas);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(frame); });
  canvas.classList.add('is-live');
  raf = requestAnimationFrame(frame);
}
