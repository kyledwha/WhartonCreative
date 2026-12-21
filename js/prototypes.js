/* Wharton Creative · prototypes.js
   Six concept illustrations: a phone that wraps a wrist, a cross-section of a printed
   capacitor with a parallel-plate calculator, a gear train that steps a thumb wheel up to
   generator speed, a computer in a mouse that comes apart in layers, a sanitizer tester
   that runs on the warmth of its bucket, and a sand battery that charges and discharges. */
(function () {
  'use strict';
  var WC = window.WC;
  var $ = WC.$, $$ = WC.$$, clamp = WC.clamp;
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }
  function fill(el) { el.style.setProperty('--fill', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }
  function f(n) { return n.toFixed(1); }

  /* ---------- 01 · the phone that wraps a wrist ---------- */

  function initWrist(page) {
    var host = $('[data-wrist]', page);
    if (!host) return;
    var body = $('[data-wrist-body]', host), seg = $('[data-wrist-seg]', host), screen = $('[data-wrist-screen]', host);
    var arm = $('[data-wrist-arm]', host), dim = $('[data-wrist-dim]', host);
    var range = $('[data-wrist-range]', host), snap = $('[data-wrist-snap]', host), label = $('[data-wrist-snap-label]', host);
    var L = 444, TH = 18, MX = 260, MY = 112, R1 = 78, STEPS = 72;
    var t = 0, vel = 0, target = null, raf = 0, last = 0;

    function at(s, k, off) {
      /* point on the band: s along its length from the middle, off across its thickness (+ is the screen side) */
      if (Math.abs(k) < 1e-5) return [MX + s, MY - off];
      var a = k * s;
      return [MX + Math.sin(a) / k + Math.sin(a) * off, MY + (1 - Math.cos(a)) / k - Math.cos(a) * off];
    }
    function line(k, off, from, to) {
      var d = '';
      for (var i = 0; i <= STEPS; i++) {
        var p = at(from + (to - from) * i / STEPS, k, off);
        d += (i ? 'L' : 'M') + f(p[0]) + ' ' + f(p[1]);
      }
      return d;
    }
    function draw() {
      var k = t / R1, h = L / 2, i;
      var outer = line(k, TH / 2, -h, h);
      var inner = line(k, -TH / 2, h, -h).replace('M', 'L');
      body.setAttribute('d', outer + inner + 'Z');
      screen.setAttribute('d', line(k, TH / 2 - 2.6, -h + 12, h - 12));
      var ticks = '';
      for (i = 1; i < 9; i++) {
        var s = -h + L * i / 9, a = at(s, k, -TH / 2), b = at(s, k, 2.5);
        ticks += 'M' + f(a[0]) + ' ' + f(a[1]) + 'L' + f(b[0]) + ' ' + f(b[1]);
      }
      seg.setAttribute('d', ticks);
      arm.style.opacity = (0.42 + 0.58 * clamp(t / 0.6, 0, 1)).toFixed(3);
      dim.style.opacity = clamp(1 - t / 0.12, 0, 1);
    }
    function setRange() { range.value = Math.round(clamp(t, 0, 1) * 100); fill(range); }
    function setLabel() { label.textContent = (target === null ? t : target) > 0.5 ? 'Lay it flat' : 'Snap it on'; }

    function step(now) {
      var dt = Math.min(0.04, (now - last) / 1000); last = now;
      vel += (-150 * (t - target) - 11 * vel) * dt;          /* an underdamped spring: it overshoots a little, like the real thing */
      t += vel * dt;
      if (Math.abs(t - target) < 0.002 && Math.abs(vel) < 0.02) { t = target; target = null; vel = 0; raf = 0; draw(); setRange(); setLabel(); return; }
      draw(); setRange();
      raf = requestAnimationFrame(step);
    }
    snap.addEventListener('click', function () {
      target = (target === null ? t : target) > 0.5 ? 0 : 1;
      setLabel();
      if (WC.reducedMotion) { t = target; target = null; draw(); setRange(); setLabel(); return; }
      if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
    });
    range.addEventListener('input', function () {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      target = null; vel = 0;
      t = range.value / 100;
      draw(); fill(range); setLabel();
    });
    draw(); setRange(); setLabel();
  }

  /* ---------- 02 · printed capacitor ---------- */

  function initPrinter(page) {
    var host = $('[data-printer]', page), calc = $('[data-capcalc]', page);
    if (!host || !calc) return;
    var layersG = $('[data-printer-layers]', host), head = $('[data-printer-head]', host);
    var range = $('[data-printer-range]', host), playBtn = $('[data-printer-play]', host), playLabel = $('[data-printer-play-label]', host);
    var aIn = $('[data-cap-a]', calc), dIn = $('[data-cap-d]', calc), nIn = $('[data-cap-n]', calc);
    var er = 3;
    var X0 = 80, X1 = 440, BED = 292, H = 14;
    var rows = [], shown = 0, progress = 1, playing = false, raf = 0, last = 0;
    var playIcon = $('use', playBtn);
    function playUi(on) { playLabel.textContent = on ? 'Stop' : 'Print it'; if (playIcon) playIcon.setAttribute('href', on ? '#i-pause' : '#i-play'); }

    /* one printed row is a list of [from, to, material] spans: s structure, c conductor, d dielectric */
    function recipe(n) {
      var out = [[[X0, X1, 's']], [[X0, X1, 's']]];
      for (var i = 0; i < n; i++) {
        out.push(i % 2 === 0
          ? [[X0, 124, 's'], [124, 348, 'c'], [348, 364, 'd'], [364, 380, 'c'], [380, X1, 's']]
          : [[X0, 124, 's'], [124, 140, 'c'], [140, 156, 'd'], [156, 380, 'c'], [380, X1, 's']]);
        if (i < n - 1) out.push([[X0, 124, 's'], [124, 140, 'c'], [140, 364, 'd'], [364, 380, 'c'], [380, X1, 's']]);
      }
      out.push([[X0, 124, 's'], [124, 140, 'c'], [140, 364, 's'], [364, 380, 'c'], [380, X1, 's']]);
      out.push([[108, 156, 'c'], [348, 396, 'c']]);
      return out;
    }

    function draw() {
      while (layersG.firstChild) layersG.removeChild(layersG.firstChild);
      var headX = 474, headMat = 's';
      for (var r = 0; r < shown && r < rows.length; r++) {
        var partial = playing && r === shown - 1;
        var limit = partial ? X0 + (X1 - X0) * progress : X1 + 1;
        var y = BED - (r + 1) * H;
        rows[r].forEach(function (sp) {
          if (sp[0] >= limit) return;
          var x1 = Math.min(sp[1], limit);
          layersG.appendChild(svgEl('rect', { x: sp[0], y: y, width: Math.max(0, x1 - sp[0]), height: H, 'class': 'pr-' + sp[2] }));
          if (partial && limit >= sp[0] && limit <= sp[1]) headMat = sp[2];
        });
        if (partial) headX = clamp(limit, X0, X1);
      }
      var topY = BED - Math.max(shown, 0) * H;
      if (!playing && shown >= rows.length) {
        [[132, 'terminal A'], [372, 'terminal B']].forEach(function (lab) {
          var tx = svgEl('text', { x: lab[0], y: topY - 8, 'class': 'pr-label' });
          tx.textContent = lab[1];
          layersG.appendChild(tx);
        });
      }
      head.setAttribute('transform', 'translate(' + f(headX) + ' ' + f((playing ? topY : Math.min(topY, BED - H)) - 9) + ')');
      head.setAttribute('data-mat', playing ? headMat : '');
    }
    function setRows(keepFull) {
      var n = +nIn.value;
      rows = recipe(n);
      range.max = rows.length;
      if (keepFull) shown = rows.length;
      shown = Math.min(shown, rows.length);
      range.value = shown;
      fill(range);
      draw();
    }
    function stop() { playing = false; if (raf) cancelAnimationFrame(raf); raf = 0; progress = 1; playUi(false); draw(); }
    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      progress += dt / 0.52;
      if (progress >= 1) {
        if (shown >= rows.length) { stop(); return; }
        shown += 1; progress = 0;
        range.value = shown; fill(range);
      }
      draw();
      raf = requestAnimationFrame(tick);
    }
    playBtn.addEventListener('click', function () {
      if (playing) { stop(); return; }
      if (WC.reducedMotion) { shown = shown >= rows.length ? 1 : Math.min(rows.length, shown + 1); range.value = shown; fill(range); draw(); return; }
      playing = true; shown = 1; progress = 0; playUi(true);
      range.value = shown; fill(range);
      last = performance.now(); raf = requestAnimationFrame(tick);
    });
    range.addEventListener('input', function () { if (playing) stop(); shown = +range.value; fill(range); draw(); });

    /* the calculator */
    var out = $('[data-cap-out]', calc);
    function compute() {
      var a = +aIn.value, d = +dIn.value / 100, n = +nIn.value;
      var c = 8.854e-12 * er * Math.pow(a / 1000, 2) * (n - 1) / (d / 1000);      /* farads */
      var pf = c * 1e12;
      out.textContent = pf < 1000 ? (pf < 100 ? pf.toFixed(1) : Math.round(pf)) + ' pF' : (pf / 1000).toFixed(pf < 10000 ? 2 : 1) + ' nF';
      $('[data-cap-a-out]', calc).textContent = a + ' × ' + a + ' mm';
      $('[data-cap-d-out]', calc).textContent = d.toFixed(2) + ' mm';
      $('[data-cap-n-out]', calc).textContent = String(n);
      $('[data-cap-er-out]', calc).textContent = 'εr ≈ ' + er;
      [aIn, dIn, nIn].forEach(fill);
    }
    aIn.addEventListener('input', compute);
    dIn.addEventListener('input', compute);
    nIn.addEventListener('input', function () { if (playing) stop(); compute(); setRows(true); });
    calc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-cap-er]');
      if (!b) return;
      er = +b.getAttribute('data-cap-er');
      $$('[data-cap-er]', calc).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      compute();
    });
    WC.on('page', function (id) { if (id !== 'prototypes' && playing) stop(); });
    compute();
    setRows(true);
  }

  /* ---------- 03 · gear train ---------- */

  function initGen(page) {
    var host = $('[data-gen]', page);
    if (!host) return;
    var svg = $('[data-gen-svg]', host), gearsG = $('[data-gen-gears]', host), hint = $('[data-gen-hint]', host);
    var outIn = $('[data-gen-in]', host), outRatio = $('[data-gen-ratio]', host), outOut = $('[data-gen-out]', host), bar = $('[data-gen-bar]', host);
    var AX = 150, AY = 170;                          /* wheel centre in the gear group's own units */
    var SC = 1.3, WX = 150, WY = 185;                /* the group is drawn 1.3 times larger, wheel centre here in the drawing */
    var SHAFT = [[AX, AY], [246, 170], [310, 170], [374, 170]];
    var PHASE = Math.PI - Math.PI / 8;                 /* meshing phase for an 8-tooth pinion on a horizontal line of centres */
    var stages = 2, theta = 0.2, omega = 0, raf = 0, last = 0, dragging = false, lastAngle = 0, visible = true, touched = false;
    var parts = [];

    function gear(shaft, teeth, plane) {
      var g = svgEl('g', { transform: 'translate(' + SHAFT[shaft][0] + ' ' + SHAFT[shaft][1] + ')', 'class': 'gn-gear gn-gear--p' + plane + (shaft === 0 ? ' gn-gear--wheel' : '') });
      var spin = svgEl('g', {});
      var use = svgEl('use', { href: '#gear-' + teeth });
      var blur = svgEl('circle', { r: teeth * 2 + 1, 'class': 'gn-blur' });
      spin.appendChild(use); g.appendChild(blur); g.appendChild(spin);
      if (shaft === 0) { spin.appendChild(svgEl('circle', { cx: 52, cy: 0, r: 9, 'class': 'gn-grip' })); }
      return { g: g, spin: spin, blur: blur, use: use, shaft: shaft, teeth: teeth };
    }
    function build() {
      while (gearsG.firstChild) gearsG.removeChild(gearsG.firstChild);
      parts = [];
      var last = stages;                                  /* the generator sits on the last shaft */
      gearsG.appendChild(svgEl('circle', { cx: SHAFT[last][0], cy: SHAFT[last][1], r: 29, 'class': 'gn-gen' }));
      var label = svgEl('text', { x: SHAFT[last][0], y: SHAFT[last][1] + 50, 'class': 'gn-label' });
      label.textContent = 'generator';
      gearsG.appendChild(label);
      var list = [];
      if (stages >= 3) list.push(gear(3, 8, 3), gear(2, 24, 3));
      if (stages >= 2) list.push(gear(2, 8, 2), gear(1, 24, 2));
      list.push(gear(1, 8, 1), gear(0, 40, 1));
      list.forEach(function (p) { gearsG.appendChild(p.g); parts.push(p); });
      outRatio.textContent = ratio() + ' ×';
      render();
    }
    function ratio() { return 5 * Math.pow(3, stages - 1); }

    function render() {
      var ang = [theta, 0, 0, 0];
      ang[1] = PHASE - 5 * ang[0];
      ang[2] = PHASE - 3 * ang[1];
      ang[3] = PHASE - 3 * ang[2];
      var speed = [1, 5, 15, 45];
      parts.forEach(function (p) {
        p.spin.setAttribute('transform', 'rotate(' + ((ang[p.shaft] * 180 / Math.PI) % 360).toFixed(2) + ')');
        /* past a few turns a second the teeth alias on screen, so cross-fade to a soft disc */
        var rev = Math.abs(omega) * speed[p.shaft] / (2 * Math.PI);
        var limit = 60 / (p.teeth * 2.4);
        var b = clamp((rev - limit * 0.6) / (limit * 0.9), 0, 1);
        p.use.style.opacity = 1 - b * 0.82;
        p.blur.style.opacity = b * 0.85;
      });
      var rpm = Math.abs(omega) * 60 / (2 * Math.PI);
      outIn.textContent = Math.round(rpm) + ' rpm';
      outOut.textContent = Math.round(rpm * ratio()).toLocaleString('en-US') + ' rpm';
      bar.style.setProperty('--v', (clamp(rpm * ratio() / 6000, 0, 1) * 100).toFixed(1) + '%');
    }
    function loop(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (!dragging) {
        theta += omega * dt;
        omega *= Math.exp(-dt * (0.35 + 0.3 * stages));          /* more stages, more drag under the thumb */
        if (Math.abs(omega) < 0.05) omega = 0;
      }
      render();
      raf = (visible && (dragging || omega !== 0)) ? requestAnimationFrame(loop) : 0;
    }
    function run() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } }
    function touch() { if (!touched) { touched = true; hint.style.opacity = 0; } }

    function pointerAngle(e) {
      var pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      var m = svg.getScreenCTM();
      if (!m) return null;
      var p = pt.matrixTransform(m.inverse());
      return { a: Math.atan2(p.y - WY, p.x - WX), r: Math.hypot(p.x - WX, p.y - WY) / SC };
    }
    var lastT = 0;
    svg.addEventListener('pointerdown', function (e) {
      var p = pointerAngle(e);
      if (!p || p.r > 92) return;
      dragging = true; lastAngle = p.a; lastT = performance.now(); omega = 0;
      svg.setPointerCapture(e.pointerId);
      svg.classList.add('is-dragging');
      touch(); run();
      e.preventDefault();
    });
    svg.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var p = pointerAngle(e);
      if (!p) return;
      var d = p.a - lastAngle;
      if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
      var now = performance.now(), dt = Math.max(0.008, (now - lastT) / 1000);
      theta += d;
      omega = omega * 0.6 + (d / dt) * 0.4;
      omega = clamp(omega, -26, 26);
      lastAngle = p.a; lastT = now;
    });
    svg.addEventListener('touchstart', function (e) {
      var p = e.touches[0] && pointerAngle(e.touches[0]);
      if (p && p.r <= 92 && e.cancelable) e.preventDefault();      /* keep the page from scrolling while a finger is on the wheel */
    }, { passive: false });
    function release() { if (!dragging) return; dragging = false; svg.classList.remove('is-dragging'); if (performance.now() - lastT > 120) omega = 0; run(); }
    svg.addEventListener('pointerup', release);
    svg.addEventListener('pointercancel', release);

    $('[data-gen-flick]', host).addEventListener('click', function () {
      touch();
      omega = 13;                                           /* about two turns a second */
      if (WC.reducedMotion) { theta += 0.6; render(); omega = 0; outIn.textContent = '124 rpm'; outOut.textContent = (124 * ratio()).toLocaleString('en-US') + ' rpm'; bar.style.setProperty('--v', clamp(124 * ratio() / 60, 0, 100) + '%'); return; }
      run();
    });
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-gen-stages]');
      if (!b) return;
      stages = +b.getAttribute('data-gen-stages');
      $$('[data-gen-stages]', host).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      build();
    });
    WC.watchVisible(host, function (on) { visible = on; if (on && omega !== 0) run(); });
    build();
  }

  /* ---------- numbered parts under a drawing ---------- */

  /* Hovering a part or its button lights the part up; pressing the button keeps it lit. */
  function partsLegend(host) {
    var svg = $('.proto__svg', host), list = $('[data-parts]', host);
    if (!svg || !list) return;
    var pinned = null, hover = null;
    function paint() {
      var id = hover || pinned;
      svg.classList.toggle('has-hot', !!id);
      $$('[data-part]', svg).forEach(function (n) { n.classList.toggle('is-hot', n.getAttribute('data-part') === id); });
      $$('[data-tag]', svg).forEach(function (n) { n.classList.toggle('is-hot', n.getAttribute('data-tag') === id); });
      $$('[data-part-btn]', list).forEach(function (b) {
        var mine = b.getAttribute('data-part-btn');
        b.classList.toggle('is-hot', mine === id);
        b.setAttribute('aria-pressed', mine === pinned ? 'true' : 'false');
      });
    }
    function over(node, id) {
      node.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = id; paint(); } });
      node.addEventListener('pointerleave', function () { if (hover === id) { hover = null; paint(); } });
    }
    $$('[data-part-btn]', list).forEach(function (b) {
      var id = b.getAttribute('data-part-btn');
      over(b, id);
      b.addEventListener('focus', function () {
        var byKeys = true;
        try { byKeys = b.matches(':focus-visible'); } catch (err) { /* older browsers */ }
        if (byKeys) { hover = id; paint(); }
      });
      b.addEventListener('blur', function () { if (hover === id) { hover = null; paint(); } });
      b.addEventListener('click', function () { pinned = pinned === id ? null : id; paint(); });
    });
    $$('[data-part]', svg).forEach(function (n) { over(n, n.getAttribute('data-part')); });
  }

  /* ---------- 04 · computer in a mouse ---------- */

  function initMouse(page) {
    var host = $('[data-mouse]', page);
    if (!host) return;
    var svg = $('[data-mouse-svg]', host), tagsG = $('[data-mouse-tags]', host), pad = $('[data-mouse-pad]', host);
    var range = $('[data-mouse-range]', host), btn = $('[data-mouse-open]', host), label = $('[data-mouse-open-label]', host);
    var icon = $('use', btn);
    /* each layer: how far it travels when the mouse is opened, where its leader line ends,
       and where its number sits when the mouse is closed (y0) and open (y1) */
    var PARTS = [
      { id: 'shell', off: -77, ax: 346, ay: 150, y0: 150, y1: 96 },
      { id: 'display', off: 17, ax: 334, ay: 151, y0: 176, y1: 166 },
      { id: 'board', off: 0, ax: 372, ay: 208, y0: 202, y1: 204 },
      { id: 'coil', off: 11, ax: 320, ay: 219, y0: 228, y1: 236 },
      { id: 'base', off: 34, ax: 400, ay: 230, y0: 254, y1: 268 }
    ];
    var TX = 470, DUR = 720;
    var t = 0, from = 0, to = 0, t0 = 0, raf = 0;

    PARTS.forEach(function (p, i) {
      p.g = $('[data-part="' + p.id + '"]', svg);
      var tag = svgEl('g', { 'class': 'px-tag', 'data-tag': p.id });
      p.line = svgEl('line', { x1: TX - 11, x2: p.ax + 3 });
      p.dot = svgEl('circle', { cx: TX, r: 11 });
      p.num = svgEl('text', { x: TX });
      p.num.textContent = String(i + 1);
      tag.appendChild(p.line); tag.appendChild(p.dot); tag.appendChild(p.num);
      tagsG.appendChild(tag);
    });

    function ease(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
    function draw() {
      PARTS.forEach(function (p) {
        var dy = p.off * t, ty = p.y0 + (p.y1 - p.y0) * t;
        p.g.setAttribute('transform', 'translate(0 ' + f(dy) + ')');
        p.line.setAttribute('y1', f(ty));
        p.line.setAttribute('y2', f(p.ay + dy));
        p.dot.setAttribute('cy', f(ty));
        p.num.setAttribute('y', f(ty));
      });
      pad.style.opacity = clamp(1 - t * 2.4, 0, 1).toFixed(3);
    }
    function setUi() {
      var open = (raf ? to : t) > 0.5;
      range.value = Math.round(t * 100); fill(range);
      label.textContent = open ? 'Close it' : 'Open it up';
      if (icon) icon.setAttribute('href', open ? '#i-reset' : '#i-play');
    }
    function step(now) {
      var u = clamp((now - t0) / DUR, 0, 1);
      t = from + (to - from) * ease(u);
      draw();
      if (u >= 1) { t = to; raf = 0; draw(); setUi(); return; }
      range.value = Math.round(t * 100); fill(range);
      raf = requestAnimationFrame(step);
    }
    btn.addEventListener('click', function () {
      to = (raf ? to : t) > 0.5 ? 0 : 1;
      from = t; t0 = performance.now();
      if (WC.reducedMotion) { t = to; draw(); setUi(); return; }
      if (!raf) raf = requestAnimationFrame(step);
      setUi();
    });
    range.addEventListener('input', function () {
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      t = range.value / 100;
      draw(); setUi();
    });
    draw(); setUi();
    partsLegend(host);
  }

  /* how warm a mouse-sized shell runs for a given heat load: ΔT = P / (h · A) */
  function initHeat(page) {
    var calc = $('[data-heatcalc]', page);
    if (!calc) return;
    var pIn = $('[data-heat-p]', calc);
    var AREA = 0.02, ROOM = 22;          /* about 200 cm² of shell, in a 22 °C room */
    var h = 10;                          /* W/m²·K: still air, natural convection plus radiation */
    function compute() {
      var P = +pIn.value, dT = P / (h * AREA), shell = ROOM + dT;
      $('[data-heat-p-out]', calc).textContent = P + ' W';
      $('[data-heat-h-out]', calc).textContent = 'h ≈ ' + h;
      $('[data-heat-out]', calc).textContent = '+' + Math.round(dT) + ' °C';
      var word = shell < 37 ? 'Cooler than the hand holding it.' : shell < 45 ? 'Warm in the hand.' : 'Too hot to keep a hand on.';
      $('[data-heat-verdict]', calc).textContent = 'In a ' + ROOM + ' °C room the shell sits near ' + Math.round(shell) + ' °C. ' + word;
      fill(pIn);
    }
    pIn.addEventListener('input', compute);
    calc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-heat-h]');
      if (!b) return;
      h = +b.getAttribute('data-heat-h');
      $$('[data-heat-h]', calc).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      compute();
    });
    compute();
  }

  /* ---------- 05 · sanitizer tester ---------- */

  function initQuat(page) {
    var host = $('[data-quat]', page), dash = $('[data-quat-dash]', page);
    if (!host) return;
    var svg = $('[data-quat-svg]', host);
    var ppmIn = $('[data-quat-ppm]', host), tIn = $('[data-quat-temp]', host);
    var heat = $('[data-quat-heat]', host), led = $('[data-quat-led]', host), dot = $('[data-quat-dot]', host);
    var liquidT = $('[data-quat-liquid-t]', host), mark = $('[data-quat-mark]', host);
    var row = dash ? $('[data-quat-row]', dash) : null;
    var ROOM = 72;                       /* room air, °F */
    var LOW = 150, HIGH = 400;           /* example window, ppm */
    var MIN_T = 75;                      /* the Food Code minimum for a quat solution, °F */
    var visible = false, timer = 0, ager = 0, lastReport = 0, sent = null;

    function reading() {
      var ppm = +ppmIn.value, T = +tIn.value, dT = T - ROOM;
      var state = ppm < LOW ? 'too weak' : ppm > HIGH ? 'too strong' : 'in range';
      return { ppm: ppm, T: T, dT: dT, rel: Math.pow(dT / 10, 2), state: state, cold: T < MIN_T, silent: Math.abs(dT) < 1 };
    }
    function verdict(r) { return r.state !== 'in range' ? r.state : r.cold ? 'too cold' : 'in range'; }
    /* a thermoelectric module gives power in proportion to the square of the difference, so a small difference means slow reports */
    function every(r) { return r.silent ? 0 : clamp(3000 / r.rel, 600, 6000); }

    function age() {
      if (!row) return;
      var s = (performance.now() - lastReport) / 1000;
      $('[data-quat-row-age]', row).textContent = !sent ? 'not yet' : s < 1.5 ? 'just now' : s < 90 ? Math.round(s) + ' s ago' : 'minutes ago';
    }
    function paintRow(flash) {
      var r = reading(), s = sent || r;
      var word = r.silent ? 'no signal' : verdict(s);
      var cls = r.silent ? '' : word === 'in range' ? 'is-ok' : 'is-bad';
      dot.setAttribute('class', 'qt-pc__dot ' + cls);
      if (!row) return;
      $('[data-quat-row-ppm]', row).textContent = s.ppm + ' ppm';
      $('[data-quat-row-temp]', row).textContent = s.T + ' °F';
      var st = $('[data-quat-row-state]', row);
      st.textContent = word;
      st.className = 'dash__s ' + cls;
      age();
      if (flash && !WC.reducedMotion) { row.classList.remove('is-new'); void row.offsetWidth; row.classList.add('is-new'); }
    }
    function report() {
      timer = 0;
      var r = reading();
      if (r.silent) { paintRow(false); return; }
      sent = r; lastReport = performance.now();
      if (!WC.reducedMotion) { svg.classList.remove('is-sending'); void svg.getBoundingClientRect(); svg.classList.add('is-sending'); }
      paintRow(true);
      plan();
    }
    function plan() {
      if (timer) { clearTimeout(timer); timer = 0; }
      if (!visible) return;
      var r = reading(), ms = every(r);
      if (!ms) { paintRow(false); return; }
      if (WC.reducedMotion) { sent = r; lastReport = performance.now(); paintRow(false); return; }
      timer = setTimeout(report, sent ? Math.max(150, ms - (performance.now() - lastReport)) : 300);
    }
    function show() {
      var r = reading();
      $('[data-quat-ppm-out]', host).textContent = r.ppm + ' ppm';
      $('[data-quat-temp-out]', host).textContent = r.T + ' °F';
      liquidT.textContent = r.T + ' °F';
      var st = $('[data-quat-state]', host);
      st.textContent = r.state;
      st.className = r.state === 'in range' ? 'is-ok' : 'is-bad';
      $('[data-quat-dt]', host).textContent = (r.dT > 0 ? '+' : r.dT < 0 ? '−' : '') + Math.abs(r.dT) + ' °F';
      $('[data-quat-power]', host).textContent = r.silent ? 'none' : (r.rel < 10 ? r.rel.toFixed(1) : String(Math.round(r.rel))) + ' ×';
      heat.style.setProperty('--heat', clamp(Math.abs(r.dT) / 22, 0, 1).toFixed(2));
      heat.classList.toggle('is-cold', r.dT < 0);
      svg.classList.toggle('is-flipped', r.dT < 0);                       /* a cold bucket turns the module's hot and cold sides round */
      mark.setAttribute('transform', 'translate(' + f(70 + r.ppm / 500 * 220) + ' 0)');
      mark.setAttribute('class', 'qt-scale__mark' + (r.state === 'in range' ? ' is-ok' : ''));
      led.setAttribute('class', 'qt-status ' + (r.silent ? '' : verdict(r) === 'in range' ? 'is-ok' : 'is-bad'));
      fill(ppmIn); fill(tIn);
      plan();
    }
    ppmIn.addEventListener('input', show);
    tIn.addEventListener('input', show);
    WC.watchVisible(host, function (on) {
      visible = on;
      svg.classList.toggle('is-idle', !on);
      if (ager) { clearInterval(ager); ager = 0; }
      if (on) { ager = setInterval(age, 1000); plan(); }
      else if (timer) { clearTimeout(timer); timer = 0; }
    });
    show();
    paintRow(false);
    partsLegend(host);
  }

  /* ---------- 06 · sand battery ---------- */

  function initSand(page) {
    var host = $('[data-sand]', page), calc = $('[data-sandcalc]', page);
    if (!host || !calc) return;
    var svg = $('[data-sand-svg]', host), glow = $('[data-sand-glow]', host), rotor = $('[data-sand-rotor]', host);
    var hot = $('[data-sand-hot]', host), cold = $('[data-sand-cold]', host), stateOut = $('[data-sand-state]', host);
    var vIn = $('[data-sand-v]', calc), dIn = $('[data-sand-d]', calc);
    var RHO = 1600, CP = 0.8, COLD = 20;         /* dry sand: kg/m³ and kJ/kg·K; cold side in °C */
    var FULL = 7;                                /* seconds for a full charge or discharge in the drawing */
    var WORDS = {
      charge: 'Charging: the element heats the fluid and the fluid heats the sand.',
      hold: 'Holding its heat.',
      discharge: 'Discharging: the pressure difference drives the load.',
      full: 'Full. Holding its heat.',
      empty: 'Empty. The sand is back at the cold-side temperature.'
    };
    var soc = 0.35, mode = 'hold', raf = 0, last = 0, spin = 0, visible = true;

    function capacity() { return RHO * (+vIn.value) * CP * (+dIn.value) / 3600; }      /* kWh of heat */
    function energy(kwh) { return kwh < 1000 ? Math.round(kwh) + ' kWh' : (kwh / 1000).toFixed(2) + ' MWh'; }
    function needle(node, v) { node.setAttribute('transform', 'rotate(' + (-120 + 240 * v).toFixed(1) + ')'); }
    function paint() {
      var D = +dIn.value;
      $('[data-sand-temp]', host).textContent = Math.round(COLD + soc * D) + ' °C';
      $('[data-sand-kwh]', host).textContent = energy(soc * capacity());
      $('[data-sand-dt]', host).textContent = '+' + Math.round(soc * D) + ' °C';
      glow.style.opacity = (0.04 + 0.86 * soc).toFixed(3);
      needle(hot, mode === 'discharge' ? 0.14 + 0.82 * soc : 0.14);
      needle(cold, 0.14);
    }
    function compute() {
      var V = +vIn.value, D = +dIn.value;
      var Tc = COLD + 273.15, Th = Tc + D;
      $('[data-sand-v-out]', calc).textContent = V.toFixed(1) + ' m³';
      $('[data-sand-d-out]', calc).textContent = D + ' °C';
      $('[data-sand-out]', calc).textContent = energy(capacity());
      /* the most work a store can give while it cools from Th to Tc: 1 − Tc · ln(Th / Tc) / (Th − Tc) */
      $('[data-sand-ceiling]', calc).textContent = Math.round((1 - Tc * Math.log(Th / Tc) / (Th - Tc)) * 100) + ' %';
      fill(vIn); fill(dIn);
      paint();
    }
    function setMode(m, word) {
      mode = m;
      svg.classList.toggle('is-charge', m === 'charge');
      svg.classList.toggle('is-discharge', m === 'discharge');
      $$('[data-sand-mode]', host).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-sand-mode') === m ? 'true' : 'false'); });
      stateOut.textContent = WORDS[word || m];
      paint();
      run();
    }
    function tick(now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      raf = 0;
      if (mode === 'charge') {
        soc = Math.min(1, soc + dt / FULL);
        if (soc >= 1) { setMode('hold', 'full'); return; }
      } else if (mode === 'discharge') {
        soc = Math.max(0, soc - dt / FULL);
        spin += dt * (50 + 430 * soc);                    /* the load turns slower as the difference shrinks */
        rotor.setAttribute('transform', 'rotate(' + (spin % 360).toFixed(1) + ')');
        if (soc <= 0) { setMode('hold', 'empty'); return; }
      }
      paint();
      if (visible && mode !== 'hold') raf = requestAnimationFrame(tick);
    }
    function run() { if (!raf && visible && mode !== 'hold') { last = performance.now(); raf = requestAnimationFrame(tick); } }

    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sand-mode]');
      if (!b) return;
      var m = b.getAttribute('data-sand-mode');
      if (WC.reducedMotion && m !== 'hold') { soc = m === 'charge' ? 1 : 0; setMode('hold', m === 'charge' ? 'full' : 'empty'); return; }
      if (m === 'charge' && soc >= 1) { setMode('hold', 'full'); return; }
      if (m === 'discharge' && soc <= 0) { setMode('hold', 'empty'); return; }
      setMode(m);
    });
    vIn.addEventListener('input', compute);
    dIn.addEventListener('input', compute);
    WC.watchVisible(host, function (on) { visible = on; svg.classList.toggle('is-idle', !on); if (on) run(); });
    compute();
    partsLegend(host);
  }

  WC.registerPage('prototypes', function (page) {
    initWrist(page);
    initPrinter(page);
    initGen(page);
    initMouse(page);
    initHeat(page);
    initQuat(page);
    initSand(page);
  });
})();
