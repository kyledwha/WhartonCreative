/* Wharton Creative · home.js
   Landing page behaviour: the résumé tears itself apart on load, drifts with the pointer,
   and can be taped back together. */
(function () {
  'use strict';
  var WC = window.WC;

  WC.registerPage('home', function (page) {
    var resume = WC.$('[data-resume]', page);
    var btn = WC.$('[data-resume-toggle]', page);
    var label = WC.$('[data-resume-toggle-label]', page);
    if (!resume) return;

    function setState(state) {
      resume.setAttribute('data-state', state);
      var whole = state === 'whole';
      if (btn) btn.setAttribute('aria-pressed', whole ? 'true' : 'false');
      if (label) label.textContent = whole ? 'Rip it up again' : 'Tape it back together';
    }
    function toggle() { setState(resume.getAttribute('data-state') === 'whole' ? 'torn' : 'whole'); }

    if (btn) btn.addEventListener('click', toggle);
    WC.on('resume-toggle', function () {
      toggle();
      var top = WC.$('#home-resume');
      if (top && top.scrollIntoView) top.scrollIntoView({ block: 'start' });
    });

    /* intro: the page arrives whole, then rips. Skipped for reduced motion and deep links. */
    var deepLink = location.hash && location.hash !== '#home' && location.hash !== '#home-resume';
    if (!WC.reducedMotion && !deepLink) {
      resume.classList.add('no-anim');
      setState('whole');
      void resume.offsetWidth;
      setTimeout(function () {
        resume.classList.remove('no-anim');
        setState('torn');
      }, 650);
    }

    /* pointer drift: each piece moves a little, by its own depth */
    var finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (finePointer && !WC.reducedMotion) {
      var hero = WC.$('.home-hero', page);
      var raf = 0, tx = 0, ty = 0;
      hero.addEventListener('pointermove', function (e) {
        var r = resume.getBoundingClientRect();
        tx = WC.clamp((e.clientX - (r.left + r.width / 2)) / r.width, -1.2, 1.2) * 9;
        ty = WC.clamp((e.clientY - (r.top + r.height / 2)) / r.height, -1, 1) * 7;
        if (!raf) raf = requestAnimationFrame(function () {
          raf = 0;
          resume.style.setProperty('--px', tx.toFixed(1) + 'px');
          resume.style.setProperty('--py', ty.toFixed(1) + 'px');
        });
      });
      hero.addEventListener('pointerleave', function () {
        resume.style.setProperty('--px', '0px');
        resume.style.setProperty('--py', '0px');
      });
    }

    /* local time next to the location, so people know when to call */
    var timeNode = WC.$('[data-contact-time]', page);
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
