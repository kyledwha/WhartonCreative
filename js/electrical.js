/* Wharton Creative · electrical.js
   Sheet browser for the example schematic set, the two decoders, the device anatomy callouts,
   the EMC scan plan diagram and the controller trade study. */
(function () {
  'use strict';
  var WC = window.WC;
  var $ = WC.$, $$ = WC.$$, el = WC.el, esc = WC.esc;

  /* ---------- the drawing set: drawn by schematic.js from the parts and wire list ---------- */

  var SX = window.WCSchematic;
  var SHEETS = SX ? SX.sheets : [];
  var BY_ID = SX ? SX.byId : {};
  var NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text !== undefined) n.textContent = text;
    return n;
  }
  /* lower-case the first letter, unless the word is an acronym such as AC or DC */
  function lowerFirst(t) { return /^[A-Z][A-Z0-9]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  function sheetTitle(s) { return SX.prefix + '-' + s.id + ' · ' + s.title; }
  /* part descriptions are capitals on the drawing; in a sentence only the abbreviations stay that way */
  function plain(desc) {
    return desc.toLowerCase().replace(/\b(ac|dc|vdc|cpu|pc|x|y|z|v)\b/g, function (m) { return m.toUpperCase(); }).replace(/\be-stop\b/g, 'E-stop');
  }
  /* the schematic and wiring views of one circuit are twins: E03 and W03 */
  function twin(s) { return s.kind === 'E' || s.kind === 'W' ? BY_ID[(s.kind === 'E' ? 'W' : 'E') + s.id.slice(1)] : null; }
  function endText(e, here) { return e.key + (e.sheet !== here ? ' (' + e.sheet + '/' + e.zone + ')' : ''); }
  function wireLine(w, here) {
    return 'Wire ' + w.num + ', ' + w.clsName + ': ' + w.ends.map(function (e) { return endText(e, here); }).join(' to ') + '.';
  }

  /* point at a wire and it lights up everywhere on that sheet; a tap pins it */
  function liveSheet(svg, onWire) {
    var hot = null, pinned = null, layer = $('.sx', svg);
    function set(num) {
      num = num || pinned;
      if (num === hot) return;
      $$('.is-hot', svg).forEach(function (n) { n.classList.remove('is-hot'); });
      hot = num;
      layer.classList.toggle('has-hot', !!num);
      if (num) $$('[data-net="' + num + '"]', svg).forEach(function (n) { n.classList.add('is-hot'); });
      if (onWire) onWire(num ? SX.wire(+num) : null);
    }
    function netOf(e) { var g = e.target.closest ? e.target.closest('[data-net]') : null; return g ? g.getAttribute('data-net') : null; }
    svg.addEventListener('pointerover', function (e) { if (e.pointerType === 'mouse') set(netOf(e)); });
    svg.addEventListener('pointerleave', function () { set(null); });
    return {
      tap: function (e) { var n = netOf(e); pinned = n && n !== pinned ? n : null; hot = undefined; set(pinned); },
      pin: function (num) { pinned = num ? String(num) : null; hot = undefined; set(pinned); }
    };
  }

  /* mark where a followed wire lands: one pin, or a whole part when the key ends in a colon */
  function mark(layer, key) {
    if (!key) return;
    var target = key.slice(-1) === ':' ? $('.sx-dev[data-tag="' + key.slice(0, -1) + '"] .sx-box', layer) : $('.sx-pin[data-pin="' + key + '"]', layer);
    if (!target || !target.getBBox) return;
    var b = target.getBBox(), pad = key.slice(-1) === ':' ? 5 : 3.5;
    var r = svgEl('rect', { 'class': 'sx-mark', x: b.x - pad, y: b.y - pad, width: b.width + pad * 2, height: b.height + pad * 2, rx: 3 });
    layer.appendChild(r);
    setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 2600);
  }

  /* full screen: the drawing's own view box is the camera. Wheel or pinch zooms, drag pans. */
  function camera(svg) {
    var W = SX.width, H = SX.height, vb = { x: 0, y: 0, w: W, h: H }, pts = {}, drag = null, moved = false, gap = 0, whole = true, opened = false;
    function shape() { var r = svg.getBoundingClientRect(); var a = r.width ? r.height / r.width : H / W; return { a: a, fit: Math.max(W, H / a), r: r }; }
    function apply() {
      var s = shape();
      /* a tall box, such as a phone held upright, opens on the left of the sheet at a size that can be read; Fit shows it all */
      if (!opened && s.r.width) { opened = true; if (whole && s.a > 1.1) { whole = false; vb.w = H / s.a; vb.x = 0; vb.y = 0; } }
      vb.w = whole ? s.fit : Math.min(s.fit, Math.max(W / 14, vb.w)); vb.h = vb.w * s.a;
      vb.x = vb.w >= W ? (W - vb.w) / 2 : Math.min(W - vb.w, Math.max(0, vb.x));
      vb.y = vb.h >= H ? (H - vb.h) / 2 : Math.min(H - vb.h, Math.max(0, vb.y));
      svg.setAttribute('viewBox', vb.x.toFixed(2) + ' ' + vb.y.toFixed(2) + ' ' + vb.w.toFixed(2) + ' ' + vb.h.toFixed(2));
    }
    function zoomAt(f, fx, fy) {
      var s = shape(), px = vb.x + fx * vb.w, py = vb.y + fy * vb.h;
      var w = Math.min(s.fit, Math.max(W / 14, vb.w * f));
      vb.x = px - fx * w; vb.y = py - fy * w * s.a; vb.w = w;
      whole = w >= s.fit - 0.5;                     /* zoomed all the way out: stay fitted if the box changes size */
      apply();
    }
    function frac(x, y) { var r = svg.getBoundingClientRect(); return { fx: (x - r.left) / r.width, fy: (y - r.top) / r.height, r: r }; }
    function two() { var k = Object.keys(pts); return k.length > 1 ? [pts[k[0]], pts[k[1]]] : null; }

    svg.addEventListener('wheel', function (e) {
      e.preventDefault();
      var p = frac(e.clientX, e.clientY);
      zoomAt(Math.exp((e.deltaMode ? e.deltaY * 30 : e.deltaY) * 0.0016), p.fx, p.fy);
    }, { passive: false });
    svg.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var t = two();
      if (t) gap = Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y);
      else { drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; moved = false; }
    });
    svg.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var t = two(), r = svg.getBoundingClientRect();
      if (t) {
        var d = Math.hypot(t[0].x - t[1].x, t[0].y - t[1].y), p = frac((t[0].x + t[1].x) / 2, (t[0].y + t[1].y) / 2);
        if (gap > 0 && d > 0) zoomAt(gap / d, p.fx, p.fy);
        gap = d; moved = true;
        return;
      }
      if (!drag || drag.id !== e.pointerId) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!moved) { moved = true; svg.classList.add('is-drag'); try { svg.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ } }
      vb.x -= dx / r.width * vb.w; vb.y -= dy / r.height * vb.h;
      drag.x = e.clientX; drag.y = e.clientY;
      apply();
    });
    function up(e) {
      delete pts[e.pointerId];
      if (drag && drag.id === e.pointerId) drag = null;
      svg.classList.remove('is-drag');
      gap = 0;
    }
    svg.addEventListener('pointerup', up);
    svg.addEventListener('pointercancel', up);
    svg.addEventListener('dblclick', function (e) { var p = frac(e.clientX, e.clientY); zoomAt(0.5, p.fx, p.fy); });
    /* the box the drawing sits in changes size with the window and with the caption under it */
    if (window.ResizeObserver) new ResizeObserver(function () { if (svg.isConnected) apply(); }).observe(svg);
    else window.addEventListener('resize', function () { if (svg.isConnected) apply(); });
    apply();                                        /* starts with the whole sheet in view */
    return {
      zoom: function (f) { zoomAt(f, 0.5, 0.5); },
      fit: function () { whole = true; apply(); },
      dragged: function () { var m = moved; moved = false; return m; },
      /* bring a spot on the sheet to the middle of the view, zoomed in enough to read */
      show: function (x, y) { var s = shape(); whole = false; vb.w = Math.min(s.fit, 760); vb.x = x - vb.w / 2; vb.y = y - vb.w * s.a / 2; apply(); }
    };
  }

  var sheetApi = null;

  function initSheets(page) {
    var host = $('[data-sheets]', page);
    if (!host || !SX) return;
    var listHost = $('[data-sheet-list]', host);
    var titleEl = $('[data-sheet-title]', host);
    var countEl = $('[data-sheet-count]', host);
    var stage = $('[data-sheet-stage]', host);
    var svg = $('[data-sheet-svg]', host);
    var layer = $('[data-sheet-live]', host);
    var noteEl = $('[data-sheet-note]', host);
    var zoomBtn = $('[data-sheet-zoom]', host);
    var flipBtn = $('[data-sheet-flip]', host);
    var inner = el('div', { class: 'sheets__list-inner' });
    var buttons = {};
    var current = 'E03';

    $$('[data-sx-count]', page).forEach(function (n) { n.textContent = SX.counts[n.getAttribute('data-sx-count')]; });

    [['E', 'schematic sheets'], ['W', 'wiring diagrams']].forEach(function (g) {
      var items = SHEETS.filter(function (s) { return s.id.charAt(0) === g[0]; });
      inner.appendChild(el('div', { class: 'sheets__group', text: g[1] + ' · ' + items.length }));
      items.forEach(function (s) {
        var b = el('button', {
          type: 'button', class: 'sheet-item' + (g[0] === 'W' ? ' sheet-item--w' : ''),
          'data-id': s.id, 'aria-current': s.id === current ? 'true' : 'false', tabindex: s.id === current ? '0' : '-1'
        }, [el('b', { text: s.id }), el('span', { text: s.label })]);
        buttons[s.id] = b;
        inner.appendChild(b);
      });
    });
    listHost.setAttribute('role', 'group');
    listHost.appendChild(inner);

    function reveal(b) {
      var sc = getComputedStyle(inner).position === 'absolute' ? inner : listHost;
      var br = b.getBoundingClientRect(), sr = sc.getBoundingClientRect();
      if (br.top < sr.top + 30) sc.scrollTop -= (sr.top + 30 - br.top);
      else if (br.bottom > sr.bottom - 6) sc.scrollTop += (br.bottom - sr.bottom + 6);
    }

    var live = liveSheet(svg, function (w) { noteEl.textContent = w ? wireLine(w, BY_ID[current].id) : BY_ID[current].note; });

    function select(id, opts) {
      var s = BY_ID[id];
      if (!s) return;
      opts = opts || {};
      var old = buttons[current];
      if (old) { old.setAttribute('aria-current', 'false'); old.tabIndex = -1; }
      current = id;
      var b = buttons[id];
      b.setAttribute('aria-current', 'true');
      b.tabIndex = 0;
      if (opts.focus) b.focus({ preventScroll: true });
      reveal(b);
      titleEl.textContent = sheetTitle(s);
      countEl.textContent = 'sheet ' + s.n + ' of ' + SHEETS.length;
      noteEl.textContent = s.note;
      layer.innerHTML = SX.svg(id);
      svg.setAttribute('aria-label', s.alt);
      var t = twin(s);
      flipBtn.hidden = !t;
      if (t) $('span', flipBtn).textContent = s.kind === 'E' ? 'Wiring view' : 'Schematic view';
      live.pin(opts.wire || null);
      mark(layer, opts.mark);
    }

    /* magnifier: a round lens that follows a mouse pointer and redraws the sheet under it, larger */
    var loupe = $('[data-sheet-loupe]', host);
    var lens = $('svg', loupe);
    var ZOOM = 2.6;
    stage.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse') return;
      var r = stage.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top, size = loupe.offsetWidth, k = SX.width / r.width, w = size * k / ZOOM;
      lens.setAttribute('viewBox', (x * k - w / 2).toFixed(1) + ' ' + (y * k - w / 2).toFixed(1) + ' ' + w.toFixed(1) + ' ' + w.toFixed(1));
      loupe.style.transform = 'translate(' + (x - size / 2) + 'px,' + (y - size / 2) + 'px)';
      stage.classList.add('is-loupe');
    });
    stage.addEventListener('pointerleave', function () { stage.classList.remove('is-loupe'); });

    function step(d, opts) {
      var i = BY_ID[current].n - 1;
      select(SHEETS[(i + d + SHEETS.length) % SHEETS.length].id, opts);
    }

    /* ----- full screen ----- */
    var big = null;            /* what the open full-screen view needs: { svg, cam, live } */
    var landing = null;        /* a pin to mark on the next sheet that opens full screen */

    function tools() {
      var bar = el('div', { class: 'sx-tools' });
      [['out', '−', 'Zoom out'], ['in', '+', 'Zoom in'], ['fit', 'Fit', 'Fit the sheet to the window'], ['flip', '', '']].forEach(function (t) {
        bar.appendChild(el('button', { type: 'button', class: 'btn btn--sm', 'data-sx-tool': t[0], 'aria-label': t[2] || null, text: t[1] }));
      });
      return bar;
    }
    function renderBig(node, s) {
      var cap = $('[data-lightbox-cap]');
      node.innerHTML = '<svg class="sx-svg sx-svg--big" viewBox="' + SX.viewBox + '" role="img"><g class="sx">' + SX.svg(s.id) + '</g></svg>';
      var bsvg = $('svg', node), blayer = $('.sx', bsvg);
      bsvg.setAttribute('aria-label', s.alt);
      var bar = tools(), flip = $('[data-sx-tool="flip"]', bar), t = twin(s);
      flip.hidden = !t;
      if (t) flip.textContent = s.kind === 'E' ? 'Wiring view' : 'Schematic view';
      node.appendChild(bar);
      big = { svg: bsvg, cam: camera(bsvg), live: liveSheet(bsvg, function (w) { cap.textContent = w ? wireLine(w, s.id) : s.note; }), sheet: s };
      if (landing) {
        var key = landing;
        landing = null;
        mark(blayer, key);
        var target = key.slice(-1) === ':' ? $('.sx-dev[data-tag="' + key.slice(0, -1) + '"] .sx-box', bsvg) : $('.sx-pin[data-pin="' + key + '"]', bsvg);
        if (target && target.getBBox && big.cam) { var bb = target.getBBox(); big.cam.show(bb.x + bb.width / 2, bb.y + bb.height / 2); }
      }
      bsvg.addEventListener('click', function (e) {
        if (big.cam.dragged()) return;
        var go = e.target.closest('[data-go]');
        if (go) { openBig(go.getAttribute('data-go'), go.getAttribute('data-to')); return; }
        big.live.tap(e);
      });
      bar.addEventListener('click', function (e) {
        var b = e.target.closest('[data-sx-tool]');
        if (!b) return;
        var k = b.getAttribute('data-sx-tool');
        if (k === 'in') big.cam.zoom(0.6);
        else if (k === 'out') big.cam.zoom(1 / 0.6);
        else if (k === 'fit') big.cam.fit();
        else if (k === 'flip' && t) openBig(t.id, null);
      });
    }
    function items() {
      return SHEETS.map(function (s) {
        return { title: sheetTitle(s), cap: s.note, alt: s.alt, sheet: s.id, render: function (node) { renderBig(node, s); } };
      });
    }
    function openBig(id, key) {
      var s = BY_ID[id];
      if (!s) return;
      landing = key || null;
      if (WC.lightbox.isOpen()) WC.lightbox.show(s.n - 1);
      else WC.lightbox.open(items(), s.n - 1, zoomBtn);
    }
    /* stepping inside the full-screen view keeps the browser on the same sheet */
    WC.on('lightbox', function (it) { if (it && it.sheet && it.sheet !== current) select(it.sheet); });
    document.addEventListener('keydown', function (e) {
      if (!big || !WC.lightbox.isOpen() || !big.svg.isConnected || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '+' || e.key === '=') { e.preventDefault(); big.cam.zoom(0.6); }
      else if (e.key === '-' || e.key === '_') { e.preventDefault(); big.cam.zoom(1 / 0.6); }
      else if (e.key === '0') { e.preventDefault(); big.cam.fit(); }
    });

    inner.addEventListener('click', function (e) {
      var b = e.target.closest('.sheet-item');
      if (b) select(b.getAttribute('data-id'));
    });
    inner.addEventListener('keydown', function (e) {
      var k = e.key;
      if (k === 'ArrowDown' || k === 'ArrowUp') { e.preventDefault(); step(k === 'ArrowDown' ? 1 : -1, { focus: true }); }
      else if (k === 'Home') { e.preventDefault(); select(SHEETS[0].id, { focus: true }); }
      else if (k === 'End') { e.preventDefault(); select(SHEETS[SHEETS.length - 1].id, { focus: true }); }
    });
    $('[data-sheet-prev]', host).addEventListener('click', function () { step(-1); });
    $('[data-sheet-next]', host).addEventListener('click', function () { step(1); });
    flipBtn.addEventListener('click', function () { var t = twin(BY_ID[current]); if (t) select(t.id); });
    zoomBtn.addEventListener('click', function () { openBig(current, null); });
    /* a finger gets no magnifier and the text is too small to hit, so a tap anywhere opens the full-screen view */
    var byTouch = false;
    stage.addEventListener('pointerdown', function (e) { byTouch = e.pointerType === 'touch'; });
    stage.addEventListener('click', function (e) {
      if (!byTouch) {
        var go = e.target.closest('[data-go]');
        if (go) { select(go.getAttribute('data-go'), { mark: go.getAttribute('data-to') }); return; }
        if (e.target.closest('[data-net]')) { live.tap(e); return; }
      }
      openBig(current, null);
    });

    select(current);
    sheetApi = { select: select };

    /* anything on the page can send the viewer to a sheet: <button data-sheet-goto="E06" data-sheet-mark="VC1:"> */
    page.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sheet-goto]');
      if (!b) return;
      select(b.getAttribute('data-sheet-goto'), { mark: b.getAttribute('data-sheet-mark') });
      WC.go('#electrical-schematics');
    });

    /* the family list in the reading guide is the legend from sheet E00 */
    var fam = $('[data-families]', page);
    if (fam) {
      fam.textContent = '';
      SX.legend.forEach(function (k) { fam.appendChild(el('li', {}, [el('b', { text: k.pre.join(' ') }), document.createTextNode(lowerFirst(k.name))])); });
    }
  }

  /* ---------- anatomy of one device ---------- */

  function initAnatomy(page) {
    var svg = $('.anatomy__svg', page);
    var list = $('[data-anatomy]', page);
    if (!svg || !list) return;
    var pinned = '';

    function show(n) {
      n = n || '';
      svg.classList.toggle('has-focus', !!n);
      $$('[data-an]', svg).forEach(function (g) { g.classList.toggle('is-on', !!n && g.getAttribute('data-an') === n); });
      $$('li[data-an]', list).forEach(function (li) { li.classList.toggle('is-on', !!n && li.getAttribute('data-an') === n); });
    }
    function over(e) {
      var t = e.target.closest('[data-an]');
      show(t ? t.getAttribute('data-an') : pinned);
    }
    function out() { show(pinned); }
    function pin(e) {
      var t = e.target.closest('[data-an]');
      if (!t) return;
      var n = t.getAttribute('data-an');
      pinned = pinned === n ? '' : n;
      show(pinned);
    }
    [svg, list].forEach(function (h) {
      h.addEventListener('pointerover', over);
      h.addEventListener('pointerleave', out);
      h.addEventListener('focusin', over);
      h.addEventListener('focusout', out);
      h.addEventListener('click', pin);
    });
    list.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pin(e); }
    });
  }

  /* ---------- wire number decoder ---------- */

  function read(html) { return '<span class="decoder__read">' + html + '</span>'; }

  function initWire(page) {
    var host = $('[data-wire-decoder]', page);
    if (!host || !SX) return;
    var input = $('[data-wire-input]', host);
    var out = $('[data-wire-out]', host);
    var open = $('[data-wire-open]', host);
    var target = null, wire = null;
    var span = 'E' + (SX.firstCircuit < 10 ? '0' : '') + SX.firstCircuit + ' to E' + (SX.lastCircuit < 10 ? '0' : '') + SX.lastCircuit;

    function decode() {
      var raw = input.value.replace(/\D/g, '').slice(0, 5);
      if (raw !== input.value) input.value = raw;
      target = null; wire = null;
      var html;
      if (raw.length < 4) {
        html = read('Wire numbers have four or five digits: the sheet first, then a three digit count.');
      } else {
        var sheetNo = parseInt(raw.slice(0, raw.length - 3), 10);
        var seq = parseInt(raw.slice(-3), 10);
        var id = 'E' + (sheetNo < 10 ? '0' : '') + sheetNo;
        var s = BY_ID[id];
        var digits = '<span class="decoder__digits"><b class="tok-v">' + esc(raw.slice(0, raw.length - 3)) + '</b><b class="tok-n">' + esc(raw.slice(-3)) + '</b></span>';
        wire = SX.wire(parseInt(raw, 10));
        if (wire) {
          /* open the sheet the number names when the wire is drawn there, otherwise the sheet of its first end */
          target = wire.ends.some(function (e) { return e.sheet === id; }) ? s : (BY_ID[wire.ends[0].sheet] || s);
          html = digits + read('Sheet <strong>' + id + '</strong>, ' + esc(s.title) + '. Wire <strong>' + seq + '</strong> on that sheet.' +
            '<span class="decoder__sub">' + esc(wire.ends.map(function (e) { return endText(e, id); }).join(' to ')) + ' · ' + esc(wire.clsName) + '</span>');
        } else if (s && s.kind === 'E') {
          html = digits + read('Sheet <strong>' + id + '</strong> is ' + esc(lowerFirst(s.title)) + ', but it has no wire <strong>' + seq + '</strong>. The example set is small.');
        } else if (s) {
          html = digits + read('<strong>' + id + '</strong> is the ' + esc(lowerFirst(s.title)) + '. Wires are numbered from the circuit sheets, ' + span + '.');
        } else {
          html = digits + read('There is no sheet <strong>' + esc(id) + '</strong> in this set. Wires are numbered from the circuit sheets, ' + span + '.');
        }
      }
      input.setAttribute('aria-invalid', target ? 'false' : 'true');
      out.innerHTML = html;
      open.hidden = !target;
      if (target) $('span', open).textContent = 'Show wire ' + wire.num + ' on sheet ' + target.id;
    }

    input.addEventListener('input', decode);
    host.addEventListener('click', function (e) {
      var ex = e.target.closest('[data-wire-example]');
      if (ex) { input.value = ex.getAttribute('data-wire-example'); decode(); }
    });
    open.addEventListener('click', function () {
      if (!target || !sheetApi) return;
      sheetApi.select(target.id, { wire: wire.num });
      WC.go('#electrical-schematics');
    });
    decode();
  }

  /* ---------- destination decoder and zone grid ---------- */

  var ROWS = 'ABCDEFGH';
  var COLS = 12;

  function initRef(page) {
    var host = $('[data-ref-decoder]', page);
    if (!host) return;
    var input = $('[data-ref-input]', host);
    var out = $('[data-ref-out]', host);
    var grid = $('[data-zonegrid]', host);
    var open = $('[data-ref-open]', host);
    var cells = {}, colText = [], rowText = [], found = null;

    for (var c = 0; c < COLS; c++) {
      colText[c] = svgEl('text', { x: 12 + c * 10 + 5, y: 8 }, String(c + 1));
      grid.appendChild(colText[c]);
    }
    for (var r = 0; r < ROWS.length; r++) {
      rowText[r] = svgEl('text', { x: 6, y: 12 + r * 10 + 7 }, ROWS.charAt(r));
      grid.appendChild(rowText[r]);
      for (var c2 = 0; c2 < COLS; c2++) {
        var cell = svgEl('rect', { x: 12 + c2 * 10, y: 12 + r * 10, width: 10, height: 10 });
        cells[ROWS.charAt(r) + (c2 + 1)] = cell;
        grid.appendChild(cell);
      }
    }
    var lit = [];
    function light(zone) {
      lit.forEach(function (n) { n.classList.remove('on'); });
      lit = [];
      if (!zone || !cells[zone]) return;
      var row = ROWS.indexOf(zone.charAt(0)), col = parseInt(zone.slice(1), 10) - 1;
      lit = [cells[zone], rowText[row], colText[col]];
      lit.forEach(function (n) { n.classList.add('on'); });
      grid.appendChild(cells[zone]);          /* paint the lit cell last so its border is not covered */
    }

    var RE = /^\s*([A-Za-z0-9+\-_.\/]+)\s*:\s*([A-Za-z0-9+\-_.\/']+)\s*(?:\(\s*([EeWw])\s*(\d{1,2})\s*\/\s*([A-Za-z])\s*(\d{1,2})\s*\))?\s*$/;

    function decode() {
      var m = RE.exec(input.value);
      found = null;
      if (!m) {
        input.setAttribute('aria-invalid', 'true');
        out.innerHTML = read('The pattern is <strong>TAG:PIN (sheet/zone)</strong>, for example DO1:Q5 (E04/B8).');
        light(null);
        if (open) open.hidden = true;
        return;
      }
      var tag = m[1].toUpperCase(), pin = m[2].toUpperCase();
      var real = SX ? SX.where(tag + ':' + pin) : null;
      var html = 'Device <strong>' + esc(tag) + '</strong>, pin <strong>' + esc(pin) + '</strong>.<br>';
      var ok = true;
      if (m[3]) {
        var id = m[3].toUpperCase() + (m[4].length < 2 ? '0' : '') + m[4];
        var zone = m[5].toUpperCase() + parseInt(m[6], 10);
        var s = BY_ID[id];
        if (!s) { html += 'There is no sheet <strong>' + esc(id) + '</strong> in this set.'; light(null); ok = false; }
        else if (!cells[zone]) { html += 'Sheet <strong>' + id + '</strong>. Zones run from A1 to H12, so <strong>' + esc(zone) + '</strong> is off the sheet.'; light(null); ok = false; }
        else { html += 'Sheet <strong>' + id + '</strong>, zone <strong>' + zone + '</strong>.<span class="decoder__sub">' + id + ' · ' + esc(s.title) + '</span>'; light(zone); }
      } else {
        html += 'No sheet in brackets, so the other end is on the same sheet.';
        light(real ? real.zone : null);
      }
      if (real) {
        found = real;
        html += '<span class="decoder__sub">In the example set, ' + esc(real.key) + ' is the ' + esc(plain(real.desc)) + ', at ' + real.sheet + '/' + real.zone + '.</span>';
      }
      if (open) open.hidden = !found;
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      out.innerHTML = read(html);
    }
    input.addEventListener('input', decode);
    if (open) open.addEventListener('click', function () {
      if (!found || !sheetApi) return;
      sheetApi.select(found.sheet, { mark: found.key });
      WC.go('#electrical-schematics');
    });
    decode();
  }

  /* ---------- EMC scan plan ---------- */

  var GLYPH = {
    biconical: {
      horizontal: '<path class="emc-el emc-el--thin" d="M-3 0L-24 -6V6ZM3 0L24 -6V6Z"/><circle r="3"/>',
      vertical: '<circle class="emc-cone" r="9"/><circle r="3"/>'
    },
    logperiodic: {
      horizontal: '<path class="emc-el emc-el--thin" d="M0 12V-14M-20 10H20M-16 4H16M-12 -2H12M-9 -7H9M-6 -11H6M-4 -14H4"/>',
      vertical: '<path class="emc-el emc-el--thin" d="M0 12V-14"/><circle cy="10" r="2.4"/><circle cy="4" r="2.2"/><circle cy="-2" r="2"/><circle cy="-7" r="1.8"/><circle cy="-11" r="1.6"/><circle cy="-14" r="1.4"/>'
    }
  };
  var FACE_ANGLE = { front: 0, right: -90, rear: 180, left: 90 };
  var FACES = ['front', 'right', 'rear', 'left'];
  var KIND_NOTE = {
    biconical: 'The biconical antenna takes the low end of the span.',
    logperiodic: 'The log-periodic antenna takes over for the upper part of the span.'
  };

  function initEmc(page) {
    var host = $('[data-emc]', page);
    if (!host) return;
    var ant = $('[data-emc-ant]', host);
    var glyph = $('[data-emc-glyph]', host);
    var dim = $('.emc-dim', host);
    var readout = $('[data-emc-readout]', host);
    var state = { face: 'front', pol: 'vertical', kind: 'biconical' };
    var angle = 0;

    function render() {
      var base = FACE_ANGLE[state.face];
      angle = base + Math.round((angle - base) / 360) * 360;       /* take the short way round */
      ant.style.transform = 'rotate(' + angle + 'deg)';
      dim.style.transform = 'rotate(' + (-angle) + 'deg)';
      glyph.innerHTML = GLYPH[state.kind][state.pol];
      ['face', 'pol', 'kind'].forEach(function (key) {
        $$('[data-emc-' + key + ']', host).forEach(function (b) {
          b.setAttribute('aria-pressed', b.getAttribute('data-emc-' + key) === state[key] ? 'true' : 'false');
        });
      });
      var pos = FACES.indexOf(state.face) * 2 + (state.pol === 'vertical' ? 1 : 2);
      readout.textContent = 'Position ' + pos + ' of 8. ' + state.face.charAt(0).toUpperCase() + state.face.slice(1) + ' face, ' + state.pol +
        ' polarisation: a 60 second background scan with the machine off, then the same scan with the machine running its high-activity cycle. ' + KIND_NOTE[state.kind];
    }
    host.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      ['face', 'pol', 'kind'].forEach(function (key) {
        var v = b.getAttribute('data-emc-' + key);
        if (v) state[key] = v;
      });
      render();
    });
    render();
  }

  /* ---------- controller trade study: a decision matrix with weights the reader sets ---------- */

  var TRADE = {
    /* every score here is invented for the example: 1 is poor, 5 is strong */
    criteria: [
      ['io', 'Covers the I/O without add-ons'],
      ['analog', 'Analog accuracy'],
      ['screen', 'Operator screen built in'],
      ['software', 'Little software to port'],
      ['cost', 'Low parts cost'],
      ['life', 'Industrial rating and years on sale']
    ],
    options: [
      { name: 'Single-board computer + I/O cards', note: 'a small Linux computer with stacked I/O cards', s: { io: 4, analog: 3, screen: 5, software: 5, cost: 4, life: 2 } },
      { name: 'Microcontroller PLC', note: 'a microcontroller in a DIN-rail case', s: { io: 3, analog: 2, screen: 2, software: 2, cost: 5, life: 3 } },
      { name: 'Compact PLC + expansion', note: 'a small PLC with plug-in modules', s: { io: 5, analog: 5, screen: 2, software: 3, cost: 2, life: 5 } },
      { name: 'Industrial PC on a DIN rail', note: 'a modular industrial computer', s: { io: 5, analog: 5, screen: 2, software: 4, cost: 1, life: 5 } }
    ],
    presets: {
      proto: { io: 3, analog: 2, screen: 4, software: 5, cost: 3, life: 1 },
      life: { io: 4, analog: 4, screen: 1, software: 1, cost: 4, life: 5 },
      cost: { io: 1, analog: 0, screen: 0, software: 0, cost: 5, life: 1 }
    }
  };

  function initTrade(page) {
    var host = $('[data-trade]', page);
    if (!host) return;
    var sliders = $('[data-trade-sliders]', host), rank = $('[data-trade-rank]', host), verdict = $('[data-trade-verdict]', host);
    var inputs = {}, outs = {}, rows = [];

    TRADE.criteria.forEach(function (c) {
      var id = 'trade-' + c[0];
      var input = el('input', { type: 'range', min: '0', max: '5', step: '1', id: id, 'data-trade-weight': c[0] });
      var out = el('output', { 'for': id, class: 'trade__w' });
      inputs[c[0]] = input; outs[c[0]] = out;
      sliders.appendChild(el('div', { class: 'trade__slider' }, [el('label', { 'for': id, text: c[1] }), input, out]));
    });
    TRADE.options.forEach(function (o) {
      var bar = el('i'), score = el('span', { class: 'trade__score' }), place = el('span', { class: 'trade__place' });
      var li = el('li', { class: 'trade__opt' }, [place, el('div', { class: 'trade__name' }, [el('b', { text: o.name }), el('small', { text: o.note })]), el('span', { class: 'trade__bar' }, [bar]), score]);
      rank.appendChild(li);
      rows.push({ o: o, li: li, bar: bar, score: score, place: place });
    });

    function update() {
      var sum = 0, w = {};
      TRADE.criteria.forEach(function (c) {
        w[c[0]] = +inputs[c[0]].value; sum += w[c[0]];
        outs[c[0]].textContent = ['off', 'low', 'some', 'medium', 'high', 'top'][w[c[0]]];
      });
      rows.forEach(function (r) {
        var t = 0;
        TRADE.criteria.forEach(function (c) { t += w[c[0]] * r.o.s[c[0]]; });
        r.pct = sum ? Math.round(t / (sum * 5) * 100) : 0;
      });
      var order = rows.slice().sort(function (a, b) { return b.pct - a.pct; });
      rows.forEach(function (r) {
        var place = 1;
        order.forEach(function (x) { if (x.pct > r.pct) place++; });
        r.bar.style.width = r.pct + '%';
        r.score.textContent = sum ? r.pct : '–';
        r.place.textContent = sum ? place : '–';
        r.li.classList.toggle('is-best', !!sum && place === 1);
      });
      if (!sum) verdict.textContent = 'Every weight is off. Give at least one of them some weight.';
      else if (order[0].pct === order[1].pct) verdict.textContent = order[0].o.name + ' and ' + lowerFirst(order[1].o.name) + ' are level at ' + order[0].pct + ' of 100. The weights do not separate them.';
      else verdict.textContent = 'With these weights, the ' + lowerFirst(order[0].o.name) + ' fits best: ' + order[0].pct + ' of 100, ' + (order[0].pct - order[1].pct) + ' ahead of the ' + lowerFirst(order[1].o.name) + '.';
      var match = '';
      Object.keys(TRADE.presets).forEach(function (k) {
        var same = true;
        TRADE.criteria.forEach(function (c) { if (TRADE.presets[k][c[0]] !== w[c[0]]) same = false; });
        if (same) match = k;
      });
      $$('[data-trade-preset]', host).forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-trade-preset') === match ? 'true' : 'false'); });
    }
    function preset(k) {
      TRADE.criteria.forEach(function (c) { inputs[c[0]].value = TRADE.presets[k][c[0]]; });
      update();
    }
    sliders.addEventListener('input', update);
    host.addEventListener('click', function (e) {
      var b = e.target.closest('[data-trade-preset]');
      if (b) preset(b.getAttribute('data-trade-preset'));
    });
    preset('proto');
  }

  WC.registerPage('electrical', function (page) {
    initSheets(page);
    initAnatomy(page);
    initWire(page);
    initRef(page);
    initEmc(page);
    initTrade(page);
  });
})();
