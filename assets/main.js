// Tapdrop site: hero tap demo, copy buttons, docs table-of-contents highlight. No dependencies.
document.documentElement.classList.add('js');

(function tapDemo() {
  const stage = document.getElementById('stage');
  const button = document.getElementById('tap-btn');
  if (!stage || !button) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timer;

  function run() {
    clearTimeout(timer);
    stage.classList.remove('is-paid', 'is-tapping');
    void stage.offsetWidth; // restart the CSS animations
    if (reduce) {
      stage.classList.add('is-paid');
      button.textContent = 'Tap again';
      return;
    }
    button.disabled = true;
    stage.classList.add('is-tapping');
    timer = setTimeout(() => {
      stage.classList.add('is-paid');
      button.disabled = false;
      button.textContent = 'Tap again';
    }, 1500);
  }
  button.addEventListener('click', run);

  // The first time the section scrolls into view: the drop falls in, settles, and the first tap plays by itself.
  let started = false;
  function start() {
    if (started) return;
    started = true;
    if (reduce) return run();
    stage.classList.add('is-dropping');
    setTimeout(() => {
      stage.classList.remove('is-dropping');
      run();
    }, 1000);
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        io.disconnect();
        start();
      }
    }, { threshold: 0.5 });
    io.observe(stage);
  } else {
    start();
  }
})();

// The logo drifts on its own and tilts toward the pointer. It stops drawing when it is off screen or the tab is hidden.
(function dropMotion() {
  const wrap = document.getElementById('dropWrap');
  const stage = document.getElementById('stage');
  const area = document.getElementById('tap');
  const button = document.getElementById('tap-btn');
  const pulse = wrap && wrap.querySelector('.pulse');
  if (!wrap || !stage || !area || !pulse || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const clamp = (v) => Math.max(-1, Math.min(1, v));
  const approach = (cur, goal, dt, rate) => cur + (goal - cur) * (1 - Math.exp(-Math.max(dt, 0) * rate));
  let px = 0, py = 0; // eased pointer, -1..1, y up
  let gx = 0, gy = 0; // goal
  let lastPointer = -1e9;
  let clock = 0, last = performance.now(), nextPulse = 7, raf = 0, visible = false;

  area.addEventListener('pointermove', (e) => {
    const r = area.getBoundingClientRect();
    gx = clamp(((e.clientX - r.left) / r.width) * 2 - 1);
    gy = clamp(1 - ((e.clientY - r.top) / r.height) * 2);
    lastPointer = clock;
  });
  pulse.addEventListener('animationend', () => pulse.classList.remove('go'));

  function frame(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    clock += dt;

    // With no pointer for a few seconds (or on touch), a slow drift stands in for it.
    const idle = clock - lastPointer > 4;
    const tx = idle ? 0.5 * Math.sin(clock * 0.45) + 0.15 * Math.sin(clock * 1.1 + 1.7) : gx;
    const ty = idle ? 0.35 * Math.sin(clock * 0.6 + 0.6) : gy;
    px = approach(px, tx, dt, 2.2);
    py = approach(py, ty, dt, 2.2);
    const bob = Math.sin(clock * 1.25) * 6;
    wrap.style.transform =
      'perspective(1100px) translate3d(' + (px * 16).toFixed(2) + 'px,' + (-py * 10 + bob).toFixed(2) + 'px,0) ' +
      'rotateY(' + (px * 9).toFixed(2) + 'deg) rotateX(' + (py * 6).toFixed(2) + 'deg)';

    // A soft ring every few seconds, but never while the tap demo is running.
    if (clock > nextPulse && !button.disabled && !stage.classList.contains('is-dropping')) {
      nextPulse = clock + 6.5;
      pulse.classList.remove('go');
      void pulse.offsetWidth;
      pulse.classList.add('go');
    }
    raf = requestAnimationFrame(frame);
  }
  function wake() {
    if (!raf && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    wake();
  }).observe(area);
  document.addEventListener('visibilitychange', wake);
})();

// The home page header sits on top of the hero; it gets a background once you scroll.
(function headerSolid() {
  const header = document.querySelector('.site-header');
  if (!header || !document.body.classList.contains('home')) return;
  const set = () => header.classList.toggle('solid', window.scrollY > 40);
  set();
  addEventListener('scroll', set, { passive: true });
})();

document.querySelectorAll('.prose pre').forEach((pre) => {
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'copy';
  copy.textContent = 'Copy';
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(pre.innerText.replace(/\nCopy$/, '').trim());
      copy.textContent = 'Copied';
    } catch {
      copy.textContent = 'Press Ctrl+C';
    }
    setTimeout(() => (copy.textContent = 'Copy'), 1600);
  });
  pre.appendChild(copy);
});

(function tocHighlight() {
  const links = [...document.querySelectorAll('.toc a[href^="#"]')];
  if (!links.length || !('IntersectionObserver' in window)) return;
  const byId = new Map(links.map((a) => [a.getAttribute('href').slice(1), a]));
  const seen = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) (e.isIntersecting ? seen.add(e.target.id) : seen.delete(e.target.id));
      const first = [...byId.keys()].find((id) => seen.has(id));
      if (first) links.forEach((a) => a.classList.toggle('on', a === byId.get(first)));
    },
    { rootMargin: '-80px 0px -65% 0px' },
  );
  byId.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) io.observe(el);
  });
})();
