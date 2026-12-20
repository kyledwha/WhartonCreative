/* Wharton Creative · mechanical.js
   Three live models: the reinforced HDMI clip (real mesh), the inspection scanner (exploded view)
   and the railroad tie frame. Each viewer starts when it scrolls into view. */
(function () {
  'use strict';
  var WC = window.WC;

  function segButtons(root, attr, fn) {
    var btns = WC.$$('[' + attr + ']', root);
    btns.forEach(function (b) {
      b.addEventListener('click', function () {
        btns.forEach(function (o) { o.setAttribute('aria-pressed', o === b ? 'true' : 'false'); });
        fn(b.getAttribute(attr));
      });
    });
  }

  /* shared start-up: build when visible, wire zoom, fade the still out once the model draws */
  function boot(el, build) {
    WC.whenVisible(el, function () {
      var GL = WC.GL;
      var canvas = WC.$('.viewer__canvas', el);
      var v = null;
      try { v = GL ? build(canvas, GL) : null; } catch (err) { if (window.console) console.error(err); v = null; }
      if (!v || v.failed) { el.classList.add('no-gl'); return; }
      el._viewer = v;
      WC.$$('[data-zoom]', el).forEach(function (b) {
        b.addEventListener('click', function () { v.zoom(b.getAttribute('data-zoom') === 'in' ? 0.85 : 1.18); });
      });
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-live'); }); });
      var hint = WC.$('.viewer__hint', el);
      canvas.addEventListener('pointerdown', function () { if (hint) hint.hidden = true; }, { once: true });
    }, '250px 0px');
  }

  /* ---------------------------------------------------------------- HDMI clip */

  function clip(page) {
    var el = WC.$('[data-viewer="clip"]', page);
    if (!el) return;
    boot(el, function (canvas, GL) {
      var data = window.WC_MESH_HDMI;
      if (!data) return null;
      var v = new GL.Viewer(canvas, { theta: 0.61, phi: 0.52, dist: 112, fov: 0.55, autoRotate: 0.16 });
      if (v.failed) return v;

      var q = GL.b64(data.v, Uint16Array), idx = GL.b64(data.i, Uint16Array), col = GL.b64(data.c, Uint8Array);
      var s = data.scale / 65535, verts = new Float32Array(q.length), i;
      var mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
      for (i = 0; i < q.length; i += 3) {
        /* millimetres, and the mesh is Z-up: turn it to Y-up */
        var p = [data.min[0] + q[i] * s, data.min[2] + q[i + 2] * s, -(data.min[1] + q[i + 1] * s)];
        for (var a = 0; a < 3; a++) { verts[i + a] = p[a]; if (p[a] < mn[a]) mn[a] = p[a]; if (p[a] > mx[a]) mx[a] = p[a]; }
      }
      for (i = 0; i < verts.length; i += 3) for (var c = 0; c < 3; c++) verts[i + c] -= (mn[c] + mx[c]) / 2;

      var groups = [[], [], [], []];
      for (i = 0; i < col.length; i++) groups[col[i]].push(idx[i * 3], idx[i * 3 + 1], idx[i * 3 + 2]);
      var body = [0.60, 0.64, 0.69], dim = [0.34, 0.36, 0.39];
      var colors = [body, GL.hex('#3794ff'), GL.hex('#4ec9b0'), GL.hex('#a3e27f')];
      var parts = groups.map(function (tris, g) { return v.add(new GL.Geo().mesh(verts, tris, null, 34), colors[g]); });

      var views = {
        iso: { theta: 0.61, phi: 0.52 }, front: { theta: 0, phi: 0.02 },
        top: { theta: 0, phi: 1.44 }, under: { theta: 0.5, phi: -1.05 }
      };
      segButtons(el, 'data-view', function (name) { v.flyTo(views[name]); });
      /* a view turned by hand is no longer one of the presets */
      v.onOrbit = function () { WC.$$('[data-view]', el).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); };

      var active = 0;
      var btns = WC.$$('[data-feature]', page);
      function paint() {
        parts.forEach(function (p, g) {
          if (!active) { p.color = colors[g]; p.glow = 0; }
          else if (g === active) { p.color = colors[g]; p.glow = 0.28; }
          else { p.color = g === 0 ? dim : dim; p.glow = 0; }
        });
        v.touch();
      }
      btns.forEach(function (b) {
        b.addEventListener('click', function () {
          var g = +b.getAttribute('data-feature');
          active = active === g ? 0 : g;
          btns.forEach(function (o) { o.setAttribute('aria-pressed', +o.getAttribute('data-feature') === active ? 'true' : 'false'); });
          paint();
        });
      });
      return v;
    });
  }

  /* ---------------------------------------------------------------- inspection scanner */

  var SCANNER = [
    { name: 'Blue cross-laser', note: 'Projects the reference cross that the four cameras triangulate on.', color: '#3794ff' },
    { name: '450 nm filters and LED rings', note: 'Pass the laser band and light the part evenly.', color: '#dfe8ee' },
    { name: 'Quad global-shutter cameras', note: 'Four views on a 120 mm square, with no rolling-shutter skew.', color: '#7c8794' },
    { name: 'Carbon-fibre plate', note: 'A stiff mount that holds the camera geometry.', color: '#3d444b' },
    { name: 'Printed enclosure and grip', note: 'Handheld body with a trigger. It also sits on a bench stand.', color: '#8a96a3' },
    { name: 'AI surface camera', note: 'A fifth camera that looks at surface finish.', color: '#89d185' },
    { name: 'Raspberry Pi 5 and AI HAT', note: 'On-board compute, so the scanner works without a PC.', color: '#4ec9b0' },
    { name: 'Battery pack', note: 'Cordless use in handheld mode.', color: '#5d82ad' },
    { name: '5 inch touchscreen', note: 'Results at the tool, facing the operator.', color: '#9cdcfe' },
    { name: 'Probe pen', note: 'Touches off the features a camera cannot see.', color: '#cfd6dd' }
  ];

  function scanner(page) {
    var el = WC.$('[data-viewer="scanner"]', page);
    var list = WC.$('[data-scanner-parts]', page);
    if (!el || !list) return;

    list.innerHTML = SCANNER.map(function (g, i) {
      return '<li><button type="button" class="part" data-group="' + i + '" aria-pressed="false" style="--c:' + g.color + '">' +
        '<span class="part__n">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span><span class="part__sw"></span>' +
        '<span class="part__t">' + WC.esc(g.name) + '</span><span class="part__d">' + WC.esc(g.note) + '</span></button></li>';
    }).join('');

    boot(el, function (canvas, GL) {
      var M = GL.M;
      var slider = WC.$('[data-explode]', el), out = WC.$('[data-explode-out]', el), play = WC.$('[data-explode-play]', el);
      var tag = WC.$('[data-scanner-tag]', el);
      var t = (+slider.value) / 100, goal = null, sel = -1, hover = -1;
      var v = new GL.Viewer(canvas, { theta: 1.12, phi: 0.27, dist: 9.4, fov: 0.55, target: [0, -0.2, -0.45], autoRotate: 0.1, minDist: 3.5, maxDist: 22 });
      if (v.failed) return v;

      var zAxis = M.rotX(Math.PI / 2);
      var QUAD = [[-0.6, 0.42], [0.6, 0.42], [-0.6, -0.42], [0.6, -0.42]];
      var items = [];
      function add(group, geo, color, a, e, extra) {
        var part = v.add(geo, color, extra);
        part.group = group;
        items.push({ part: part, a: a, e: e, group: group, base: part.color.slice() });
        return part;
      }
      function at(x, y, z, m) { return m ? M.mul(M.translate(x, y, z), m) : M.translate(x, y, z); }
      var light = [0.75, 0.8, 0.86, 0.55];

      /* 1 laser */
      var g = new GL.Geo().box(0.34, 0.34, 0.46);
      g.cyl(0.09, 0.1, 20, at(0, 0, 0.28, zAxis));
      add(0, g, '#3794ff', [0, 0, 0.555], [0, 0, 3.6]);
      /* 2 filters and LED rings */
      var rings = new GL.Geo(), filters = new GL.Geo();
      QUAD.forEach(function (p) {
        rings.cyl(0.25, 0.06, 28, at(p[0], p[1], 0, zAxis), null, 0.165);
        filters.cyl(0.165, 0.03, 28, at(p[0], p[1], 0, zAxis));
      });
      add(1, rings, '#dfe8ee', [0, 0, 0.82], [0, 0, 2.72]);
      add(1, filters, '#2f6fd6', [0, 0, 0.8], [0, 0, 2.52]);
      /* 3 cameras */
      var cams = new GL.Geo(), lenses = new GL.Geo();
      QUAD.forEach(function (p) {
        cams.box(0.36, 0.36, 0.26, at(p[0], p[1], 0));
        lenses.cyl(0.13, 0.2, 24, at(p[0], p[1], 0.23, zAxis));
      });
      add(2, cams, '#7c8794', [0, 0, 0.455], [0, 0, 1.86]);
      add(2, lenses, '#2a2f35', [0, 0, 0.455], [0, 0, 1.86], { edgeColor: light });
      /* 4 carbon plate */
      add(3, new GL.Geo().box(1.75, 1.2, 0.05), '#3d444b', [0, 0, 0.3], [0, 0, 1.0], { edgeColor: light });
      /* 5 enclosure, grip and trigger */
      add(4, new GL.Geo().box(1.9, 1.35, 0.55), '#8a96a3', [0, 0, 0], [0, 0, 0]);
      add(4, new GL.Geo().cyl(0.2, 1.15, 24, at(0, -1.22, -0.02, M.rotX(0.14))), '#6b7582', [0, 0, 0], [0, 0, 0]);
      add(4, new GL.Geo().box(0.12, 0.3, 0.16, at(0, -0.84, 0.22)), '#4ec9b0', [0, 0, 0], [0, 0, 0]);
      /* 6 AI surface camera */
      g = new GL.Geo().box(0.32, 0.24, 0.3);
      g.cyl(0.07, 0.1, 18, at(0, 0, 0.2, zAxis));
      add(5, g, '#89d185', [-0.5, 0.8, 0.1], [-0.5, 1.5, 0.1]);
      /* 7 Pi 5 and AI HAT */
      g = new GL.Geo().box(0.85, 0.56, 0.04);
      g.box(0.16, 0.16, 0.05, at(-0.12, 0.02, -0.045)); g.box(0.2, 0.14, 0.12, at(0.3, 0.16, -0.08)); g.box(0.2, 0.14, 0.12, at(0.3, -0.04, -0.08)); g.box(0.16, 0.12, 0.1, at(0.32, -0.2, -0.07));
      add(6, g, '#2f8f6b', [0, 0, -0.02], [0, 0, -1.2]);
      g = new GL.Geo().box(0.65, 0.56, 0.04);
      g.box(0.2, 0.2, 0.04, at(0, 0, -0.04));
      add(6, g, '#4ec9b0', [-0.1, 0, -0.1], [-0.1, 0, -1.6]);
      /* 8 battery */
      add(7, new GL.Geo().box(1.3, 0.8, 0.2), '#5d82ad', [0, 0, -0.16], [0, 0, -2.4]);
      /* 9 touchscreen */
      add(8, new GL.Geo().box(1.5, 0.95, 0.07), '#2c3136', [0, 0, -0.31], [0, 0, -3.5], { edgeColor: light });
      add(8, new GL.Geo().box(1.34, 0.8, 0.012, at(0, 0, -0.042)), '#9cdcfe', [0, 0, -0.31], [0, 0, -3.5], { glow: 0.35, baseGlow: 0.35 });
      /* 10 probe pen */
      g = new GL.Geo().cyl(0.045, 1.25, 16);
      g.cyl(0.018, 0.18, 10, at(0, -0.7, 0)); g.box(0.05, 0.05, 0.05, at(0, -0.81, 0));
      add(9, g, '#cfd6dd', [1.07, -0.05, 0], [1.07, -0.05, -4.8]);

      function ease(x) { return x * x * (3 - 2 * x); }
      function place() {
        var k = ease(t);
        items.forEach(function (it) {
          it.part.matrix = M.translate(it.a[0] + (it.e[0] - it.a[0]) * k, it.a[1] + (it.e[1] - it.a[1]) * k, it.a[2] + (it.e[2] - it.a[2]) * k);
        });
        v.cam.target[2] = -0.6 * k;
        out.textContent = Math.round(t * 100) + '%';
        slider.value = Math.round(t * 100);
        slider.style.setProperty('--fill', Math.round(t * 100) + '%');
        play.lastElementChild.textContent = t > 0.5 ? 'Assemble' : 'Explode';
        v.dirty = true;
      }
      function paint() {
        var focus = sel >= 0 ? sel : hover;
        items.forEach(function (it) {
          var on = focus < 0 || it.group === focus;
          it.part.alpha = on ? 1 : 0.16;
          it.part.glow = (it.part.baseGlow || 0) + (focus >= 0 && on ? 0.3 : 0);
        });
        WC.$$('.part', list).forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-group') === sel ? 'true' : 'false'); });
        v.touch();
      }
      function tagUpdate() {
        var focus = sel >= 0 ? sel : hover;
        if (focus < 0) { tag.hidden = true; return; }
        var c = [0, 0, 0], n = 0;
        items.forEach(function (it) {
          if (it.group !== focus) return;
          var p = it.part, w = M.point(p.matrix, [(p.min[0] + p.max[0]) / 2, p.max[1], (p.min[2] + p.max[2]) / 2]);
          c[0] += w[0]; c[1] = Math.max(n ? c[1] : -1e9, w[1]); c[2] += w[2]; n++;
        });
        var s = v.project([c[0] / n, c[1], c[2] / n]);
        tag.hidden = false;
        tag.textContent = SCANNER[focus].name;
        tag.style.left = WC.clamp(s.x, 70, canvas.clientWidth - 70) + 'px';
        tag.style.top = Math.max(34, s.y) + 'px';
      }

      v.onFrame = function (dt) {
        var moving = false;
        if (goal !== null) {
          var d = goal - t, step = dt * 1.1;
          if (Math.abs(d) <= step) { t = goal; goal = null; } else { t += d > 0 ? step : -step; moving = true; }
          place();
        }
        tagUpdate();
        return moving;
      };
      v.onPick = function (i) { sel = i >= 0 && v.parts[i].group !== sel ? v.parts[i].group : -1; paint(); };
      v.onHover = function (i) { var h = i >= 0 ? v.parts[i].group : -1; if (h !== hover) { hover = h; canvas.style.cursor = h >= 0 ? 'pointer' : ''; paint(); } };

      slider.addEventListener('input', function () { goal = null; t = (+slider.value) / 100; place(); v.touch(); });
      play.addEventListener('click', function () {
        goal = t > 0.5 ? 0 : 1;
        if (WC.reducedMotion) { t = goal; goal = null; place(); }
        v.touch();
      });
      list.addEventListener('click', function (e) {
        var b = e.target.closest('.part');
        if (!b) return;
        var gi = +b.getAttribute('data-group');
        sel = sel === gi ? -1 : gi;
        paint();
      });
      place();
      paint();
      return v;
    });
  }

  /* ---------------------------------------------------------------- railroad tie frame */

  function frame(page) {
    var el = WC.$('[data-viewer="frame"]', page);
    if (!el) return;
    boot(el, function (canvas, GL) {
      var M = GL.M;
      var v = new GL.Viewer(canvas, { theta: 0.72, phi: 0.36, dist: 78, fov: 0.5, target: [0, 3.4, 0], autoRotate: 0.08, minDist: 26, maxDist: 130 });
      if (v.failed) return v;

      /* dimensions in feet, from the concept model: 7 x 9 inch ties, 8 ft 6 in long */
      var H = 12.75, L = 9.75, TW = 0.583, TD = 0.75;
      var XS = [-17.625, -8.8125, 0, 8.8125, 17.625], ZS = [-7.625, 0, 7.625];
      function hAt(z) { return H + (L - H) * (z - ZS[0]) / (ZS[2] - ZS[0]); }
      var a = Math.atan2(H - L, ZS[2] - ZS[0]);
      function at(x, y, z, m) { return m ? M.mul(M.translate(x, y, z), m) : M.translate(x, y, z); }

      var posts = new GL.Geo(), plates = new GL.Geo(), headers = new GL.Geo(), beams = new GL.Geo(), braces = new GL.Geo(), footings = new GL.Geo();
      XS.forEach(function (x) {
        ZS.forEach(function (z) {
          var top = hAt(z), len = top - 4.25;
          posts.box(TW, 8.5, TD, at(x, 0, z));
          posts.box(TW, len, TD, at(x, 4.25 + len / 2, z));
          plates.box(0.04, 2.2, TD * 0.8, at(x - TW / 2 - 0.02, 4.25, z));
          plates.box(0.04, 2.2, TD * 0.8, at(x + TW / 2 + 0.02, 4.25, z));
          footings.cyl(0.95, 4, 18, at(x, -2.6, z));
        });
      });
      ZS.forEach(function (z) {
        var top = hAt(z);
        for (var b = 0; b < 4; b++) {
          var x0 = XS[b] + TW / 2, x1 = XS[b + 1] - TW / 2;
          headers.box(x1 - x0, TD, TW, at((x0 + x1) / 2, top - TD / 2, z));
        }
      });
      var ext = Math.max(0.2, Math.min(0.6, 8.5 * Math.cos(a) - 7.7));
      XS.forEach(function (x) {
        for (var k = 0; k < 2; k++) {
          var z0 = ZS[k] - (k === 0 ? ext : 0), z1 = ZS[k + 1] + (k === 1 ? ext : 0);
          var zc = (z0 + z1) / 2, len = (z1 - z0) / Math.cos(a);
          beams.box(TW, TD, len, at(x, hAt(zc) + TD / 2 / Math.cos(a), zc, M.rotX(a)));
        }
      });
      var leg = 2.4, bl = leg * Math.SQRT2, bs = 0.5, hb = hAt(0) - TD;
      XS.forEach(function (x, i) {
        [-1, 1].forEach(function (d) {
          if ((i === 0 && d < 0) || (i === 4 && d > 0)) return;
          braces.box(bl, bs, bs, at(x + d * (TW / 2 + leg / 2), hb - leg / 2, 0, M.rotZ(d * Math.PI / 4)));
        });
        if (i % 2 === 0) {
          [-1, 1].forEach(function (d) {
            var zt = d * (TD / 2 + leg);
            braces.box(bs, bs, bl, at(x, hAt(zt) - leg / 2, d * (TD / 2 + leg / 2), M.rotX(-d * Math.PI / 4)));
          });
        }
      });

      /* roof: foam board under 36 solar panels, 3 rows by 12 */
      var rows = 3, cols = 12, pw = 3.25, pl = 5.417, gp = 0.06;
      var W = cols * (pw + gp), Ls = rows * (pl + gp);
      var roofM = M.mul(M.translate(0, hAt(0) + TD / Math.cos(a), 0), M.rotX(a));
      var foam = new GL.Geo().box(W, 0.22, Ls, M.mul(roofM, M.translate(0, 0.11, 0)));
      var panels = new GL.Geo();
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {
        panels.box(pw, 0.13, pl, M.mul(roofM, M.translate(-W / 2 + gp / 2 + pw / 2 + q * (pw + gp), 0.315, -Ls / 2 + gp / 2 + pl / 2 + r * (pl + gp))));
      }
      var ground = new GL.Geo().box(44, 0.1, 23, at(0, -0.05, 0));

      var light = [0.78, 0.84, 0.9, 0.5];
      var parts = {
        posts: [v.add(posts, '#8f99a5'), v.add(plates, '#c9d1d9')],
        headers: [v.add(headers, '#3794ff')],
        beams: [v.add(beams, '#4ec9b0')],
        braces: [v.add(braces, '#a3e27f')],
        roof: [v.add(foam, '#aab4bf', { alpha: 0.5 }), v.add(panels, '#1f3a5c', { alpha: 0.62, edgeColor: [0.6, 0.8, 1, 0.75] })],
        ground: [v.add(ground, '#39413a', { alpha: 0.5, edgeColor: light })],
        footings: [v.add(footings, '#6f757b')]
      };

      var views = {
        iso: { theta: 0.72, phi: 0.36, dist: 78 }, south: { theta: 0, phi: 0.1, dist: 70 },
        end: { theta: Math.PI / 2, phi: 0.06, dist: 52 }, plan: { theta: 0, phi: 1.44, dist: 82 }
      };
      segButtons(el, 'data-view', function (name) { v.flyTo(views[name]); });
      /* a view turned by hand is no longer one of the presets */
      v.onOrbit = function () { WC.$$('[data-view]', el).forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); };

      var COUNT = { posts: 30, headers: 12, beams: 10, braces: 7 };
      var out = WC.$('[data-frame-count]', page);
      function sync() {
        var n = 0;
        WC.$$('[data-frame-group]', page).forEach(function (cb) {
          var k = cb.getAttribute('data-frame-group');
          parts[k].forEach(function (p) { p.visible = cb.checked; });
          if (cb.checked) n += COUNT[k];
        });
        WC.$$('[data-frame-layer]', el).forEach(function (cb) {
          parts[cb.getAttribute('data-frame-layer')].forEach(function (p) { p.visible = cb.checked; });
        });
        if (out) out.textContent = n;
        v.touch();
      }
      WC.$$('[data-frame-group], [data-frame-layer]', page).forEach(function (cb) { cb.addEventListener('change', sync); });
      sync();
      return v;
    });
  }

  WC.registerPage('mechanical', function (page) {
    clip(page);
    scanner(page);
    frame(page);
  });
})();
