/* Wharton Creative · app.js
   The workbench shell: hash routing between tabs, outline and scroll tracking, breadcrumbs,
   status bar, command palette, lightbox, copy buttons and toasts. Plain script, no build step,
   no network requests. */
(function () {
  'use strict';

  var WC = window.WC = window.WC || {};
  var doc = document;
  var root = doc.documentElement;

  function $(sel, ctx) { return (ctx || doc).querySelector(sel); }
  function $$(sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); }
  function el(tag, attrs, kids) {
    var n = doc.createElement(tag);
    if (attrs) Object.keys(attrs).forEach(function (k) {
      if (k === 'class') n.className = attrs[k];
      else if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else if (attrs[k] !== null && attrs[k] !== undefined && attrs[k] !== false) n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    });
    (kids || []).forEach(function (k) { if (k) n.appendChild(typeof k === 'string' ? doc.createTextNode(k) : k); });
    return n;
  }
  function icon(id, cls) {
    return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="#' + id + '"/></svg>';
  }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  WC.$ = $; WC.$$ = $$; WC.el = el; WC.icon = icon; WC.clamp = clamp; WC.esc = esc;
  WC.reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  var PAGES = {
    home: { file: 'README.md', title: 'Home', icon: 'i-home' },
    electrical: { file: 'electrical.sch', title: 'Electrical Engineering', icon: 'i-bolt' },
    software: { file: 'software.cs', title: 'Software Engineering', icon: 'i-code' },
    mechanical: { file: 'mechanical.step', title: 'Mechanical Engineering', icon: 'i-gear' },
    prototypes: { file: 'prototypes.lab', title: 'Prototypes', icon: 'i-flask' },
    resume: { file: 'resume.md', title: 'Résumé', icon: 'i-files' }
  };
  var ORDER = ['home', 'electrical', 'software', 'mechanical', 'prototypes', 'resume'];
  WC.PAGES = PAGES;

  /* ---------- tiny event bus and page registry ---------- */

  var listeners = {};
  WC.on = function (name, fn) { (listeners[name] = listeners[name] || []).push(fn); };
  WC.emit = function (name, a, b) { (listeners[name] || []).forEach(function (fn) { try { fn(a, b); } catch (err) { if (window.console) console.error(err); } }); };

  var pageInits = {};
  var pageReady = {};
  function runInit(id) {
    if (pageReady[id] || !pageInits[id]) return;
    pageReady[id] = true;
    try { pageInits[id](doc.getElementById(id)); } catch (err) { if (window.console) console.error(err); }
  }
  /* page scripts load after this one, so a page may register after it is already on screen */
  WC.registerPage = function (id, fn) {
    pageInits[id] = fn;
    if (WC.page === id) runInit(id);
  };

  /* run a callback the first time an element scrolls near the viewport */
  WC.whenVisible = function (node, fn, margin) {
    if (!node) return;
    if (!('IntersectionObserver' in window)) { fn(); return; }
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) { io.disconnect(); fn(); break; }
      }
    }, { rootMargin: margin || '300px 0px' });
    io.observe(node);
  };

  /* track whether an element is on screen, for pausing animation loops */
  WC.watchVisible = function (node, fn) {
    if (!node || !('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(function (entries) {
      fn(entries[entries.length - 1].isIntersecting);
    }, { rootMargin: '80px 0px' }).observe(node);
  };

  /* ---------- routing ---------- */

  var current = null;
  var scrollMem = {};
  var linkAt = 0;          /* when a link or command last asked for a navigation; a hash change without one is back or forward */
  var sections = [];
  var activeSection = null;

  function chromeTop() {
    var t = $('.crumbs');
    return t ? Math.max(0, t.getBoundingClientRect().bottom) : 64;
  }

  function resolve(hash) {
    var id = (hash || '').replace(/^#/, '');
    try { id = decodeURIComponent(id); } catch (e) { /* keep raw */ }
    if (!id) return { page: 'home', target: null };
    var node = doc.getElementById(id);
    if (!node) return { page: 'home', target: null };
    if (node.classList.contains('page')) return { page: node.id, target: null };
    var page = node.closest('.page');
    if (!page) return { page: current || 'home', target: null };
    return { page: page.id, target: node };
  }

  function jump(top) {
    try { window.scrollTo({ top: top, left: 0, behavior: 'instant' }); }
    catch (e) { window.scrollTo(0, top); }
  }

  function scrollToNode(node, smooth) {
    var y = node.getBoundingClientRect().top + window.pageYOffset - chromeTop() - 6;
    if (smooth && !WC.reducedMotion) {
      try { window.scrollTo({ top: y, left: 0, behavior: 'smooth' }); return; } catch (e) { /* fall through */ }
    }
    jump(y);
  }

  function activate(id, target, fromLink) {
    var changed = id !== current;
    if (changed) {
      if (current) scrollMem[current] = window.pageYOffset;
      $$('.page').forEach(function (p) { p.classList.toggle('is-active', p.id === id); });
      $$('[data-nav]').forEach(function (a) {
        var on = a.getAttribute('data-nav') === id;
        if (a.getAttribute('role') === 'tab') {
          a.setAttribute('aria-selected', on ? 'true' : 'false');
          a.tabIndex = on ? 0 : -1;
          if (on && a.scrollIntoView) { try { a.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { /* older browsers */ } }
        } else if (on) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
      var prev = current;
      current = id;
      WC.page = id;
      doc.documentElement.setAttribute('data-page', id);
      $$('[data-crumb-file], [data-outline-file]').forEach(function (n) { n.textContent = PAGES[id].file; });
      doc.title = (id === 'home' ? 'Kyle Wharton · Engineering portfolio' : PAGES[id].title + ' · Kyle Wharton');
      buildOutline();
      runInit(id);
      WC.emit('page', id, prev);
    }
    /* A link always lands on its target, or on the top of the tab. Back and forward return to
       where that tab was left, the way a browser does between ordinary pages. */
    if (changed && !fromLink && scrollMem[id] !== undefined) jump(scrollMem[id]);
    else if (target) scrollToNode(target, fromLink && !changed);
    else if (changed || fromLink) jump(0);
    onScroll();
  }

  function route(fromLink) {
    var r = resolve(location.hash);
    activate(r.page, r.target, fromLink);
  }
  WC.go = function (hash) {
    if (location.hash === hash) route(true);
    else { linkAt = Date.now(); location.hash = hash; }
  };

  /* ---------- outline, breadcrumbs, scroll tracking ---------- */

  function buildOutline() {
    var page = $('#' + current);
    sections = $$('[data-title]', page).filter(function (s) { return s.id; });
    var list = $('[data-outline]');
    var menu = $('[data-crumb-menu]');
    var html = sections.map(function (s, i) {
      var n = (i + 1 < 10 ? '0' : '') + (i + 1);
      return '<a href="#' + s.id + '" data-sec="' + s.id + '"><span class="n">' + n + '</span><span>' + esc(s.getAttribute('data-title')) + '</span></a>';
    }).join('');
    if (list) list.innerHTML = html;
    if (menu) menu.innerHTML = html;
    activeSection = undefined;
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var line = chromeTop() + 90;
      var found = null;
      for (var i = 0; i < sections.length; i++) {
        if (sections[i].getBoundingClientRect().top <= line) found = sections[i];
        else break;
      }
      var max = Math.max(1, root.scrollHeight - window.innerHeight);
      var pct = clamp(Math.round(window.pageYOffset / max * 100), 0, 100);
      if (pct >= 99 && sections.length && window.pageYOffset > 40) found = sections[sections.length - 1];
      var meter = $('[data-status-meter]');
      var pctEl = $('[data-status-pct]');
      if (meter) meter.style.width = pct + '%';
      if (pctEl) pctEl.textContent = pct + '%';
      if (found !== activeSection) {
        activeSection = found;
        var name = found ? found.getAttribute('data-title') : 'Top';
        $$('[data-crumb-sec], [data-status-sec]').forEach(function (n) { n.textContent = name; });
        $$('[data-sec]').forEach(function (a) {
          if (found && a.getAttribute('data-sec') === found.id) a.setAttribute('aria-current', 'true');
          else a.removeAttribute('aria-current');
        });
      }
      WC.emit('scroll', window.pageYOffset);
    });
  }

  /* ---------- toast and copy ---------- */

  var toastNode = null;
  var toastTimer = 0;
  WC.toast = function (msg) {
    if (toastNode) toastNode.remove();
    toastNode = el('div', { class: 'toast', role: 'status', html: icon('i-check') + '<span>' + esc(msg) + '</span>' });
    doc.body.appendChild(toastNode);
    var live = $('[data-live]');
    if (live) live.textContent = msg;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { if (toastNode) { toastNode.remove(); toastNode = null; } }, 2600);
  };

  WC.copy = function (text, label, btn) {
    function done() {
      WC.toast((label || 'Text') + ' copied');
      if (btn) {
        btn.classList.add('is-done');
        setTimeout(function () { btn.classList.remove('is-done'); }, 1600);
      }
    }
    function fallback() {
      var ta = el('textarea', { class: 'sr-only', readonly: true });
      ta.value = text;
      doc.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
      ta.remove();
      if (ok) done(); else WC.toast('Copy is blocked here: ' + text);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else fallback();
  };

  /* contact details live once, in the page markup; commands read them from there */
  function contactValue(kind) {
    var n = $('[data-contact="' + kind + '"]');
    return n ? n.getAttribute('data-copy') : '';
  }

  /* ---------- lightbox ---------- */

  var lb = { items: [], index: 0, opener: null };
  function lbRender() {
    var it = lb.items[lb.index];
    var rootEl = $('[data-lightbox-root]');
    var img = $('[data-lightbox-img]', rootEl);
    var node = $('[data-lightbox-node]', rootEl);
    node.textContent = '';
    node.hidden = !it.render;
    img.hidden = !!it.render;
    if (it.render) { img.removeAttribute('src'); it.render(node); }      /* a drawing made on the spot, not an image file */
    else { img.src = it.src; img.alt = it.alt || it.title || ''; }
    $('[data-lightbox-title]', rootEl).textContent = it.title || '';
    $('[data-lightbox-cap]', rootEl).textContent = it.cap || '';
    $('[data-lightbox-count]', rootEl).textContent = lb.items.length > 1 ? (lb.index + 1) + ' / ' + lb.items.length : '';
    $$('.lightbox__nav', rootEl).forEach(function (b) { b.hidden = lb.items.length < 2; });
    WC.emit('lightbox', it, lb.index);
  }
  WC.lightbox = {
    open: function (items, index, opener) {
      lb.items = items; lb.index = index || 0; lb.opener = opener || doc.activeElement;
      var rootEl = $('[data-lightbox-root]');
      rootEl.hidden = false;
      doc.body.style.overflow = 'hidden';
      lbRender();
      $('[data-action="lightbox-close"]', rootEl).focus();
    },
    close: function () {
      var rootEl = $('[data-lightbox-root]');
      if (rootEl.hidden) return;
      rootEl.hidden = true;
      $('[data-lightbox-node]', rootEl).textContent = '';
      doc.body.style.overflow = '';
      if (lb.opener && lb.opener.focus) lb.opener.focus();
    },
    step: function (d) {
      if (lb.items.length < 2) return;
      lb.index = (lb.index + d + lb.items.length) % lb.items.length;
      lbRender();
    },
    show: function (i) {
      if (i < 0 || i >= lb.items.length) return;
      lb.index = i;
      lbRender();
    },
    isOpen: function () { return !$('[data-lightbox-root]').hidden; }
  };

  /* ---------- command palette ---------- */

  var pal = { items: [], shown: [], sel: 0, opener: null };

  function paletteIndex() {
    var items = [];
    ORDER.forEach(function (id) {
      items.push({ group: 'Tabs', label: PAGES[id].title, sub: PAGES[id].file, icon: PAGES[id].icon, keys: id + ' ' + PAGES[id].file, run: function () { WC.go('#' + id); } });
    });
    ORDER.forEach(function (id) {
      $$('[data-title]', $('#' + id)).forEach(function (s) {
        if (!s.id) return;
        items.push({ group: 'Sections', label: s.getAttribute('data-title'), sub: PAGES[id].file, icon: 'i-symbol', keys: (s.getAttribute('data-keys') || ''), run: function () { WC.go('#' + s.id); } });
      });
    });
    items.push({ group: 'Commands', label: 'Copy email address', sub: 'command', icon: 'i-copy', keys: 'contact mail', run: function () { var v = contactValue('email'); if (v) WC.copy(v, 'Email address'); } });
    items.push({ group: 'Commands', label: 'Copy phone number', sub: 'command', icon: 'i-phone', keys: 'contact call', run: function () { var v = contactValue('phone'); if (v) WC.copy(v, 'Phone number'); } });
    items.push({ group: 'Commands', label: 'Print the résumé or save it as a PDF', sub: 'command', icon: 'i-print', keys: 'resume cv paper pdf download', run: function () { WC.go('#resume'); setTimeout(printPage, 350); } });
    items.push({ group: 'Commands', label: 'Pause or play the prototype line-up', sub: 'command', icon: 'i-play', keys: 'carousel rotate turntable stop', run: function () { WC.go('#home'); setTimeout(function () { WC.emit('lineup-toggle'); }, 60); } });
    items.push({ group: 'Commands', label: 'Toggle outline panel', sub: 'command', icon: 'i-outline', keys: 'sidebar layout', run: toggleOutline });
    items.push({ group: 'Commands', label: 'Back to top of this tab', sub: 'command', icon: 'i-arrow-d', keys: 'scroll start', run: function () { activate(current, null, true); } });
    return items;
  }

  function fuzzy(q, text) {
    var t = text.toLowerCase();
    var i = t.indexOf(q);
    if (i >= 0) {
      var marks = [];
      for (var k = 0; k < q.length; k++) marks.push(i + k);
      return { score: 200 - i - (t.length - q.length) * 0.1, marks: marks };
    }
    var pos = [], from = 0;
    for (var c = 0; c < q.length; c++) {
      if (q[c] === ' ') continue;
      var j = t.indexOf(q[c], from);
      if (j < 0) return null;
      pos.push(j); from = j + 1;
    }
    var span = pos.length ? pos[pos.length - 1] - pos[0] : 0;
    return { score: 80 - span - pos[0] * 0.5, marks: pos };
  }

  function markUp(text, marks) {
    if (!marks || !marks.length) return esc(text);
    var set = {}; marks.forEach(function (m) { set[m] = 1; });
    var out = '';
    for (var i = 0; i < text.length; i++) out += set[i] ? '<mark>' + esc(text[i]) + '</mark>' : esc(text[i]);
    return out;
  }

  function paletteRender() {
    var input = $('[data-palette-input]');
    var list = $('[data-palette-list]');
    var q = input.value.trim().toLowerCase();
    var rows = [];
    pal.items.forEach(function (it) {
      if (!q) { rows.push({ it: it, score: 0, marks: null }); return; }
      var m = fuzzy(q, it.label);
      var k = m ? null : fuzzy(q, it.label + ' ' + it.keys + ' ' + it.sub);
      if (m) rows.push({ it: it, score: m.score + 20, marks: m.marks });
      else if (k) rows.push({ it: it, score: k.score - 30, marks: null });
    });
    if (q) rows.sort(function (a, b) { return b.score - a.score; });
    rows = rows.slice(0, q ? 14 : 80);
    pal.shown = rows;
    pal.sel = clamp(pal.sel, 0, Math.max(0, rows.length - 1));
    if (!rows.length) { list.innerHTML = '<p class="palette__empty">Nothing matches that. Try "schematic", "scanner" or "email".</p>'; return; }
    var html = '', lastGroup = null;
    rows.forEach(function (r, i) {
      if (!q && r.it.group !== lastGroup) { html += '<div class="palette__group" role="presentation">' + r.it.group + '</div>'; lastGroup = r.it.group; }
      html += '<div class="palette__item" role="option" id="pal-' + i + '" data-i="' + i + '" aria-selected="' + (i === pal.sel) + '">' +
        icon(r.it.icon) + '<span>' + markUp(r.it.label, r.marks) + '</span><span class="hint">' + esc(r.it.sub) + '</span></div>';
    });
    list.innerHTML = html;
    input.setAttribute('aria-activedescendant', 'pal-' + pal.sel);
    var selNode = $('#pal-' + pal.sel, list);
    if (selNode && selNode.scrollIntoView) selNode.scrollIntoView({ block: 'nearest' });
  }

  function paletteOpen() {
    var box = $('[data-palette]');
    if (!box.hidden) return;
    pal.items = paletteIndex();
    pal.sel = 0;
    pal.opener = doc.activeElement;
    box.hidden = false;
    var input = $('[data-palette-input]');
    input.value = '';
    paletteRender();
    input.focus();
  }
  function paletteClose(restore) {
    var box = $('[data-palette]');
    if (box.hidden) return;
    box.hidden = true;
    if (restore !== false && pal.opener && pal.opener.focus) pal.opener.focus();
  }
  function paletteRun(i) {
    var row = pal.shown[i];
    if (!row) return;
    paletteClose(false);
    row.it.run();
  }
  WC.palette = { open: paletteOpen, close: paletteClose };

  /* ---------- small chrome behaviours ---------- */

  function toggleOutline() {
    var ed = $('[data-editor]');
    var off = ed.classList.toggle('no-outline');
    $$('[data-action="toggle-outline"]').forEach(function (b) { b.setAttribute('aria-pressed', off ? 'false' : 'true'); });
    window.dispatchEvent(new Event('resize'));
  }

  function printPage() { try { window.print(); } catch (e) { /* printing is switched off in some embedded views */ } }

  function crumbMenu(open) {
    var menu = $('[data-crumb-menu]');
    var btn = $('[data-action="crumb-menu"]');
    var show = open === undefined ? menu.hidden : open;
    menu.hidden = !show;
    btn.setAttribute('aria-expanded', show ? 'true' : 'false');
    if (show) { var first = $('a', menu); if (first) first.focus(); }
  }

  function clock() {
    var node = $('[data-status-time]');
    if (!node) return;
    try {
      node.textContent = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }).format(new Date());
    } catch (e) { node.parentNode.hidden = true; }
  }

  /* ---------- wiring ---------- */

  function onClick(e) {
    var t = e.target;
    if (!t.closest) return;

    var act = t.closest('[data-action]');
    if (act) {
      var a = act.getAttribute('data-action');
      if (a === 'palette') { paletteOpen(); return; }
      if (a === 'palette-close') { paletteClose(); return; }
      if (a === 'toggle-outline') { toggleOutline(); return; }
      if (a === 'crumb-menu') { crumbMenu(); return; }
      if (a === 'print') { printPage(); return; }
      if (a === 'lightbox-close') { WC.lightbox.close(); return; }
      if (a === 'lightbox-prev') { WC.lightbox.step(-1); return; }
      if (a === 'lightbox-next') { WC.lightbox.step(1); return; }
    }

    var item = t.closest('.palette__item');
    if (item) { paletteRun(+item.getAttribute('data-i')); return; }

    if (t.closest('.skip')) {                       /* skip link: into the open tab, without touching the address */
      e.preventDefault();
      var here = $('#' + current);
      if (here) { try { here.focus({ preventScroll: true }); } catch (err) { here.focus(); } jump(0); }
      return;
    }

    var cp = t.closest('[data-copy]');
    if (cp) { WC.copy(cp.getAttribute('data-copy'), cp.getAttribute('data-copy-label'), cp); return; }

    var lbx = t.closest('[data-lightbox]');
    if (lbx) {
      e.preventDefault();
      var group = lbx.getAttribute('data-group');
      var nodes = group ? $$('[data-lightbox][data-group="' + group + '"]') : [lbx];
      var items = nodes.map(function (n) {
        return { src: n.getAttribute('data-lightbox'), title: n.getAttribute('data-lb-title') || '', cap: n.getAttribute('data-lb-cap') || '', alt: n.getAttribute('data-lb-alt') || '' };
      });
      WC.lightbox.open(items, Math.max(0, nodes.indexOf(lbx)), lbx);
      return;
    }

    var link = t.closest('a[href^="#"]');
    if (link) {
      if (!$('[data-crumb-menu]').hidden) crumbMenu(false);
      var hash = link.getAttribute('href');
      if (hash.length > 1 && hash === location.hash) { e.preventDefault(); route(true); }
      else if (hash === '#home' && !location.hash) { e.preventDefault(); route(true); }
      else linkAt = Date.now();
      return;
    }

    if (!t.closest('.crumbs') && !$('[data-crumb-menu]').hidden) crumbMenu(false);
  }

  function onKey(e) {
    var k = e.key;
    var mod = e.metaKey || e.ctrlKey;
    var palOpen = !$('[data-palette]').hidden;

    if (mod && (k === 'k' || k === 'K')) { e.preventDefault(); if (palOpen) paletteClose(); else paletteOpen(); return; }

    if (palOpen) {
      if (k === 'Escape') { e.preventDefault(); paletteClose(); }
      else if (k === 'ArrowDown') { e.preventDefault(); pal.sel = (pal.sel + 1) % Math.max(1, pal.shown.length); paletteRender(); }
      else if (k === 'ArrowUp') { e.preventDefault(); pal.sel = (pal.sel - 1 + pal.shown.length) % Math.max(1, pal.shown.length); paletteRender(); }
      else if (k === 'Enter') { e.preventDefault(); paletteRun(pal.sel); }
      else if (k === 'Tab') { e.preventDefault(); }
      return;
    }

    if (WC.lightbox.isOpen()) {
      if (k === 'Escape') { e.preventDefault(); WC.lightbox.close(); }
      else if (k === 'ArrowLeft') WC.lightbox.step(-1);
      else if (k === 'ArrowRight') WC.lightbox.step(1);
      else if (k === 'Tab') {
        var f = $$('button:not([hidden])', $('[data-lightbox-root]'));
        var i = f.indexOf(doc.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
      return;
    }

    if (k === 'Escape' && !$('[data-crumb-menu]').hidden) { crumbMenu(false); $('[data-action="crumb-menu"]').focus(); return; }

    var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || '')) || e.target.isContentEditable;
    if (!typing && k === '/' && !mod) { e.preventDefault(); paletteOpen(); return; }

    var tab = e.target.closest && e.target.closest('[role="tab"][data-nav]');
    if (tab && (k === 'ArrowRight' || k === 'ArrowLeft' || k === 'Home' || k === 'End')) {
      e.preventDefault();
      var i2 = ORDER.indexOf(tab.getAttribute('data-nav'));
      var n = k === 'Home' ? 0 : k === 'End' ? ORDER.length - 1 : (i2 + (k === 'ArrowRight' ? 1 : -1) + ORDER.length) % ORDER.length;
      WC.go('#' + ORDER[n]);
      var next = $('#tab-' + ORDER[n]);
      if (next) next.focus();
    }
  }

  /* The tab strip scrolls sideways where six tabs do not fit; mark the sides that still hide some. */
  function tabEdges() {
    var strip = $('.tabstrip');
    if (!strip) return;
    var max = strip.scrollWidth - strip.clientWidth;
    strip.classList.toggle('more-left', strip.scrollLeft > 6);
    strip.classList.toggle('more-right', strip.scrollLeft < max - 6);
  }

  function init() {
    var apple = /Mac|iPhone|iPad/.test(navigator.platform || '');
    $$('[data-kbd-mod]').forEach(function (n) { n.textContent = apple ? '\u2318K' : 'Ctrl K'; });
    $$('[data-tip]').forEach(function (n) { if (apple) n.setAttribute('data-tip', n.getAttribute('data-tip').replace('Ctrl K', '\u2318K')); });

    doc.addEventListener('click', onClick);
    doc.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    window.addEventListener('resize', tabEdges);
    $('.tabstrip').addEventListener('scroll', tabEdges, { passive: true });
    try { doc.fonts.ready.then(tabEdges); } catch (e) { /* the widths are checked again on the first resize or scroll */ }
    try { history.scrollRestoration = 'manual'; } catch (e) { /* the router places the page itself */ }
    window.addEventListener('hashchange', function () { var fromLink = Date.now() - linkAt < 1500; linkAt = 0; route(fromLink); });
    $('[data-palette-input]').addEventListener('input', function () { pal.sel = 0; paletteRender(); });
    $('[data-palette-list]').addEventListener('mousemove', function (e) {
      var item = e.target.closest && e.target.closest('.palette__item');
      if (!item) return;
      var i = +item.getAttribute('data-i');
      if (i !== pal.sel) {
        pal.sel = i;
        $$('.palette__item', this).forEach(function (n) { n.setAttribute('aria-selected', n === item ? 'true' : 'false'); });
      }
    });

    clock();
    setInterval(clock, 30000);
    route(false);
    tabEdges();
    root.classList.add('is-ready');
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', init);
  else init();
})();
