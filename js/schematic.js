/* Wharton Creative · schematic.js
   Draws a schematic set from a parts and wire list (js/data/example-cell.js).
   One model, two views of every circuit sheet:
     E sheets  each pin with a stub, its wire number and where the wire goes
     W sheets  the same wires routed as continuous lines between the same boxes
   plus a cover sheet, a terminal plan and a bill of materials, all from the same list.
   It returns SVG markup as text, so it runs the same in a browser and in a test script. */
(function (root) {
  'use strict';

  var model = root.WC_EXAMPLE_CELL;
  if (!model) return;

  /* ---------- sheet geometry, in drawing units ---------- */

  var SW = 1800, SH = 1200;
  var FX = 40, FY = 40, FW = 1720, FH = 1120;       /* inner frame */
  var ZCOLS = 12, ZROWS = 'ABCDEFGH';
  var BOXW = 140, COLX = [194, 618, 1042];
  var PITCH = 18, HEAD = 48, FIRST = 61, FOOT = 11, GAP = 30, TOP = 100, MAXY = 1140;
  var STUB = 30;
  var PX = 1340, PW = 420;                          /* right-hand panel: revisions, notes, title block */
  var TBY = 1006;                                   /* top of the title block */
  /* wiring view: where tracks may run inside each channel between the columns */
  var CH = [[58, 132], [396, 556], [820, 980], [1244, 1318]];
  var TRACK = 8;

  var KIND = {
    connector: 'Connector, inlet, outlet',
    'switch': 'Switch, pushbutton, E-stop',
    breaker: 'Circuit breaker',
    filter: 'Line filter',
    protect: 'Fuse, surge protector',
    terminal: 'Terminal, distribution',
    supply: 'Power supply',
    relay: 'Relay, contactor, safety relay',
    plc: 'Controller, I/O module',
    drive: 'Drive, motor controller',
    motor: 'Motor, fan',
    sensor: 'Sensor, switch on the machine',
    valve: 'Solenoid valve, regulator',
    module: 'Electronic module',
    resistor: 'Resistor',
    heater: 'Heater',
    brake: 'Brake',
    light: 'Light, stack light'
  };

  var GLYPH = {
    relay: '<circle cx="14" cy="7" r="6"/>',
    'switch': '<path d="M2 11H8L17 4M17 11H22"/>',
    breaker: '<path d="M2 11H7M17 11H22M7 11Q12 0 17 11"/>',
    connector: '<path d="M6 3L11 7L6 11M12 3L17 7L12 11"/>',
    terminal: '<circle cx="12" cy="7" r="3"/><path d="M2 7H9M15 7H22"/>',
    supply: '<path d="M3 2H21V12H3ZM3 12L21 2"/>',
    filter: '<path d="M3 2H21V12H3ZM6 8Q9 3 12 7T18 6"/>',
    protect: '<path d="M2 7H22M6 4H18V10H6Z"/>',
    plc: '<path d="M3 2H21V12H3ZM9 2V12M15 2V12"/>',
    drive: '<path d="M5 2L19 7L5 12ZM2 7H5M19 7H22"/>',
    motor: '<circle cx="14" cy="7" r="6"/><path d="M11 10V4.5L14 8L17 4.5V10"/>',
    sensor: '<path d="M12 1L20 7L12 13L4 7Z"/>',
    valve: '<path d="M4 2L20 12V2L4 12Z"/>',
    module: '<path d="M3 2H21V12H3ZM7 5H17M7 9H13"/>',
    resistor: '<path d="M2 7H5L7 3L10 11L13 3L16 11L18 7H22"/>',
    heater: '<path d="M2 7H5L7 3L10 11L13 3L16 11L18 7H22"/>',
    brake: '<path d="M5 3V11M19 3V11M5 7H19"/>',
    light: '<circle cx="14" cy="7" r="6"/><path d="M9.8 2.8L18.2 11.2M18.2 2.8L9.8 11.2"/>'
  };

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function txt(cls, x, y, s, extra) { return '<text class="' + cls + '" x="' + r1(x) + '" y="' + r1(y) + '"' + (extra || '') + '>' + esc(s) + '</text>'; }
  function zoneOf(x, y) {
    var c = Math.min(ZCOLS, Math.max(1, Math.floor((x - FX) / (FW / ZCOLS)) + 1));
    var r = Math.min(ZROWS.length - 1, Math.max(0, Math.floor((y - FY) / (FH / ZROWS.length))));
    return ZROWS.charAt(r) + c;
  }

  /* ---------- read the list ---------- */

  var set = { dev: {}, pin: {}, nets: [], netBy: {}, sheets: {}, errors: [] };

  model.sheets.forEach(function (sh) {
    var rec = { n: sh.n, title: sh.title, note: sh.note, devs: [] };
    set.sheets[sh.n] = rec;
    var placed = {};
    sh.cols.split('|').forEach(function (list, c) {
      list.trim().split(/\s+/).forEach(function (tag) {
        var d = sh.dev[tag];
        if (!d) { set.errors.push('sheet ' + sh.n + ': no part called ' + tag); return; }
        placed[tag] = true;
        var dev = { tag: tag, kind: d[0], desc: d[1], spec: d[2], field: d[4] === 'F', sheet: sh.n, col: c, rows: [], pins: [] };
        d[3].split(/\s+/).forEach(function (tok, i) {
          var parts = tok.split('/');
          if (parts.length !== 2) set.errors.push(tag + ': pin row "' + tok + '" needs one slash');
          var row = {};
          ['l', 'r'].forEach(function (side, k) {
            if (!parts[k]) return;
            var p = { key: tag + ':' + parts[k], dev: dev, name: parts[k], side: side, row: i, net: null };
            if (set.pin[p.key]) set.errors.push('pin listed twice: ' + p.key);
            row[side] = p; dev.pins.push(p); set.pin[p.key] = p;
          });
          dev.rows.push(row);
        });
        if (set.dev[tag]) set.errors.push('tag used twice: ' + tag);
        set.dev[tag] = dev;
        rec.devs.push(dev);
      });
    });
    Object.keys(sh.dev).forEach(function (tag) { if (!placed[tag]) set.errors.push('sheet ' + sh.n + ': ' + tag + ' is not in a column'); });
  });

  model.sheets.forEach(function (sh) {
    sh.nets.forEach(function (line, i) {
      var t = line.split(/\s+/);
      var net = { num: sh.n * 1000 + i + 1, cls: t[0], home: sh.n, pts: [] };
      if (!model.classes[net.cls]) set.errors.push('wire ' + net.num + ': unknown class ' + net.cls);
      t.slice(1).forEach(function (key) {
        var p = set.pin[key];
        if (!p) { set.errors.push('wire ' + net.num + ': no pin ' + key); return; }
        if (p.net) set.errors.push('wire ' + net.num + ': pin ' + key + ' already carries ' + p.net.num);
        p.net = net; net.pts.push(p);
      });
      if (net.pts.length < 2) set.errors.push('wire ' + net.num + ' has fewer than two ends');
      set.nets.push(net); set.netBy[net.num] = net;
    });
  });

  /* ---------- place the boxes: three columns, pin rows on a grid ---------- */

  Object.keys(set.sheets).forEach(function (n) {
    var rec = set.sheets[n];
    var y = [TOP, TOP, TOP];
    rec.devs.forEach(function (d) {
      var off = d.col % 2 ? PITCH / 2 : 0;           /* neighbouring columns sit half a row apart */
      var fp = Math.ceil((y[d.col] + FIRST - off) / PITCH) * PITCH + off;
      d.x = COLX[d.col]; d.y = fp - FIRST; d.h = FIRST + (d.rows.length - 1) * PITCH + FOOT;
      d.pins.forEach(function (p) { p.x = p.side === 'l' ? d.x : d.x + BOXW; p.y = fp + p.row * PITCH; p.zone = zoneOf(p.x, p.y); });
      d.zone = zoneOf(d.x + 4, d.y + 4);
      y[d.col] = d.y + d.h + GAP;
      if (d.y + d.h > MAXY) set.errors.push('sheet ' + n + ': column ' + (d.col + 1) + ' runs off the sheet at ' + d.tag);
    });
  });

  /* ---------- the sheet list ---------- */

  var circuit = Object.keys(set.sheets).map(Number).sort(function (a, b) { return a - b; });
  var lastCircuit = circuit[circuit.length - 1];
  var TERM = lastCircuit + 1, BOM = lastCircuit + 2;
  var sheets = [];
  function lowerFirst(t) { return /^[A-Z][A-Z0-9]/.test(t) ? t : t.charAt(0).toLowerCase() + t.slice(1); }
  function addSheet(id, kind, title, label, note, alt, n) { sheets.push({ id: id, kind: kind, title: title, label: label, note: note, alt: alt, num: n, n: sheets.length + 1 }); }

  addSheet('E00', 'T', 'Cover sheet: index, legend and notes', 'Cover sheet: index, legend and notes',
    'The front page: every sheet in the set, the symbol on each kind of part, the abbreviations and the general notes.',
    'Sheet E00, the cover: project title, sheet index, symbol legend, abbreviations and general notes inside a zoned border.');
  circuit.forEach(function (n) {
    var s = set.sheets[n];
    addSheet('E' + pad2(n), 'E', s.title, s.title, s.note,
      'Sheet E' + pad2(n) + ', ' + s.title + ': ' + s.devs.length + ' part boxes with pin rows, wire stubs, wire numbers and destination references inside a zoned border with a title block.', n);
  });
  addSheet('E' + pad2(TERM), 'T', 'Terminal plan', 'Terminal plan',
    'Every terminal on every strip, with the wire it carries and where that wire goes. Built from the same list as the drawings.',
    'Sheet E' + pad2(TERM) + ', terminal plan: a table of terminal strips, terminals, wire numbers and destinations.');
  addSheet('E' + pad2(BOM), 'T', 'Bill of materials', 'Bill of materials',
    'One line for every part in the set. The status column shows how the real generator flags each part against the purchasing list; the values here are made up.',
    'Sheet E' + pad2(BOM) + ', bill of materials: a table of tags, descriptions, ratings, sheets and a status flag.');
  circuit.forEach(function (n) {
    var s = set.sheets[n];
    addSheet('W' + pad2(n), 'W', 'Wiring diagram, ' + lowerFirst(s.title), s.title,
      'Wiring view of sheet E' + pad2(n) + ': the same boxes, with the wires drawn as continuous lines. A dot is a junction, and an arrow means the wire carries on to another sheet.',
      'Sheet W' + pad2(n) + ', wiring diagram for ' + lowerFirst(s.title) + ': the same part boxes joined by continuous wires inside a zoned border with a title block.', n);
  });
  var byId = {};
  sheets.forEach(function (s) { byId[s.id] = s; });

  /* the kinds of part in the set, with the tag letters that use each one */
  var legend = [], kinds = {};
  circuit.forEach(function (n) {
    set.sheets[n].devs.forEach(function (d) {
      var pre = d.tag.replace(/\d+$/, '');
      if (!kinds[d.kind]) { kinds[d.kind] = { kind: d.kind, name: KIND[d.kind] || d.kind, pre: [] }; legend.push(kinds[d.kind]); }
      if (kinds[d.kind].pre.indexOf(pre) < 0) kinds[d.kind].pre.push(pre);
    });
  });

  /* ---------- sheet furniture ---------- */

  function frame() {
    var o = '<rect class="sx-frame" x="10" y="10" width="' + (SW - 20) + '" height="' + (SH - 20) + '"/>' +
      '<rect class="sx-frame" x="' + FX + '" y="' + FY + '" width="' + FW + '" height="' + FH + '"/>';
    var d = '', i, x, y;
    for (i = 0; i < ZCOLS; i++) {
      x = FX + i * FW / ZCOLS;
      if (i) d += 'M' + r1(x) + ' 10V' + FY + 'M' + r1(x) + ' ' + (FY + FH) + 'V' + (SH - 10);
      o += txt('sx-zone', x + FW / ZCOLS / 2, 30, i + 1) + txt('sx-zone', x + FW / ZCOLS / 2, SH - 20, i + 1);
    }
    for (i = 0; i < ZROWS.length; i++) {
      y = FY + i * FH / ZROWS.length;
      if (i) d += 'M10 ' + r1(y) + 'H' + FX + 'M' + (FX + FW) + ' ' + r1(y) + 'H' + (SW - 10);
      o += txt('sx-zone', 25, y + FH / ZROWS.length / 2 + 4, ZROWS.charAt(i)) + txt('sx-zone', SW - 25, y + FH / ZROWS.length / 2 + 4, ZROWS.charAt(i));
    }
    return o + '<path class="sx-frame sx-frame--thin" d="' + d + '"/>';
  }

  function cell(x, y, w, h, label, value, cls) {
    return '<rect class="sx-tbl" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"/>' +
      txt('sx-tb-l', x + 5, y + 8.5, label) + txt(cls || 'sx-tb-v', x + 5, y + h - 6, value);
  }

  function panel(s, notes) {
    var x = PX, o = '';
    /* revisions */
    o += '<rect class="sx-tbl" x="' + x + '" y="' + FY + '" width="' + PW + '" height="16"/>' + txt('sx-tb-h', x + PW / 2, FY + 11.5, 'REVISIONS', ' text-anchor="middle"');
    o += '<path class="sx-tbl" d="M' + x + ' ' + (FY + 16) + 'V' + (FY + 46) + 'H' + (x + PW) + 'M' + x + ' ' + (FY + 30) + 'H' + (x + PW) + 'M' + (x + 36) + ' ' + (FY + 16) + 'V' + (FY + 46) + 'M' + (x + 330) + ' ' + (FY + 16) + 'V' + (FY + 46) + '"/>';
    o += txt('sx-tb-l', x + 5, FY + 26, 'REV') + txt('sx-tb-l', x + 41, FY + 26, 'DESCRIPTION') + txt('sx-tb-l', x + 335, FY + 26, 'DATE');
    o += txt('sx-td', x + 5, FY + 41, model.rev) + txt('sx-td', x + 41, FY + 41, 'EXAMPLE SET, DRAWN FROM THE PARTS AND WIRE LIST') + txt('sx-td', x + 335, FY + 41, model.date);
    /* notes */
    var ny = TBY - 22 - notes.length * 13;
    o += txt('sx-note-h', x, ny, 'SHEET NOTES');
    notes.forEach(function (t, i) { o += txt('sx-note', x, ny + 18 + i * 13, (i + 1) + '. ' + t); });
    /* title block */
    var y = TBY, title = s.title.toUpperCase();
    var size = Math.min(15, Math.floor((PW - 14) / (0.6 * title.length) * 10) / 10);
    o += cell(x, y, 270, 26, 'PROJECT', model.name.toUpperCase() + ' · ELECTRICAL');
    o += cell(x + 270, y, 150, 26, 'DRAWN FOR', 'WHARTON CREATIVE');
    o += '<rect class="sx-tbl" x="' + x + '" y="' + (y + 26) + '" width="' + PW + '" height="34"/>' + txt('sx-tb-l', x + 5, y + 34.5, 'TITLE') +
      '<text class="sx-tb-big" x="' + (x + 5) + '" y="' + (y + 54) + '" style="font-size:' + size + 'px">' + esc(title) + '</text>';
    o += cell(x, y + 60, PW, 26, 'MACHINE', 'INVENTED FOR THIS PORTFOLIO · NOT A PRODUCT');
    o += cell(x, y + 86, 210, 36, 'DRAWING NUMBER', model.id + '-' + s.id, 'sx-tb-big');
    o += cell(x + 210, y + 86, 70, 36, 'REV', model.rev, 'sx-tb-big');
    o += cell(x + 280, y + 86, 140, 36, 'SHEET', s.n + ' OF ' + sheets.length, 'sx-tb-big');
    o += cell(x, y + 122, 150, 32, 'DRAWN', 'GENERATED');
    o += cell(x + 150, y + 122, 130, 32, 'DATE', model.date);
    o += cell(x + 280, y + 122, 140, 32, 'SIZE', 'ARCH D');
    return o;
  }

  /* ---------- part boxes ---------- */

  function box(d) {
    var o = '<g class="sx-dev" data-tag="' + esc(d.tag) + '">' +
      '<rect class="sx-box" x="' + d.x + '" y="' + r1(d.y) + '" width="' + BOXW + '" height="' + r1(d.h) + '"/>' +
      '<path class="sx-box" d="M' + d.x + ' ' + r1(d.y + HEAD) + 'H' + (d.x + BOXW) + '"/>' +
      '<g class="sx-glyph" transform="translate(' + (d.x + BOXW - 28) + ' ' + r1(d.y + 6) + ')">' + (GLYPH[d.kind] || GLYPH.module) + '</g>' +
      txt('sx-tag', d.x + 7, d.y + 19, d.tag) + txt('sx-desc', d.x + 7, d.y + 31, d.desc) + txt('sx-spec', d.x + 7, d.y + 41, d.spec);
    d.pins.forEach(function (p) {
      o += '<text class="sx-pin" data-pin="' + esc(p.key) + '" x="' + (p.side === 'l' ? d.x + 6 : d.x + BOXW - 6) + '" y="' + r1(p.y + 3.2) + '"' +
        (p.side === 'r' ? ' text-anchor="end"' : '') + '>' + esc(p.name) + '</text>';
    });
    return o + '</g>';
  }

  function spare(p) {
    var dir = p.side === 'l' ? -1 : 1;
    return '<g class="sx-spare"><path d="M' + p.x + ' ' + r1(p.y) + 'h' + (dir * 12) + '"/>' +
      txt('sx-sparet', p.x + dir * 16, p.y + 2.8, 'SPARE', dir < 0 ? ' text-anchor="end"' : '') + '</g>';
  }

  function neighbours(p) {
    var i = p.net.pts.indexOf(p), out = [];
    if (i > 0) out.push(p.net.pts[i - 1]);
    if (i < p.net.pts.length - 1) out.push(p.net.pts[i + 1]);
    return out;
  }
  function refText(q, here, view) {
    return q.key + (q.dev.sheet !== here ? ' (' + view + pad2(q.dev.sheet) + '/' + q.zone + ')' : '');
  }

  /* ---------- E sheets ---------- */

  function sheetE(s) {
    var rec = set.sheets[s.num], o = frame() + panel(s, [
      'SCHEMATIC VIEW. EACH PIN SHOWS ITS WIRE NUMBER, THEN WHERE THE WIRE GOES.',
      'TAG:PIN (SHEET/ZONE) IS THE OTHER END. NO BRACKETS MEANS THIS SHEET.',
      'WIRE NUMBERS START WITH THE SHEET THE WIRE IS LISTED ON.',
      'TWO DESTINATIONS ON ONE PIN MEAN TWO WIRES SHARE THAT TERMINAL.',
      'W' + pad2(s.num) + ' SHOWS THESE SAME WIRES AS CONTINUOUS LINES.'
    ]);
    rec.devs.forEach(function (d) { o += box(d); });
    rec.devs.forEach(function (d) {
      d.pins.forEach(function (p) {
        if (!p.net) { o += spare(p); return; }
        var dir = p.side === 'l' ? -1 : 1, x1 = p.x + dir * STUB, nb = neighbours(p);
        o += '<g class="sx-w sx-w--' + p.net.cls + '" data-net="' + p.net.num + '" data-at="' + esc(p.key) + '">' +
          '<path d="M' + p.x + ' ' + r1(p.y) + 'H' + x1 + '"/>' +
          txt('sx-num', p.x + dir * STUB / 2, p.y - 3.5, p.net.num);
        nb.forEach(function (q, k) {
          var y = nb.length > 1 ? p.y + (k ? 8.6 : -0.6) : p.y + 3;
          o += '<text class="sx-ref' + (nb.length > 1 ? ' sx-ref--2' : '') + '" data-go="E' + pad2(q.dev.sheet) + '" data-to="' + esc(q.key) + '" x="' + (x1 + dir * 5) + '" y="' + r1(y) + '"' +
            (dir < 0 ? ' text-anchor="end"' : '') + '>' + esc(refText(q, s.num, 'E')) + '</text>';
        });
        o += '</g>';
      });
    });
    return o;
  }

  /* ---------- W sheets: route the wires ---------- */

  function route(n) {
    var rec = set.sheets[n];
    if (rec.route) return rec.route;
    var blocked = [[], [], []], byNet = {}, order = [];
    rec.devs.forEach(function (d) {
      blocked[d.col].push([d.y - 8, d.y + d.h + 8]);
      d.pins.forEach(function (p) {
        if (!p.net) return;
        if (!byNet[p.net.num]) { byNet[p.net.num] = { net: p.net, pins: [], ch: {}, links: [] }; order.push(p.net.num); }
        byNet[p.net.num].pins.push(p);
      });
    });
    order.sort(function (a, b) { return a - b; });
    var links = [], tracks = [[], [], [], []], flags = [], wires = [];

    function free(a, b, y) {
      var c, i;
      for (c = a; c < b; c++) for (i = 0; i < blocked[c].length; i++) if (y > blocked[c][i][0] && y < blocked[c][i][1]) return false;
      for (i = 0; i < links.length; i++) if (Math.abs(links[i].y - y) < TRACK && a <= links[i].b && links[i].a <= b) return false;
      return true;
    }
    function findY(a, b, yref) {
      var best = null, y;
      for (y = 58.5; y <= MAXY + 6; y += PITCH / 2) {
        if (!free(a, b, y)) continue;
        if (best === null || Math.abs(y - yref) < Math.abs(best - yref)) best = y;
      }
      return best;
    }

    order.forEach(function (num) {
      var o = byNet[num];
      if (o.pins.length < 2) { flags.push(o.pins[0]); return; }
      o.pins.forEach(function (p) {
        var c = p.side === 'l' ? p.dev.col : p.dev.col + 1;
        if (!o.ch[c]) o.ch[c] = { ys: [], lean: 0 };
        o.ch[c].ys.push(p.y);
        o.ch[c].lean += p.side === 'r' ? -1 : 1;
        p.chan = c;
      });
      function join(a, b) {
        var ys = o.ch[a].ys.concat(o.ch[b].ys), sum = 0;
        ys.forEach(function (v) { sum += v; });
        var y = findY(a, b, sum / ys.length);
        if (y === null) {
          if (b - a < 2) { set.errors.push('W' + pad2(n) + ': no room to cross a column for wire ' + num); return; }
          if (!o.ch[a + 1]) o.ch[a + 1] = { ys: [], lean: 0 };
          join(a, a + 1); join(a + 1, b);
          return;
        }
        var l = { y: y, a: a, b: b };
        links.push(l); o.links.push(l); o.ch[a].ys.push(y); o.ch[b].ys.push(y);
      }
      var cs = Object.keys(o.ch).map(Number).sort(function (a, b) { return a - b; });
      for (var i = 0; i < cs.length - 1; i++) join(cs[i], cs[i + 1]);
      Object.keys(o.ch).forEach(function (c) {
        var t = o.ch[c];
        t.min = Math.min.apply(null, t.ys); t.max = Math.max.apply(null, t.ys); t.num = num;
        tracks[c].push(t);
      });
      wires.push(o);
    });

    tracks.forEach(function (list, c) {
      list.sort(function (p, q) { return (p.lean - q.lean) || (p.min - q.min) || (p.num - q.num); });
      var room = CH[c][1] - CH[c][0], need = (list.length - 1) * TRACK;
      if (need > room) set.errors.push('W' + pad2(n) + ': channel ' + c + ' needs ' + list.length + ' tracks');
      list.forEach(function (t, i) { t.x = r1(CH[c][0] + (room - need) / 2 + i * TRACK); });
    });

    rec.route = { wires: wires, flags: flags };
    return rec.route;
  }

  function also(p, here) {
    /* sheets this wire also reaches from this pin, for the small "+W0n" mark */
    var out = [];
    neighbours(p).forEach(function (q) { if (q.dev.sheet !== here) out.push(q); });
    return out;
  }

  function sheetW(s) {
    var n = s.num, rec = set.sheets[n], rt = route(n), o = frame() + panel(s, [
      'WIRING VIEW OF SHEET E' + pad2(n) + '. CONNECTIONS ARE DRAWN AS CONTINUOUS WIRES.',
      'A DOT IS A JUNCTION. WIRES THAT CROSS WITHOUT A DOT ARE NOT CONNECTED.',
      'AN ARROW WITH SHEET/ZONE MEANS THE WIRE CARRIES ON TO THAT WIRING SHEET.',
      '+W0n UNDER A WIRE MEANS THE SAME WIRE ALSO GOES TO THAT SHEET.',
      'WIRE NUMBERS MATCH THE E SHEETS.'
    ]);
    rec.devs.forEach(function (d) { o += box(d); });
    rec.devs.forEach(function (d) { d.pins.forEach(function (p) { if (!p.net) o += spare(p); }); });

    rt.wires.forEach(function (w) {
      var d = '', dots = '', labels = '';
      w.pins.forEach(function (p) {
        var t = w.ch[p.chan], dir = p.side === 'l' ? -1 : 1;
        d += 'M' + p.x + ' ' + r1(p.y) + 'H' + t.x;
        if (p.y > t.min && p.y < t.max) dots += '<circle class="sx-dot" cx="' + t.x + '" cy="' + r1(p.y) + '" r="2.6"/>';
        labels += txt('sx-num', p.x + dir * 16, p.y - 3.5, w.net.num);
        also(p, n).forEach(function (q, k) {
          labels += '<text class="sx-also" data-go="W' + pad2(q.dev.sheet) + '" data-to="' + esc(q.key) + '" x="' + (p.x + dir * (5 + k * 27)) + '" y="' + r1(p.y + 8.4) + '"' +
            (dir < 0 ? ' text-anchor="end"' : '') + '>+W' + pad2(q.dev.sheet) + '</text>';
        });
      });
      Object.keys(w.ch).forEach(function (c) {
        var t = w.ch[c];
        if (t.max > t.min) d += 'M' + t.x + ' ' + r1(t.min) + 'V' + r1(t.max);
      });
      w.links.forEach(function (l) {
        var ta = w.ch[l.a], tb = w.ch[l.b];
        d += 'M' + ta.x + ' ' + r1(l.y) + 'H' + tb.x;
        [ta, tb].forEach(function (t) { if (l.y > t.min && l.y < t.max) dots += '<circle class="sx-dot" cx="' + t.x + '" cy="' + r1(l.y) + '" r="2.6"/>'; });
      });
      var ends = w.pins.map(function (p) { return p.key; }).join(' ');
      o += '<g class="sx-w sx-w--' + w.net.cls + '" data-net="' + w.net.num + '" data-at="' + esc(ends) + '"><path d="' + d + '"/>' + dots + labels + '</g>';
    });

    rt.flags.forEach(function (p) {
      var dir = p.side === 'l' ? -1 : 1, nb = neighbours(p), q = nb[0], x1 = p.x + dir * 24;
      o += '<g class="sx-w sx-w--' + p.net.cls + '" data-net="' + p.net.num + '" data-at="' + esc(p.key) + '">' +
        '<path d="M' + p.x + ' ' + r1(p.y) + 'H' + x1 + '"/>' +
        '<path class="sx-arrow" d="M' + (x1 + dir * 7) + ' ' + r1(p.y) + 'l' + (-dir * 7) + ' -2.8v5.6z"/>' +
        txt('sx-num', p.x + dir * 12.5, p.y - 3.5, p.net.num) +
        '<text class="sx-flag" data-go="W' + pad2(q.dev.sheet) + '" data-to="' + esc(q.key) + '" x="' + (x1 + dir * 10) + '" y="' + r1(p.y + 2.8) + '"' +
        (dir < 0 ? ' text-anchor="end"' : '') + '>W' + pad2(q.dev.sheet) + '/' + q.zone + '</text>';
      if (nb[1]) {
        o += '<text class="sx-also" data-go="W' + pad2(nb[1].dev.sheet) + '" data-to="' + esc(nb[1].key) + '" x="' + (p.x + dir * 5) + '" y="' + r1(p.y + 8.4) + '"' +
          (dir < 0 ? ' text-anchor="end"' : '') + '>+W' + pad2(nb[1].dev.sheet) + '</text>';
      }
      o += '</g>';
    });
    return o;
  }

  /* ---------- table sheets ---------- */

  /* rows flow down a column, then into the next one; cols = [[heading, width, key], ...] */
  function table(x0, y0, y1, cols, rows, maxCols) {
    var RH = 12.5, per = Math.floor((y1 - y0) / RH) - 1, o = '', lines = '', w = 0;
    cols.forEach(function (c) { w += c[1]; });
    var blocks = Math.ceil(rows.length / per);
    if (blocks > maxCols) set.errors.push('a table needs ' + blocks + ' columns, only ' + maxCols + ' fit');
    per = Math.ceil(rows.length / blocks);          /* same length in every column */
    for (var b = 0; b < blocks; b++) {
      var x = x0 + b * (w + 22), part = rows.slice(b * per, (b + 1) * per), cx = x;
      o += '<rect class="sx-th-bg" x="' + x + '" y="' + y0 + '" width="' + w + '" height="' + RH + '"/>';
      cols.forEach(function (c) { o += txt('sx-th', cx + 4, y0 + 9, c[0]); cx += c[1]; });
      part.forEach(function (row, i) {
        var y = y0 + (i + 1) * RH, xx = x;
        if (row.head) o += '<rect class="sx-th-bg sx-th-bg--row" x="' + x + '" y="' + r1(y) + '" width="' + w + '" height="' + RH + '"/>';
        cols.forEach(function (c) {
          var v = row[c[2]];
          if (v !== undefined && v !== '') {
            var max = Math.floor((c[1] - 6) / 4.6);
            v = String(v);
            if (v.length > max) v = v.slice(0, max - 1) + '…';
            o += '<text class="sx-td' + (row.cls && row.cls[c[2]] ? ' ' + row.cls[c[2]] : '') + '" x="' + (xx + 4) + '" y="' + r1(y + 9) + '"' +
              (row.go && row.go[c[2]] ? ' data-go="' + row.go[c[2]][0] + '" data-to="' + esc(row.go[c[2]][1]) + '"' : '') + '>' + esc(v) + '</text>';
          }
          xx += c[1];
        });
        lines += 'M' + x + ' ' + r1(y + RH) + 'H' + (x + w);
      });
      lines += 'M' + x + ' ' + y0 + 'H' + (x + w) + 'V' + r1(y0 + (part.length + 1) * RH) + 'H' + x + 'Z';
    }
    return o + '<path class="sx-tl" d="' + lines + '"/>';
  }

  function sheetCover(s) {
    var o = frame() + panel(s, [
      'AN INVENTED MACHINE. THIS SET SHOWS A DRAWING STYLE, NOT A DESIGN TO BUILD.',
      'E SHEETS SHOW EVERY WIRE AS A STUB WITH A NUMBER AND A DESTINATION.',
      'W SHEETS SHOW THE SAME WIRES AS CONTINUOUS LINES. A DOT IS A JUNCTION.',
      'WIRE NUMBERS ARE THE SHEET NUMBER FOLLOWED BY A THREE DIGIT COUNT.',
      'DESTINATIONS READ TAG:PIN (SHEET/ZONE). NO BRACKETS MEANS THE SAME SHEET.',
      'MAINS 230 VAC SINGLE PHASE. CONTROL 24 VDC. MOTION BUS 48 VDC.',
      'CATALOG NUMBERS ARE LEFT OUT ON PURPOSE.'
    ]);
    o += txt('sx-cover-1', 70, 118, model.name.toUpperCase()) + txt('sx-cover-2', 70, 150, 'ELECTRICAL SCHEMATICS · REV ' + model.rev) +
      txt('sx-cover-3', 70, 174, set.nets.length + ' WIRES AND ' + Object.keys(set.dev).length + ' PARTS ON ' + sheets.length + ' SHEETS, ALL DRAWN FROM ONE LIST');

    o += txt('sx-note-h', 70, 222, 'SHEET INDEX');
    o += table(70, 232, 232 + 12.5 * (sheets.length + 2), [['SHEET', 60, 'id'], ['TITLE', 330, 'title']], sheets.map(function (x) {
      return { id: x.id, title: x.title.toUpperCase(), go: { id: [x.id, ''], title: [x.id, ''] }, cls: { id: 'sx-td--go', title: 'sx-td--go' } };
    }), 1);

    /* legend: one row for each kind of part, with the tag letters that use it */
    o += txt('sx-note-h', 500, 222, 'SYMBOL LEGEND');
    legend.forEach(function (k, i) {
      var y = 232 + i * 26;
      o += '<rect class="sx-tbl" x="500" y="' + y + '" width="360" height="26"/>' +
        '<g class="sx-glyph" transform="translate(510 ' + (y + 6) + ')">' + GLYPH[k.kind] + '</g>' +
        txt('sx-td sx-td--tag', 546, y + 16.5, k.pre.join(' ')) + txt('sx-td', 668, y + 16.5, k.name.toUpperCase());
    });

    var abbr = [['AI / AO', 'ANALOG INPUT / OUTPUT'], ['CO', 'CHANGEOVER CONTACT'], ['DI / DO', 'DIGITAL INPUT / OUTPUT'], ['NC / NO', 'NORMALLY CLOSED / OPEN'],
      ['PE', 'PROTECTIVE EARTH'], ['PNP', 'SENSOR OUTPUT THAT SWITCHES +24 V'], ['SMEMA', 'BOARD HAND-OFF SIGNALS BETWEEN MACHINES'],
      ['SPARE', 'PIN OR TERMINAL NOT USED'], ['BN BK BU', 'SENSOR LEADS: BROWN, BLACK, BLUE'], ['L / N', 'LINE / NEUTRAL']];
    o += txt('sx-note-h', 900, 222, 'ABBREVIATIONS');
    o += table(900, 232, 232 + 12.5 * (abbr.length + 2), [['SHORT', 80, 'a'], ['MEANS', 300, 'b']], abbr.map(function (x) { return { a: x[0], b: x[1] }; }), 1);

    var cls = Object.keys(model.classes);
    o += txt('sx-note-h', 900, 420, 'WIRE CLASSES');
    cls.forEach(function (c, i) {
      var y = 436 + i * 16;
      o += '<g class="sx-w sx-w--' + c + '"><path d="M900 ' + y + 'H960"/></g>' + txt('sx-td', 972, y + 3, model.classes[c].toUpperCase());
    });
    return o;
  }

  function sheetTerminals(s) {
    var rows = [];
    circuit.forEach(function (n) {
      set.sheets[n].devs.forEach(function (d) {
        if (!/^TB/.test(d.tag)) return;
        rows.push({ head: true, strip: d.tag, term: '', wire: '', to: d.desc + ' · E' + pad2(n) + '/' + d.zone, go: { strip: ['E' + pad2(n), d.tag + ':'] }, cls: { strip: 'sx-td--tag sx-td--go' } });
        d.pins.forEach(function (p) {
          var q = p.net ? neighbours(p) : [];
          rows.push({
            strip: '', term: p.name, wire: p.net ? p.net.num : '',
            to: p.net ? q.map(function (x) { return x.key + ' (E' + pad2(x.dev.sheet) + '/' + x.zone + ')'; }).join('  ') : 'SPARE',
            go: q.length ? { to: ['E' + pad2(q[0].dev.sheet), q[0].key] } : null,
            cls: p.net ? { to: 'sx-td--go', wire: 'sx-td--num' } : { to: 'sx-td--dim' }
          });
        });
      });
    });
    return frame() + panel(s, [
      'EVERY TERMINAL ON EVERY STRIP, WITH ITS WIRE AND WHERE THE WIRE GOES.',
      'BUILT FROM THE SAME LIST AS THE DRAWINGS, SO IT CANNOT DISAGREE WITH THEM.',
      'SPARE = TERMINAL NOT USED.'
    ]) + table(70, 70, 1130, [['STRIP', 46, 'strip'], ['TERM', 40, 'term'], ['WIRE', 40, 'wire'], ['GOES TO', 260, 'to']], rows, 3);
  }

  /* made-up reconciliation flags, repeated down the list: mostly confirmed, now and then something else */
  var STATUS = 'CCCCFCCCCCCMCCCCCFCCCCCCCCCXCCCCFCCCCCCCMCCCC';
  var STATUS_NAME = { C: 'CONFIRMED', F: 'FOUND', M: 'MATCHED', X: 'MISSING' };
  function sheetBom(s) {
    var rows = [], i = 0;
    circuit.forEach(function (n) {
      set.sheets[n].devs.forEach(function (d) {
        var st = STATUS_NAME[STATUS.charAt(i % STATUS.length)];
        rows.push({ item: ++i, tag: d.tag, desc: d.desc, spec: d.spec, sheet: 'E' + pad2(n) + '/' + d.zone, st: st,
          go: { tag: ['E' + pad2(n), d.tag + ':'], sheet: ['E' + pad2(n), d.tag + ':'] },
          cls: { tag: 'sx-td--tag sx-td--go', sheet: 'sx-td--go', st: 'sx-td--' + st.toLowerCase() } });
      });
    });
    return frame() + panel(s, [
      'ONE LINE FOR EVERY PART ON SHEETS E01 TO E' + pad2(lastCircuit) + '.',
      'STATUS SHOWS HOW A PART COMPARES WITH THE PURCHASING LIST:',
      'CONFIRMED, FOUND, MATCHED BY DESCRIPTION, OR MISSING.',
      'THE STATUS VALUES ON THIS SHEET ARE MADE UP. CATALOG NUMBERS ARE LEFT OUT.'
    ]) + table(70, 70, 1130, [['ITEM', 34, 'item'], ['TAG', 44, 'tag'], ['DESCRIPTION', 172, 'desc'], ['RATING', 140, 'spec'], ['AT', 56, 'sheet'], ['STATUS', 70, 'st']], rows, 2);
  }

  /* ---------- public ---------- */

  var cache = {};
  function svg(id) {
    var s = byId[id];
    if (!s) return '';
    if (!cache[id]) {
      cache[id] = s.kind === 'E' ? sheetE(s) : s.kind === 'W' ? sheetW(s) :
        id === 'E00' ? sheetCover(s) : s.title === 'Terminal plan' ? sheetTerminals(s) : sheetBom(s);
    }
    return cache[id];
  }

  function where(key, view) {
    var p = set.pin[key];
    return p ? { key: key, tag: p.dev.tag, pin: p.name, sheet: (view || 'E') + pad2(p.dev.sheet), zone: p.zone, desc: p.dev.desc } : null;
  }
  function wire(num) {
    var n = set.netBy[num];
    if (!n) return null;
    return { num: n.num, cls: n.cls, clsName: model.classes[n.cls], home: 'E' + pad2(n.home), ends: n.pts.map(function (p) { return where(p.key); }) };
  }
  function part(tag) {
    var d = set.dev[tag];
    return d ? { tag: d.tag, desc: d.desc, spec: d.spec, sheet: 'E' + pad2(d.sheet), zone: d.zone, pins: d.pins.length } : null;
  }

  root.WCSchematic = {
    name: model.name, prefix: model.id, viewBox: '0 0 ' + SW + ' ' + SH, width: SW, height: SH,
    sheets: sheets, byId: byId, svg: svg, where: where, wire: wire, part: part, legend: legend, classes: model.classes,
    firstCircuit: circuit[0], lastCircuit: lastCircuit,
    counts: { sheets: sheets.length, parts: Object.keys(set.dev).length, wires: set.nets.length, pins: Object.keys(set.pin).length },
    errors: set.errors,
    check: function () { sheets.forEach(function (s) { svg(s.id); }); return set.errors; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
