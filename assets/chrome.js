// Tapdrop hero background: glossy liquid-metal ribbons in a WebGL fragment shader.
// Three swept tubes (left, right, bottom) are shaded as chrome that reflects a dark studio with a few
// soft boxes, in Tapdrop's navy and ripple blue. No libraries. Without WebGL the CSS fallback stays.
// The pointer shifts the ribbons slightly in opposite directions for depth. Draws only while visible.
(function chrome() {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VERT = 'attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }';
  const FRAG = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vUv;
uniform float uTime;
uniform float uAsp;
uniform vec2 uPar;
const vec3 RIPPLE = vec3(0.56, 0.70, 1.0);
const vec3 ICE = vec3(0.86, 0.92, 1.0);

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }

// A rounded tube: x = height of the surface, y = glow along its edge.
vec2 tube(float d, float w){
  float u = clamp(1.0 - (d * d) / (w * w), 0.0, 1.0);
  float e = exp(-pow((abs(d) / w - 0.9) * 13.0, 2.0));
  return vec2(pow(u, 0.55), e);
}

float widthScale(){ return mix(0.5, 1.0, clamp((uAsp - 0.5) / 1.0, 0.0, 1.0)); }

float smax(float a, float b, float k){ float h = clamp(0.5 + 0.5 * (a - b) / k, 0.0, 1.0); return mix(b, a, h) + k * h * (1.0 - h); }

vec2 field(vec2 p, float t){
  float ws = widthScale();
  float hx = 0.5 * uAsp;
  // Left sweep: a slim S-curve that leans in toward the top.
  vec2 q = p - uPar * 0.035;
  float xa = -hx + 0.05 + 0.14 * sin(q.y * 2.2 + 0.8 + t * 0.2) + 0.12 * (q.y + 0.5) * ws;
  vec2 a = tube(q.x - xa, (0.17 + 0.05 * sin(q.y * 3.1 + t * 0.27)) * ws);
  // Right sweep: the opposite lean, a little slimmer.
  q = p + uPar * 0.05;
  float xb = hx - 0.07 + 0.12 * sin(q.y * 2.6 + 2.1 - t * 0.18) - 0.1 * (q.y + 0.5) * ws;
  vec2 b = tube(q.x - xb, (0.15 + 0.04 * sin(q.y * 2.7 + 1.3 + t * 0.23)) * ws);
  // Bottom swoosh across the whole width, only its upper edge shows.
  q = p - uPar * 0.02;
  float yc = -0.6 + 0.05 * sin(q.x * 2.1 + t * 0.26 + 1.0) + 0.22 * pow(q.x / max(uAsp, 0.5), 2.0);
  vec2 c = tube(q.y - yc, 0.11);
  c.x *= 1.0 - smoothstep(0.55, 0.95, abs(q.x) / max(uAsp * 0.5, 0.3)) * 0.8;
  float h = smax(smax(a.x, b.x, 0.12), c.x, 0.12);
  float e = max(a.y * step(0.02, a.x), b.y * step(0.02, b.x)) * 0.55;
  return vec2(h, e);
}

// What the chrome reflects: a dark studio, two soft boxes and a few long streaks.
vec3 env(vec3 r){
  float y = r.y * 0.5 + 0.5;
  vec3 col = mix(vec3(0.003, 0.005, 0.012), vec3(0.035, 0.055, 0.115), smoothstep(0.1, 1.0, y));
  float s1 = smoothstep(0.955, 0.995, dot(r, normalize(vec3(-0.55, 0.65, 0.5))));
  float s2 = smoothstep(0.95, 0.995, dot(r, normalize(vec3(0.62, 0.22, 0.75))));
  float s3 = smoothstep(0.94, 0.995, dot(r, normalize(vec3(0.05, -0.7, 0.7))));
  col += ICE * s1 * 1.1 + RIPPLE * s2 * 0.8 + ICE * s3 * 0.2;
  float st = pow(max(0.0, sin(r.x * 6.0 + r.y * 11.0 + 2.2 * sin(r.y * 5.0 + 1.0) + 1.3)), 40.0);
  col += ICE * st * 0.55;
  return col;
}

void main(){
  vec2 p = vec2((vUv.x - 0.5) * uAsp, vUv.y - 0.5);
  float t = uTime;
  vec2 f = field(p, t);
  float e1 = 0.003;
  float hx = field(p + vec2(e1, 0.0), t).x;
  float hy = field(p + vec2(0.0, e1), t).x;
  vec2 g = vec2(hx - f.x, hy - f.x) / e1;
  vec3 n = normalize(vec3(-g * 0.34, 1.0));
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  vec3 s = env(r);
  s += RIPPLE * pow(1.0 - n.z, 2.5) * 0.3;
  s *= 0.3 + 0.7 * smoothstep(0.0, 0.6, f.x);
  s += RIPPLE * f.y * 1.0;

  vec3 bg = mix(vec3(0.034, 0.054, 0.098), vec3(0.008, 0.012, 0.026), clamp(length(p * vec2(0.8, 1.0)) * 1.1, 0.0, 1.0));
  vec3 col = mix(bg, s, smoothstep(0.0, 0.05, f.x));
  // Keep the middle calm for the headline.
  col *= mix(mix(0.3, 0.45, clamp((uAsp - 0.5) / 0.6, 0.0, 1.0)), 1.0, smoothstep(0.5, 0.95, abs(p.x) / max(uAsp * 0.5, 0.3)));
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

  const canvas = document.createElement('canvas');
  canvas.className = 'chrome';
  canvas.setAttribute('aria-hidden', 'true');
  let gl = null;
  try {
    gl = canvas.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
  } catch (e) {
    gl = null;
  }
  if (!gl) return;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      if (window.console) console.warn('chrome shader:', gl.getShaderInfoLog(s));
      return null;
    }
    return s;
  }
  const vs = compile(gl.VERTEX_SHADER, VERT);
  const fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  const prog = gl.createProgram();
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const uTime = gl.getUniformLocation(prog, 'uTime');
  const uAsp = gl.getUniformLocation(prog, 'uAsp');
  const uPar = gl.getUniformLocation(prog, 'uPar');

  hero.insertBefore(canvas, hero.firstChild);
  hero.classList.add('has-gl');

  let width = 1, height = 1, running = false, raf = 0, visible = true;
  let clock = reduce ? 4 : 0, last = 0;
  let px = 0, py = 0, gx = 0, gy = 0;

  function resize() {
    const r = hero.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5) * 0.85;
    width = Math.max(2, Math.round(r.width * dpr));
    height = Math.max(2, Math.round(r.height * dpr));
    canvas.width = width;
    canvas.height = height;
    gl.viewport(0, 0, width, height);
    draw();
  }
  function draw() {
    gl.uniform1f(uTime, clock);
    gl.uniform1f(uAsp, width / height);
    gl.uniform2f(uPar, px, py);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function frame(ts) {
    raf = 0;
    if (!running) return;
    const dt = Math.min((ts - last) / 1000, 0.05);
    last = ts;
    clock += dt;
    const k = 1 - Math.exp(-dt * 2.2);
    px += (gx - px) * k;
    py += (gy - py) * k;
    draw();
    raf = requestAnimationFrame(frame);
  }
  function setRunning() {
    const want = visible && !document.hidden && !reduce;
    if (want && !running) {
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!want && running) {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    }
  }

  if (!reduce) {
    hero.addEventListener('pointermove', (e) => {
      const r = hero.getBoundingClientRect();
      gx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      gy = Math.max(-1, Math.min(1, 1 - ((e.clientY - r.top) / r.height) * 2));
    });
  }
  new ResizeObserver(resize).observe(hero);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    setRunning();
  }).observe(hero);
  document.addEventListener('visibilitychange', setRunning);
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    running = false;
    cancelAnimationFrame(raf);
    hero.classList.remove('has-gl');
  });

  resize();
  setRunning();
})();
