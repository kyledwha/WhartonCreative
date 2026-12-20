/* Wharton Creative · prototypes.js
   Three concept illustrations: a phone that wraps a wrist, a cross-section of a printed
   capacitor with a parallel-plate calculator, and a gear train that steps a thumb wheel up
   to generator speed. */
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

  WC.registerPage('prototypes', function (page) {
    initWrist(page);
    initPrinter(page);
    initGen(page);
  });
})();
