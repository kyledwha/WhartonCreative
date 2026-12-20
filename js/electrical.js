/* Wharton Creative · electrical.js
   Sheet browser for the schematic set, the two decoders, the device anatomy callouts
   and the EMC scan plan diagram. */
(function () {
  'use strict';
  var WC = window.WC;
  var $ = WC.$, $$ = WC.$$, el = WC.el, esc = WC.esc;

  /* ---------- the drawing set ---------- */

  var CIRCUITS = [
    ['02', 'AC power distribution', 'Where mains power comes in, how it is protected and how it is shared out. Everything after the transformer runs at 240 VAC.'],
    ['03', 'DC power supplies', 'The DC supplies and what each one feeds. Control voltage across the machine is 24 VDC.'],
    ['04', 'Safety circuit', 'E-stops, door interlock switches and the safety relays that act on them.'],
    ['05', 'Motion control: controller, X and Y1 axes', 'The four-axis motion controller, with the X and Y1 axes.'],
    ['06', 'Motion control: Y2 and Z axes, cables, Z brake', 'The Y2 and Z axes, the motion cables and the Z-axis brake.'],
    ['07', 'Conveyor and fieldbus I/O', 'Board transport, and the fieldbus I/O modules that tie sensors and actuators to the controller.'],
    ['08', 'Jetting system', 'The jetting system: the micro-dispensing unit and the valves around it.'],
    ['09', 'Pneumatic schematic', 'Compressed air: supply, valves and the devices they drive, tagged the same way as the electrical sheets.'],
    ['10', 'Network and indicators', 'Network devices and the indicator lights, stack light included.']
  ];

  var ALT_E = ': component boxes with pin rows, wire stubs and destination references inside a zoned border with a title block.';
  var ALT_W = ': the same components joined by continuous wires inside a zoned border with a title block.';
  var ALT_T = ': a dense table sheet inside a zoned border with a title block, softened so the entries cannot be read.';

  /* lower-case the first letter, unless the word is an acronym such as AC or DC */
  function lowerFirst(t) { return /^[A-Z][A-Z]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }

  var SHEETS = [];
  function add(id, title, note, extra) {
    var s = { id: id, n: SHEETS.length + 1, title: title, label: title, note: note, alt: 'Sheet ' + id + ', ' + title + ALT_E };
    if (extra) Object.keys(extra).forEach(function (k) { s[k] = extra[k]; });
    SHEETS.push(s);
  }
  add('E00', 'Cover sheet, index, notes and legend', 'The front page: sheet index, the symbol legend and the abbreviations used across the set. The general notes are softened here on purpose.',
    { alt: 'Sheet E00, the cover: project title, sheet index table, symbol legend, abbreviations and softened general notes inside a zoned border.' });
  add('E01', 'Master system schematic', 'The whole machine on one sheet. It is part of the set, but not of this browser.',
    { large: 'ARCH E', missing: 'E01 is drawn on a single ARCH E sheet, four feet wide. Shrunk to this window it would be a grey smudge, so it is left out.' });
  CIRCUITS.forEach(function (c) { add('E' + c[0], c[1], c[2]); });
  add('E11', 'Cable schedule and terminal plan', 'Every cable and terminal strip in one table. The table is softened here on purpose: the structure is the point, not the entries.',
    { alt: 'Sheet E11, cable schedule and terminal plan' + ALT_T });
  add('E12', 'Bill of materials (1 of 2)', 'The bill of materials, reconciled against the ERP export, with a status on every line. Softened here on purpose: part numbers stay in house.',
    { alt: 'Sheet E12, bill of materials part one' + ALT_T });
  add('E13', 'Bill of materials (2 of 2)', 'Second half of the bill of materials. Softened here on purpose: part numbers stay in house.',
    { alt: 'Sheet E13, bill of materials part two' + ALT_T });
  add('W01', 'System wiring diagram, all components connected', 'Every component and every wire in one continuous drawing. It is part of the set, but not of this browser.',
    { large: '24 in roll', missing: 'W01 connects every component on one 24 inch roll plot, far wider than any screen. It is left out here.' });
  CIRCUITS.forEach(function (c) {
    add('W' + c[0], 'Wiring diagram, ' + lowerFirst(c[1]),
      'Wiring view of sheet E' + c[0] + ': the same nets drawn as continuous wires. A dot is a junction, and the wire numbers match the schematic sheet.',
      { label: c[1], alt: 'Sheet W' + c[0] + ', wiring diagram for ' + lowerFirst(c[1]) + ALT_W });
  });

  var BY_ID = {};
  SHEETS.forEach(function (s) { BY_ID[s.id] = s; });
  function src(s) { return 'assets/schematics/' + s.id + '.png'; }

  var sheetApi = null;

  function initSheets(page) {
    var host = $('[data-sheets]', page);
    if (!host) return;
    var listHost = $('[data-sheet-list]', host);
    var titleEl = $('[data-sheet-title]', host);
    var countEl = $('[data-sheet-count]', host);
    var img = $('[data-sheet-img]', host);
    var stage = $('[data-sheet-stage]', host);
    var missing = $('[data-sheet-missing]', host);
    var noteEl = $('[data-sheet-note]', host);
    var zoomBtn = $('[data-sheet-zoom]', host);
    var inner = el('div', { class: 'sheets__list-inner' });
    var buttons = {};
    var current = 'E05';

    [['E', 'schematic sheets'], ['W', 'wiring diagrams']].forEach(function (g) {
      var items = SHEETS.filter(function (s) { return s.id.charAt(0) === g[0]; });
      inner.appendChild(el('div', { class: 'sheets__group', text: g[1] + ' · ' + items.length }));
      items.forEach(function (s) {
        var b = el('button', {
          type: 'button',
          class: 'sheet-item' + (g[0] === 'W' ? ' sheet-item--w' : '') + (s.large ? ' is-large' : ''),
          'data-id': s.id, 'aria-current': s.id === current ? 'true' : 'false', tabindex: s.id === current ? '0' : '-1'
        }, [el('b', { text: s.id }), el('span', { text: s.label + (s.large ? ' · ' + s.large : '') })]);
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
      titleEl.textContent = 'UMX-232-' + s.id + ' · ' + s.title;
      countEl.textContent = 'sheet ' + s.n + ' of ' + SHEETS.length;
      noteEl.textContent = s.note;
      if (s.large) {
        img.hidden = true;
        missing.hidden = false;
        missing.textContent = s.missing;
        stage.disabled = true;
        zoomBtn.disabled = true;
        stage.classList.remove('is-loading');
        stage.classList.remove('is-loupe');
      } else {
        missing.hidden = true;
        img.hidden = false;
        stage.disabled = false;
        zoomBtn.disabled = false;
        if (img.getAttribute('src') !== src(s)) {
          stage.classList.add('is-loading');
          img.src = src(s);
        }
        img.alt = s.alt;
      }
    }
    img.addEventListener('load', function () { stage.classList.remove('is-loading'); });

    /* magnifier: a round lens that follows a mouse pointer over the sheet */
    var loupe = $('[data-sheet-loupe]', host);
    var ZOOM = 2.6;
    function lens(e) {
      if (!loupe || e.pointerType !== 'mouse' || BY_ID[current].large) return;
      var r = stage.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var half = loupe.offsetWidth / 2;
      loupe.style.backgroundImage = 'url("' + src(BY_ID[current]) + '")';
      loupe.style.backgroundSize = (r.width * ZOOM) + 'px ' + (r.height * ZOOM) + 'px';
      loupe.style.backgroundPosition = (half - x * ZOOM) + 'px ' + (half - y * ZOOM) + 'px';
      loupe.style.transform = 'translate(' + (x - half) + 'px,' + (y - half) + 'px)';
      stage.classList.add('is-loupe');
    }
    stage.addEventListener('pointermove', lens);
    stage.addEventListener('pointerleave', function () { stage.classList.remove('is-loupe'); });
    img.addEventListener('error', function () { stage.classList.remove('is-loading'); });

    function step(d, opts) {
      var i = BY_ID[current].n - 1;
      select(SHEETS[(i + d + SHEETS.length) % SHEETS.length].id, opts);
    }

    function zoom() {
      if (BY_ID[current].large) return;
      var shown = SHEETS.filter(function (s) { return !s.large; });
      var index = 0;
      var items = shown.map(function (s, i) {
        if (s.id === current) index = i;
        return { src: src(s), title: 'UMX-232-' + s.id + ' · ' + s.title, cap: s.note, alt: s.alt, sheet: s.id };
      });
      WC.lightbox.open(items, index, stage);
    }
    /* stepping inside the lightbox keeps the browser on the same sheet */
    WC.on('lightbox', function (it) { if (it && it.sheet && it.sheet !== current) select(it.sheet); });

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
    stage.addEventListener('click', zoom);
    zoomBtn.addEventListener('click', zoom);

    select(current);
    sheetApi = { select: select };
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
    if (!host) return;
    var input = $('[data-wire-input]', host);
    var out = $('[data-wire-out]', host);
    var open = $('[data-wire-open]', host);
    var target = null;

    function decode() {
      var raw = input.value.replace(/\D/g, '').slice(0, 5);
      if (raw !== input.value) input.value = raw;
      target = null;
      var html;
      if (raw.length < 4) {
        html = read('Wire numbers have four or five digits: the sheet first, then a three digit count.');
      } else {
        var sheetNo = parseInt(raw.slice(0, raw.length - 3), 10);
        var seq = parseInt(raw.slice(-3), 10);
        var id = 'E' + (sheetNo < 10 ? '0' : '') + sheetNo;
        var s = BY_ID[id];
        var digits = '<span class="decoder__digits"><b class="tok-v">' + esc(raw.slice(0, raw.length - 3)) + '</b><b class="tok-n">' + esc(raw.slice(-3)) + '</b></span>';
        if (s && sheetNo >= 2 && sheetNo <= 10) {
          target = s;
          html = digits + read('Sheet <strong>' + id + '</strong>, ' + esc(s.title) + '. Wire <strong>' + seq + '</strong> on that sheet.');
        } else if (s) {
          html = digits + read('<strong>' + id + '</strong> is the ' + esc(lowerFirst(s.title)) + '. Wires are numbered from the circuit sheets, E02 to E10.');
        } else {
          html = digits + read('There is no sheet <strong>' + esc(id) + '</strong> in this set. Wires are numbered from the circuit sheets, E02 to E10.');
        }
      }
      input.setAttribute('aria-invalid', target ? 'false' : 'true');
      out.innerHTML = html;
      open.hidden = !target;
      if (target) $('span', open).textContent = 'Open sheet ' + target.id;
    }

    input.addEventListener('input', decode);
    host.addEventListener('click', function (e) {
      var ex = e.target.closest('[data-wire-example]');
      if (ex) { input.value = ex.getAttribute('data-wire-example'); decode(); }
    });
    open.addEventListener('click', function () {
      if (!target || !sheetApi) return;
      sheetApi.select(target.id);
      WC.go('#electrical-schematics');
    });
    decode();
  }

  /* ---------- destination decoder and zone grid ---------- */

  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(tag, attrs, text) {
    var n = document.createElementNS(NS, tag);
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text !== undefined) n.textContent = text;
    return n;
  }
  var ROWS = 'ABCDEFGH';
  var COLS = 12;

  function initRef(page) {
    var host = $('[data-ref-decoder]', page);
    if (!host) return;
    var input = $('[data-ref-input]', host);
    var out = $('[data-ref-out]', host);
    var grid = $('[data-zonegrid]', host);
    var cells = {}, colText = [], rowText = [];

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

    var RE = /^\s*([A-Za-z0-9+\-_.\/]+)\s*:\s*([A-Za-z0-9+\-_.\/]+)\s*(?:\(\s*([EeWw])\s*(\d{1,2})\s*\/\s*([A-Za-z])\s*(\d{1,2})\s*\))?\s*$/;

    function decode() {
      var m = RE.exec(input.value);
      if (!m) {
        input.setAttribute('aria-invalid', 'true');
        out.innerHTML = read('The pattern is <strong>TAG:PIN (sheet/zone)</strong>, for example SR1:13 (E04/B2).');
        light(null);
        return;
      }
      var tag = m[1].toUpperCase(), pin = m[2].toUpperCase();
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
        light(null);
      }
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      out.innerHTML = read(html);
    }
    input.addEventListener('input', decode);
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

  WC.registerPage('electrical', function (page) {
    initSheets(page);
    initAnatomy(page);
    initWire(page);
    initRef(page);
    initEmc(page);
  });
})();
