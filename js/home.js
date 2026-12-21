/* Wharton Creative · home.js
   Landing page: the prototype line-up. Six exhibits stand on a turntable that turns one place at a
   time. It moves on its own, and also by drag or swipe, the arrow keys, the arrow buttons and the
   numbered buttons. It waits while it is hovered, focused, dragged or off screen, and it does not
   move on its own at all when the visitor has asked for reduced motion. */
(function () {
  'use strict';
  var WC = window.WC;
  var $ = WC.$, $$ = WC.$$, clamp = WC.clamp;

  var DWELL = 4800;        /* how long an exhibit stays in front, in ms */
  var TURN = 900;          /* how long one place of the turn takes, in ms */
  var TILT = 0.4;          /* how far above the turntable the eye sits: 0 is level, 1 is straight down */
  var S_BACK = 0.46;       /* size of the exhibit at the back, relative to the one in front */

  function ease(u) { return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2; }
  function sizeAt(depth) { var t = (depth + 1) / 2; return S_BACK + (1 - S_BACK) * t * t; }
  function shadeAt(depth) { return 0.84 * Math.pow((1 - depth) / 2, 0.8); }
  function two(i) { return (i < 9 ? '0' : '') + (i + 1); }

  function initLineup(page) {
    var host = $('[data-lineup]', page);
    if (!host) return;
    var stage = $('[data-lineup-stage]', host);
    var items = $$('[data-lineup-item]', host);
    var n = items.length;
    if (!stage || !n) return;

    var cap = $('[data-lineup-caption]', host);
    var outNo = $('[data-lineup-no]', host), outKind = $('[data-lineup-kind]', host);
    var outName = $('[data-lineup-name]', host), outLine = $('[data-lineup-line]', host), outOpen = $('[data-lineup-open]', host);
    var dotsBox = $('[data-lineup-dots]', host), playBtn = $('[data-lineup-play]', host);
    var links = items.map(function (it) { return $('a', it); });
    var STEP = 2 * Math.PI / n;

    var phi = 0;                       /* which exhibit is in front, as a real number: whole numbers are rest positions */
    var from = 0, to = 0, t0 = 0, dur = TURN, turning = false;
    var index = 0;                     /* the exhibit the caption describes */
    var geo = null;
    var userPaused = false, hover = false, focusIn = false, visible = true, dragging = false;
    var dwell = 0, last = 0, raf = 0;
    var drag = null, swallowClick = false;
    var dots = [];
    var inFront = [];                  /* per exhibit: is it the one in front? Empty at first, so the first drawing sets every one */

    function mod(i) { return ((i % n) + n) % n; }
    function auto() { return !userPaused && !WC.reducedMotion; }
    function holding() { return hover || focusIn || dragging || !visible || WC.page !== 'home' || document.hidden; }

    /* ----- geometry: everything follows from the width of the stage ----- */

    function measure() {
      var W = stage.clientWidth;
      if (!W) return false;
      var cw = clamp(W * 0.46, 132, 310);
      host.style.setProperty('--card-w', cw.toFixed(1) + 'px');
      var ch = items[0].offsetHeight || cw * 0.75 + 30;
      var side = sizeAt(Math.cos(STEP));
      var bleed = Math.min(24, W * 0.04);                    /* the side exhibits may lean a little past the column */
      var R = Math.min((W / 2 + bleed - cw * side / 2) / Math.sin(STEP), cw);
      var top = 6;
      var ringY = top + R * TILT + ch * S_BACK;            /* the exhibit at the back touches the top of the stage */
      geo = { W: W, cw: cw, ch: ch, R: R, ringY: ringY, pitch: R * Math.sin(STEP) };
      stage.style.height = Math.round(ringY + R * TILT + 34) + 'px';
      host.style.setProperty('--R', R.toFixed(1) + 'px');
      host.style.setProperty('--tilt', String(TILT));
      host.style.setProperty('--ring-y', ringY.toFixed(1) + 'px');
      return true;
    }

    function render() {
      if (!geo) return;
      var front = mod(Math.round(phi));
      for (var i = 0; i < n; i++) {
        var a = (i - phi) * STEP, depth = Math.cos(a);
        var x = geo.R * Math.sin(a), y = geo.ringY + geo.R * TILT * depth - geo.ch;
        var it = items[i];
        it.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) scale(' + sizeAt(depth).toFixed(4) + ')';
        it.style.zIndex = String(200 + Math.round(depth * 100));
        it.style.setProperty('--shade', shadeAt(depth).toFixed(3));
        it.style.setProperty('--lean', clamp(Math.sin(a) / Math.sin(STEP), 0, 1).toFixed(3));
        var isFront = i === front;
        if (inFront[i] !== isFront) {
          inFront[i] = isFront;
          it.classList.toggle('is-front', isFront);
          links[i].tabIndex = isFront ? 0 : -1;
          if (isFront) it.removeAttribute('aria-hidden'); else it.setAttribute('aria-hidden', 'true');
        }
      }
      host.style.setProperty('--rot', (phi * 360 / n).toFixed(2) + 'deg');
    }

    /* ----- caption and numbered buttons ----- */

    function show(i) {
      index = i;
      var it = items[i];
      outNo.textContent = two(i);
      outKind.textContent = it.getAttribute('data-kind') || '';
      outName.textContent = it.getAttribute('data-name') || '';
      outLine.textContent = it.getAttribute('data-line') || '';
      outOpen.setAttribute('href', links[i].getAttribute('href'));
      dots.forEach(function (d, k) { if (k === i) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
      if (!WC.reducedMotion) {
        cap.classList.remove('is-in');
        void cap.offsetWidth;
        cap.classList.add('is-in');
      }
      progress();
    }
    function progress() {
      var p = auto() ? clamp(dwell / DWELL, 0, 1) : 1;
      if (turning) p = 0;
      if (dots[index]) dots[index].style.setProperty('--p', p.toFixed(3));
    }

    function playUi() {
      var on = auto();
      playBtn.setAttribute('aria-label', on ? 'Pause the line-up' : 'Play the line-up');
      playBtn.setAttribute('title', on ? 'Pause the line-up' : 'Play the line-up');
      var use = $('use', playBtn);
      if (use) use.setAttribute('href', on ? '#i-pause' : '#i-play');
      cap.setAttribute('aria-live', on ? 'off' : 'polite');
      host.classList.toggle('is-paused', !on);
      playBtn.hidden = !!WC.reducedMotion;
    }

    /* ----- turning ----- */

    function turnTo(target, places) {
      from = phi; to = target; t0 = performance.now(); dwell = 0;
      dur = TURN * Math.sqrt(Math.max(0.35, Math.abs(places === undefined ? to - from : places)));
      show(mod(Math.round(to)));
      if (WC.reducedMotion) { phi = to; turning = false; render(); progress(); return; }
      turning = true;
      kick();
    }
    function step(d) { turnTo(Math.round(turning ? to : phi) + d); }
    function goTo(i) {
      var here = Math.round(turning ? to : phi);
      var delta = mod(i - mod(here));
      if (delta > n / 2) delta -= n;                     /* the short way round */
      turnTo(here + delta);
    }

    function frame(now) {
      raf = 0;
      var dt = Math.min(120, now - last);
      last = now;
      if (turning) {
        var u = clamp((now - t0) / dur, 0, 1);
        phi = from + (to - from) * ease(u);
        if (u >= 1) { phi = to; turning = false; dwell = 0; }
        render();
      } else if (auto() && !holding()) {
        dwell += dt;
        if (dwell >= DWELL) step(1);
      }
      progress();
      if (turning || (auto() && !holding())) raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

    /* ----- build the numbered buttons ----- */

    items.forEach(function (it, i) {
      var b = WC.el('button', { 'class': 'lineup__dot', type: 'button', 'aria-label': 'Show ' + (i + 1) + ' of ' + n + ': ' + (it.getAttribute('data-name') || ''), text: two(i) });
      b.addEventListener('click', function () { goTo(i); });
      var li = WC.el('li', null, [b]);
      dotsBox.appendChild(li);
      dots.push(b);
      it.setAttribute('role', 'group');
      it.setAttribute('aria-roledescription', 'slide');
      it.setAttribute('aria-label', (i + 1) + ' of ' + n + ': ' + (it.getAttribute('data-name') || ''));
    });
    $('[data-lineup-prev]', host).addEventListener('click', function () { step(-1); });
    $('[data-lineup-next]', host).addEventListener('click', function () { step(1); });
    /* pressing play is a clear request, so it also lifts the hold that keyboard focus put on the line-up */
    function togglePlay() { userPaused = !userPaused; if (!userPaused) focusIn = false; dwell = 0; playUi(); progress(); kick(); }
    playBtn.addEventListener('click', togglePlay);
    WC.on('lineup-toggle', function () { if (!WC.reducedMotion) togglePlay(); });

    /* ----- pointer: drag or swipe to turn, click a side exhibit to bring it round ----- */

    stage.addEventListener('pointerdown', function (e) {
      if (e.button) return;
      drag = { id: e.pointerId, x: e.clientX, phi: turning ? phi : Math.round(phi), moved: false, vx: 0, lx: e.clientX, lt: performance.now() };
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id || !geo) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 7) return;
        drag.moved = true; dragging = true; turning = false;
        drag.phi = phi; drag.x = e.clientX; dx = 0;
        host.classList.add('is-dragging');
        try { stage.setPointerCapture(drag.id); } catch (err) { /* the pointer is already gone */ }
      }
      var now = performance.now(), dtm = Math.max(8, now - drag.lt);
      drag.vx = drag.vx * 0.6 + ((e.clientX - drag.lx) / dtm) * 0.4;
      drag.lx = e.clientX; drag.lt = now;
      phi = drag.phi - dx / geo.pitch;
      var near = mod(Math.round(phi));
      if (near !== index) show(near);
      render();
    });
    function release(e) {
      if (!drag || (e && e.pointerId !== drag.id)) return;
      var d = drag;
      drag = null;
      if (!d.moved) return;
      dragging = false;
      swallowClick = true;
      setTimeout(function () { swallowClick = false; }, 60);
      host.classList.remove('is-dragging');
      var flick = performance.now() - d.lt < 90 ? clamp(-d.vx * 220 / geo.pitch, -1.4, 1.4) : 0;     /* a quick flick carries on a little */
      var target = Math.round(phi + flick);
      turnTo(target, Math.max(0.5, Math.abs(target - phi)));
    }
    stage.addEventListener('pointerup', release);
    stage.addEventListener('pointercancel', release);
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

    host.addEventListener('click', function (e) {
      if (swallowClick) { e.preventDefault(); e.stopPropagation(); swallowClick = false; return; }
      var it = e.target.closest && e.target.closest('[data-lineup-item]');
      if (!it) return;
      var i = items.indexOf(it);
      if (i !== mod(Math.round(turning ? to : phi))) { e.preventDefault(); e.stopPropagation(); goTo(i); }
    }, true);

    host.addEventListener('keydown', function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); focusIn = true; step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); focusIn = true; step(-1); }
    });

    /* ----- when to wait ----- */

    host.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') hover = true; });
    host.addEventListener('pointerleave', function () { hover = false; kick(); });
    /* focus that came from the keyboard holds the line-up still; a mouse click on a button does not */
    host.addEventListener('focusin', function (e) {
      var byKeys = true;
      try { byKeys = e.target.matches(':focus-visible'); } catch (err) { /* older browsers: treat every focus as keyboard focus */ }
      focusIn = byKeys;
    });
    host.addEventListener('focusout', function (e) { if (!host.contains(e.relatedTarget)) { focusIn = false; kick(); } });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) kick(); });
    WC.watchVisible(stage, function (on) { visible = on; if (on) kick(); });

    function relayout() {
      if (!measure()) return;
      if (!turning && !dragging) phi = Math.round(phi);
      render();
    }
    var resizeTimer = 0;
    window.addEventListener('resize', function () {
      if (WC.page !== 'home') return;
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(relayout, 60);
    });
    WC.on('page', function (id) { if (id === 'home') { relayout(); kick(); } });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);

    host.classList.add('is-live');
    playUi();
    relayout();
    show(0);
    kick();
  }

  WC.registerPage('home', function (page) {
    initLineup(page);

    /* local time next to the location, so people know when to call */
    var timeNode = $('[data-contact-time]', page);
    function tick() {
      if (!timeNode) return;
      try {
        timeNode.textContent = 'local time ' + new Intl.DateTimeFormat('en-US', { timeZone: 'America/Denver', hour: 'numeric', minute: '2-digit' }).format(new Date());
      } catch (e) { timeNode.textContent = ''; }
    }
    tick();
    setInterval(tick, 30000);
  });
})();
