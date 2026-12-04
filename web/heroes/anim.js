/* Animations of the vibration slides: a bar fixed at one end that swings in its modes, and the sine curve of the
   motion at one point of the bar, drawn against time.  Every frame, the paths of the current page are redrawn.

   <path data-kind="bar" ...>   the bar, shape sum_n w_n * sin(n pi x / L) * cos(2 pi f_n t)
   <path data-kind="sig" ...>   the motion of the point p of the bar against time (newest at the left end)
   <circle data-kind="dot" data-on="bar|sig" ...>   the point p on the bar, or the newest point of the curve
   Common attributes: data-x, data-y (left end, centre line), data-len (length in px), data-amp (px per unit weight),
   data-w="1,0,0" (fixed weights of the three modes) or data-ws='[[1,0,0],[1,1,0]]' (weights per slide step).
   The step is read from the closest [data-step] (the slide host of the main window); thumbnails use step 0. */
(function () {
  const BASE_HZ = 0.55;          // swing of the first mode on screen (the n-th mode swings n times as fast)
  const POINT = 0.3;             // observed point of the bar, as a fraction of its length (no mode has a node there)
  const SPAN_S = 3.6;            // seconds of history shown by a curve
  const EASE = 0.06;             // how fast the weights follow a step change (per frame)

  function weightsOf(el) {
    if (!el._target) {
      el._fixed = el.dataset.w ? el.dataset.w.split(',').map(Number) : null;
      el._steps = el.dataset.ws ? JSON.parse(el.dataset.ws) : null;
    }
    let target = el._fixed;
    if (!target && el._steps) {
      const host = el.closest('[data-step]');
      const step = host ? Number(host.dataset.step) || 0 : 0;
      target = el._steps[Math.max(0, Math.min(el._steps.length - 1, step))];
    }
    target = target || [1, 0, 0];
    if (!el._w) el._w = target.slice();
    el._w = el._w.map((value, i) => value + (target[i] - value) * EASE);
    el._target = target;
    return el._w;
  }

  // displacement of the bar at position u (0 = fixed end, 1 = other end) and time t, in units of amp
  function shape(w, u, t) {
    let y = 0;
    for (let n = 1; n <= w.length; n++) {
      if (Math.abs(w[n - 1]) < 1e-4) continue;
      y += w[n - 1] * Math.sin(n * Math.PI * u) * Math.cos(2 * Math.PI * BASE_HZ * n * t);
    }
    return y;
  }

  function num(el, name, fallback = 0) { const v = Number(el.dataset[name]); return Number.isFinite(v) ? v : fallback; }

  function draw(el, t) {
    const kind = el.dataset.kind;
    const w = weightsOf(el);
    const x0 = num(el, 'x'), y0 = num(el, 'y'), len = num(el, 'len', 400), amp = num(el, 'amp', 60);
    if (kind === 'bar') {
      const parts = [];
      for (let i = 0; i <= 80; i++) {
        const u = i / 80;
        parts.push(`${i ? 'L' : 'M'}${(x0 + u * len).toFixed(1)} ${(y0 - amp * shape(w, u, t)).toFixed(1)}`);
      }
      el.setAttribute('d', parts.join(''));
    } else if (kind === 'sig') {
      const parts = [];
      for (let i = 0; i <= 240; i++) {
        const u = i / 240;
        parts.push(`${i ? 'L' : 'M'}${(x0 + u * len).toFixed(1)} ${(y0 - amp * shape(w, POINT, t - u * SPAN_S)).toFixed(1)}`);
      }
      el.setAttribute('d', parts.join(''));
    } else if (kind === 'dot') {
      const onBar = el.dataset.on === 'bar';
      el.setAttribute('cx', (x0 + (onBar ? POINT * len : 0)).toFixed(1));
      el.setAttribute('cy', (y0 - amp * shape(w, POINT, t)).toFixed(1));
    } else if (kind === 'link') {          // dashed line from the point of the bar to the newest point of its curve
      const y = (y0 - amp * shape(w, POINT, t)).toFixed(1);
      el.setAttribute('x1', (x0 + POINT * len).toFixed(1));
      el.setAttribute('x2', String(num(el, 'x2')));
      el.setAttribute('y1', y);
      el.setAttribute('y2', y);
    }
  }

  function frame(now) {
    const t = now / 1000;
    document.querySelectorAll('[data-kind]').forEach(el => draw(el, t));
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window.HeroesAnim = {POINT};
})();
