/* Drinks By Neat — hero "pour": a raw-WebGL amber liquid with caustics.
   Decorative only (aria-hidden canvas, no text). Reacts to pointer, scroll and device tilt.
   Pauses off-screen and in background tabs; lower resolution and 30 fps on small screens. */
var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
var FS = [
'precision mediump float;',
'uniform vec2 R;uniform float T;uniform vec2 M;uniform float L;uniform float K;uniform float P;',
'float caus(vec2 p,float t){vec2 i=p;float c=1.;for(int n=0;n<4;n++){float tt=t*(1.-(3.5/float(n+1)));i=p+vec2(cos(tt-i.x)+sin(tt+i.y),sin(tt-i.y)+cos(tt+i.x));c+=1./length(vec2(p.x/(sin(i.x+tt)/.005),p.y/(cos(i.y+tt)/.005)));}c/=4.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.);}',
'void main(){',
' vec2 uv=gl_FragCoord.xy/R;float a=R.x/R.y;vec2 q=vec2(uv.x*a,uv.y);',
' vec2 mq=vec2(M.x*a,M.y);float d=distance(q,mq);',
' float rip=P*sin(d*38.-T*5.)*exp(-d*5.)*.014;',
' float s=L+.016*sin(uv.x*5.+T*.8)+.008*sin(uv.x*13.-T*1.6)+K*(uv.x-.5)*.14+rip;',
' float below=smoothstep(s+.003,s-.003,uv.y);',
' float dep=clamp((s-uv.y)*7.,0.,1.);',
' vec2 rq=q*3.+vec2(rip*40.,0.)+.25*vec2(sin(q.y*6.+T*.7),cos(q.x*5.-T*.6));',
' float c=caus(rq+vec2(0.,T*.05),T*.32+23.);',
' vec3 top=vec3(.74,.45,.17),mid=vec3(.36,.16,.05),deep=vec3(.08,.03,.012);',
' vec3 col=mix(top,mid,smoothstep(0.,.35,dep));col=mix(col,deep,smoothstep(.3,1.,dep));',
' col+=vec3(1.,.8,.5)*c*(.45-.35*dep);',
' float men=exp(-abs(uv.y-s)*320.)*.8;',
' float glow=exp(-max(uv.y-s,0.)*14.)*(1.-below)*.22;',
' float bub=0.;for(int b=0;b<6;b++){float fb=float(b);vec2 bp=vec2(fract(fb*.37+.11)*a,fract(T*.035*(1.+fb*.2)+fb*.29)*s);bub+=smoothstep(.0035,.0,distance(q,bp))*below*.35;}',
' vec3 rgb=col*below*.95+vec3(1.,.88,.66)*(men*.75+glow)+vec3(1.,.9,.75)*bub;',
' float al=clamp(below*.95+men*.75+glow+bub,0.,1.);',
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
  var u = {}; ['R', 'T', 'M', 'L', 'K', 'P'].forEach(function (k) { u[k] = gl.getUniformLocation(pr, k); });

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
    /* surface sits ~22% up the viewport and rises toward ~40% as you scroll */
    var surfY = vh * (.78 - .18 * scrolled);
    var target = Math.min(.95, Math.max(.02, (r.bottom - surfY) / r.height));
    level += ((t < 2.4 ? target * Math.min(1, t / 2.4) : target) - level) * .08;  /* the opening pour */
    mx += (tmx - mx) * .06; my += (tmy - my) * .06; push *= .985; tilt += (ttilt - tilt) * .05;
    gl.uniform2f(u.R, canvas.width, canvas.height); gl.uniform1f(u.T, t); gl.uniform2f(u.M, mx, my);
    gl.uniform1f(u.L, level); gl.uniform1f(u.K, tilt + (mx - .5) * .35); gl.uniform1f(u.P, .35 + push * .65);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(canvas);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(frame); });
  canvas.classList.add('is-live');
  raf = requestAnimationFrame(frame);
}
