/* Wharton Creative · software.js
   The Document Manager Pro recreation (dock tabs, slide-out panels, dock menu), the codebase
   map and the sub-pixel edge illustration. Everything the demo shows is sample data. */
(function () {
  'use strict';
  var WC = window.WC;
  var $ = WC.$, $$ = WC.$$, esc = WC.esc;

  /* ---------- small helpers ---------- */

  function rgb(hex) { return [1, 3, 5].map(function (i) { return parseInt(hex.slice(i, i + 2), 16); }); }
  function mix(hex, base, t) {
    var a = rgb(hex), b = rgb(base);
    return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(a[i] * t + b[i] * (1 - t)); }).join(',') + ')';
  }
  function ico(d, cls) {
    return '<svg class="dmp-ico' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  var I = {
    mail: 'M3 6h18v12H3z M3 7l9 6 9-6',
    chat: 'M4 5h16v11H9l-5 4z',
    share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M8.6 13.5l6.8 4 M15.4 6.5l-6.8 4',
    note: 'M6 3h12v18H6z M9 8h6 M9 12h6 M9 16h4',
    server: 'M4 4h16v6H4z M4 14h16v6H4z M7 7h.01 M7 17h.01',
    erp: 'M3 21V10l6 3v-3l6 3V5h6v16z M7 17h2 M12 17h2 M17 17h2',
    people: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20a6.5 6.5 0 0 1 13 0z M16.5 11a3 3 0 1 0-1.4-5.6 M17.5 14.2A5.5 5.5 0 0 1 21.5 20h-3',
    mirror: 'M4 8h14l-3.5-3.5 M20 16H6l3.5 3.5',
    x: 'M6 6l12 12 M18 6L6 18',
    pin: 'M9 3h6l-1 6 3 3H7l3-3z M12 12v9',
    back: 'M15 5l-7 7 7 7',
    folder: 'M3 6h6l2 2h10v11H3z',
    file: 'M6 3h8l4 4v14H6z M14 3v4h4',
    reply: 'M10 8L5 12l5 4 M5 12h9a5 5 0 0 1 5 5v1',
    archive: 'M3 5h18v4H3z M5 9v10h14V9 M10 13h4',
    bin: 'M4 7h16 M9 7V4h6v3 M6 7l1 13h10l1-13',
    send: 'M4 12l16-8-6 16-3-7z',
    phone: 'M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 6a2 2 0 0 1 2-2z',
    video: 'M3 7h12v10H3z M15 11l6-4v10l-6-4',
    search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M20 20l-4-4',
    tools: 'M14 6a4 4 0 0 0-5 5l-6 6 3 3 6-6a4 4 0 0 0 5-5l-3 3-2-2z',
    download: 'M12 4v11 M7 11l5 5 5-5 M5 20h14',
    cog: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M5.6 18.4l2.1-2.1 M16.3 7.7l2.1-2.1',
    lock: 'M6 11h12v9H6z M9 11V8a3 3 0 0 1 6 0v3',
    info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M12 11v5 M12 8h.01',
    ext: 'M14 5h5v5 M19 5l-8 8 M11 7H5v12h12v-6',
    pause: 'M8 5v14 M16 5v14',
    play: 'M8 5l11 7-11 7z',
    check: 'M5 12l5 5 9-10',
    calc: 'M6 3h12v18H6z M9 7h6 M9 11h.01 M12 11h.01 M15 11h.01 M9 15h.01 M12 15h.01 M15 15h.01',
    swap: 'M4 8h13l-3-3 M20 16H7l3 3',
    drive: 'M4 14h16v5H4z M6 14l2-8h8l2 8 M8 17h.01',
    pulse: 'M3 12h4l2-6 4 12 2-6h6'
  };

  var TABS = [
    { id: 'outlook', title: 'Outlook', color: '#0F6CBD', icon: I.mail, views: ['Inbox', 'Drafts', 'Sent Items', 'Deleted Items'],
      cap: 'Outlook: the unread count sits on the tab, mail from inside the company carries a green tape, and you can reply, archive or delete without opening Outlook.' },
    { id: 'teams', title: 'Teams', color: '#5B5FC7', icon: I.chat, views: ['Chats', 'Calendar', 'Calls', 'Phone Link'],
      cap: 'Teams: chats with their unopened state, the month calendar, calls and Phone Link. Each one is a view on the rail at the right of the panel.' },
    { id: 'sharepoint', title: 'SharePoint', color: '#036C70', icon: I.share, views: ['Departments'],
      cap: 'SharePoint: the sites people actually use, browsed like folders, with the open issue count on the tab. File search sits at the bottom.' },
    { id: 'onenote', title: 'OneNote', color: '#7719AA', icon: I.note, views: ['Scratch pad', 'Notebook', 'AI'],
      cap: 'OneNote: a scratch pad that is always one click away, the full notebook tree, and a view for the AI assistant chosen in Settings.' },
    { id: 'files', title: 'File server', color: '#6B7078', icon: I.server, views: ['Engineering', 'Released', 'Projects'],
      cap: 'The file server: its top folders are the views, and the PC health watchdog lives underneath them.' },
    { id: 'erp', title: 'ERP', color: '#C8642B', icon: I.erp, dev: true,
      cap: 'In development: the tab for the ERP system is in the dock, the panel is not finished, and the application says so.' },
    { id: 'crm', title: 'CRM', color: '#B0508E', icon: I.people, dev: true,
      cap: 'In development: the tab for the CRM system is in the dock, the panel is not finished, and the application says so.' },
    { id: 'mirror', title: 'Mirror', color: '#6ABD45', icon: I.mirror, glow: '#8FDD6A', views: ['Storage', 'Activity', 'Schedule', 'Folders'],
      cap: 'Mirror: what is copied to cloud storage overnight, what is waiting for approval, and when the next night run starts.' }
  ];
  var TAB = {};
  TABS.forEach(function (t) { TAB[t.id] = t; });

  /* ---------- sample data ---------- */

  var SEED = {
    mail: [
      { id: 1, box: 'Inbox', from: 'Priya', internal: true, subj: 'Schematic set, new revision', time: '9:12 AM', unread: true,
        body: ['Printed the 11 × 17 book this morning. Two notes on the safety sheet, both small: one wire number repeats, and I could not find one door switch tag on the wiring view.', 'Otherwise this is the cleanest set we have had. Thanks for turning it around so fast.'] },
      { id: 2, box: 'Inbox', from: 'Marcus', internal: true, subj: 'EMC bay on Thursday', time: '8:47 AM', unread: true,
        body: ['The bay is booked from 8 to 12 on Thursday. I will bring both antennas and the tripod.', 'Can you have the high-activity recipe loaded before we start?'] },
      { id: 3, box: 'Inbox', from: 'Parts supplier', internal: false, subj: 'Quote: I/O modules', time: 'Yesterday', unread: true, waiting: true,
        body: ['Please find the quote for the I/O modules attached. Lead time is two weeks from order.', 'Let us know if you would like to go ahead.'] },
      { id: 4, box: 'Inbox', from: 'Dana', internal: true, subj: 'Manual review, chapter 4', time: 'Yesterday', unread: false,
        body: ['Chapter 4 reads well. One figure callout is off by one, I marked it in the review copy.'] },
      { id: 5, box: 'Inbox', from: 'Service desk', internal: true, subj: 'Document Manager Pro update', time: 'Mon', unread: false,
        body: ['The new build is in the update folder. Right-click any dock tab and choose Update when you are ready.'] },
      { id: 6, box: 'Sent Items', from: 'You', internal: true, subj: 'Re: Bench rig parts', time: 'Mon', unread: false,
        body: ['Ordered. They should land on Wednesday.'] }
    ],
    chats: [
      { id: 'floor', name: 'Assembly floor', unopened: true, reply: 'Found it, thanks.',
        msgs: [['Station 3', 'Which sheet shows the door switch wiring?'], ['Station 3', 'We have the new book open.']] },
      { id: 'priya', name: 'Priya', unopened: true, reply: 'Perfect.',
        msgs: [['Priya', 'Notes on the safety sheet are in your inbox.']] },
      { id: 'controls', name: 'Controls team', unopened: false, reply: 'Sounds good.',
        msgs: [['Marcus', 'Bay is booked for Thursday.'], ['You', 'I will have the recipe loaded.']] }
    ],
    issues: [
      ['Door switch tag missing on the wiring view', 'open'], ['Manual figure callout off by one', 'open'],
      ['Repeat wire number on the safety sheet', 'open'], ['Sensor bracket rework', 'open'], ['Label printer driver', 'closed']
    ],
    approval: true,
    paused: false,
    scratch: 'Schematic follow-ups\n- repeated wire number, safety sheet\n- door switch tag on the wiring view\n- load the high-activity recipe before Thursday',
    spPath: [],
    nasPath: {}
  };
  var SITES = {
    'Machines': { 'Drawings': ['Electrical set.pdf', 'Pneumatic layout.pdf'], 'Manuals': ['Operator manual.pdf', 'Service manual.pdf'], 'Test records': ['EMC scan plan.docx'] },
    'Document Manager': { 'Releases': ['Setup 0.17.13.exe', 'Release notes.docx'], 'Guides': ['Install guide for IT.pdf'] },
    'Engineering': { 'Standards': ['Drafting standard.pdf', 'Wire colour codes.pdf'], 'Templates': ['Title block.dwt'] },
    'Production': { 'Work instructions': ['Final test checklist.pdf'] },
    'Quality': { 'Forms': ['Inspection report.docx'] },
    'Service': { 'Field reports': ['Visit report template.docx'] }
  };
  var NAS = {
    'Engineering': { 'Drawings': ['EX-E05 gantry axes.dwg', 'EX-W05 gantry axes.dwg', 'Title block.dwt'], 'Schematic generator': ['build.py', 'sheets.json'], 'Reference': ['Panel reference mat.pdf'] },
    'Released': { 'Manuals': ['Operator manual.pdf'], 'Drawing sets': ['Electrical set.pdf'] },
    'Projects': { 'EMC pre-compliance': ['Scan plan.docx', 'Scans, week 49.zip'], 'Controller study': ['Options compared.xlsx'] }
  };
  var SEARCH = [];
  [SITES, NAS].forEach(function (tree) {
    Object.keys(tree).forEach(function (a) { Object.keys(tree[a]).forEach(function (b) { tree[a][b].forEach(function (f) { SEARCH.push([f, a + ' › ' + b]); }); }); });
  });

  /* ---------- the demo ---------- */

  function initDmp(page) {
    var host = $('[data-dmp]', page);
    if (!host) return;
    var screen = $('[data-dmp-screen]', host);
    var captionEl = $('[data-dmp-caption]', host);
    var tourBtn = $('[data-dmp-tour]', host);
    var tourLabel = $('[data-dmp-tour-label]', host);

    var S;          /* state */
    var ui = {};    /* live nodes */
    var tour = { on: false, timer: 0, step: 0 };
    var hideTimer = 0, toastTimer = 0;

    function reset() {
      S = clone(SEED);
      S.open = 'outlook';
      S.view = {};
      TABS.forEach(function (t) { S.view[t.id] = t.views ? t.views[0] : ''; });
      S.pinned = true;
      S.mailOpen = 0;
      S.replying = false;
      S.chatOpen = '';
      S.menuFor = '';
      S.overlay = '';
      S.sent = 0;
    }

    /* ----- counts on the tabs ----- */
    function counts(id) {
      if (id === 'outlook') {
        var inbox = S.mail.filter(function (m) { return m.box === 'Inbox'; });
        return { red: inbox.filter(function (m) { return m.unread; }).length, yel: inbox.filter(function (m) { return m.waiting; }).length, what: 'unread' };
      }
      if (id === 'teams') return { red: S.chats.filter(function (c) { return c.unopened; }).length, yel: 0, what: 'unopened chats' };
      if (id === 'sharepoint') return { red: S.issues.filter(function (i) { return i[1] === 'open'; }).length, yel: 0, what: 'open issues' };
      if (id === 'mirror') return { red: S.approval ? 1 : 0, yel: 0, what: 'waiting for approval' };
      return { red: 0, yel: 0, what: '' };
    }

    /* ----- skeleton, built once ----- */
    function build() {
      var dock = TABS.map(function (t) {
        return '<button class="dmp-tab" type="button" data-tab="' + t.id + '" aria-pressed="false" style="--c:' + t.color + ';--bg1:' + mix(t.color, '#2A2E35', 0.3) + ';--bg2:' + mix(t.color, '#2A2E35', 0.17) + ';--fg:' + mix(t.color, '#ffffff', 0.5) + ';--glow:' + (t.glow || '#00F5FF') + '">' +
          ico(t.icon) + '<span class="dmp-bub dmp-bub--red" data-bub="red" hidden></span><span class="dmp-bub dmp-bub--yel" data-bub="yel" hidden></span>' +
          '<span class="dmp-tip" data-tip></span></button>';
      }).join('');
      screen.innerHTML =
        '<div class="dmp-desk" data-desk>' +
          '<div class="dmp-win" aria-hidden="true"><div class="dmp-win__bar"><i></i><i></i><i></i><span>EX-E05 gantry axes.dwg</span></div>' +
            '<svg class="dmp-win__body" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice"><g class="w-grid"><path d="M0 40H400M0 80H400M0 120H400M0 160H400M0 200H400M50 0V240M100 0V240M150 0V240M200 0V240M250 0V240M300 0V240M350 0V240"/></g>' +
            '<g class="w-box"><rect x="40" y="36" width="56" height="88"/><rect x="150" y="30" width="60" height="60"/><rect x="150" y="116" width="60" height="84"/><rect x="266" y="46" width="62" height="110"/></g>' +
            '<g class="w-wire"><path d="M96 52H150M96 70H128V134H150M96 88H118V160H150M210 44H266M210 62H240V80H266M210 140H246V112H266M210 170H252V138H266"/></g></svg></div>' +
          '<div class="dmp-panel" data-panel hidden></div>' +
          '<div class="dmp-dock" data-dock role="toolbar" aria-orientation="vertical" aria-label="Dock tabs">' + dock + '</div>' +
          '<div class="dmp-menu" data-menu role="menu" aria-label="Dock menu" hidden></div>' +
          '<div class="dmp-overlay" data-overlay hidden></div>' +
          '<div class="dmp-toast" data-toast role="status" hidden></div>' +
        '</div>' +
        '<div class="dmp-task" aria-hidden="true"><span class="dmp-task__start"><i></i><i></i><i></i><i></i></span><span class="dmp-task__find">Search</span><span class="dmp-task__app"></span><span class="dmp-task__app"></span><span class="dmp-task__app dmp-task__app--on"></span>' +
          '<span class="dmp-task__clock" data-clock></span></div>';
      ui.desk = $('[data-desk]', screen);
      ui.panel = $('[data-panel]', screen);
      ui.dock = $('[data-dock]', screen);
      ui.menu = $('[data-menu]', screen);
      ui.overlay = $('[data-overlay]', screen);
      ui.toast = $('[data-toast]', screen);
      ui.clock = $('[data-clock]', screen);
      tick();
    }
    function tick() {
      if (!ui.clock) return;
      var d = new Date();
      var h = d.getHours(), m = d.getMinutes();
      ui.clock.innerHTML = ((h % 12) || 12) + ':' + (m < 10 ? '0' : '') + m + ' ' + (h < 12 ? 'AM' : 'PM') + '<br>' + (d.getMonth() + 1) + '/' + d.getDate() + '/' + d.getFullYear();
    }

    /* ----- dock ----- */
    function renderDock() {
      $$('.dmp-tab', ui.dock).forEach(function (b) {
        var t = TAB[b.getAttribute('data-tab')];
        var c = counts(t.id);
        var open = S.open === t.id;
        b.setAttribute('aria-pressed', open ? 'true' : 'false');
        b.classList.toggle('is-paused', t.id === 'mirror' && S.paused);
        var red = $('[data-bub="red"]', b), yel = $('[data-bub="yel"]', b);
        red.hidden = !c.red; red.textContent = c.red;
        yel.hidden = !c.yel; yel.textContent = c.yel;
        var tip = t.title + (t.dev ? ' — in development; click to open' : (t.id === 'mirror' && S.paused ? ' — paused (right-click to resume)' : ' — click to open; right-click for the menu'));
        $('[data-tip]', b).textContent = tip;
        b.setAttribute('aria-label', t.title + (c.red ? ', ' + c.red + ' ' + c.what : '') + (c.yel ? ', ' + c.yel + ' not yet replied' : '') + (t.dev ? ', in development' : ''));
      });
    }

    /* ----- panel views ----- */
    function empty(text) { return '<p class="dmp-empty">' + esc(text) + '</p>'; }
    function row(icon, main, sub, attrs, extra) {
      return '<button class="dmp-row" type="button" ' + (attrs || '') + '>' + ico(icon) + '<span class="dmp-row__main">' + esc(main) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span>' + (extra || '') + '</button>';
    }
    function crumbs(parts, act) {
      return '<div class="dmp-crumbs"><button class="dmp-iconbtn" type="button" data-act="' + act + '" aria-label="Back">' + ico(I.back) + '</button><span>' + parts.map(esc).join(' › ') + '</span></div>';
    }

    var VIEW = {};

    VIEW.outlook = function (view) {
      var list = S.mail.filter(function (m) { return m.box === view; });
      var cur = S.mail.filter(function (m) { return m.id === S.mailOpen && m.box === view; })[0];
      if (cur) {
        return crumbs([view, cur.subj], 'mail-back') +
          '<div class="dmp-msg' + (cur.internal ? ' is-internal' : '') + '"><div class="dmp-msg__head"><b>' + esc(cur.from) + '</b><span>' + esc(cur.time) + '</span></div>' +
          '<h4>' + esc(cur.subj) + '</h4>' + cur.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
          (S.replying
            ? '<div class="dmp-reply"><label class="sr-only" for="dmp-reply-box">Your reply</label><textarea id="dmp-reply-box" data-reply rows="3" placeholder="Write a reply"></textarea><div class="dmp-actions"><button class="dmp-btn dmp-btn--go" type="button" data-act="mail-send">' + ico(I.send) + 'Send</button><button class="dmp-btn" type="button" data-act="mail-cancel">Cancel</button></div></div>'
            : '<div class="dmp-actions">' + (view === 'Inbox' ? '<button class="dmp-btn dmp-btn--go" type="button" data-act="mail-reply">' + ico(I.reply) + 'Reply</button><button class="dmp-btn" type="button" data-act="mail-archive">' + ico(I.archive) + 'Archive</button><button class="dmp-btn" type="button" data-act="mail-delete">' + ico(I.bin) + 'Delete</button>' : '') + '</div>');
      }
      if (!list.length) return empty(view === 'Drafts' ? 'No drafts.' : 'Nothing here.');
      return '<div class="dmp-list">' + list.map(function (m) {
        return '<button class="dmp-mail' + (m.internal ? ' is-internal' : '') + (m.unread ? ' is-unread' : '') + '" type="button" data-act="mail-open" data-id="' + m.id + '">' +
          '<span class="dmp-mail__from">' + esc(m.from) + (m.waiting ? '<i class="dmp-dot" title="Not yet replied"></i>' : '') + '</span><span class="dmp-mail__time">' + esc(m.time) + '</span>' +
          '<span class="dmp-mail__subj">' + esc(m.subj) + '</span><span class="dmp-mail__prev">' + esc(m.body[0]) + '</span></button>';
      }).join('') + '</div>' + (view === 'Inbox' ? '<p class="dmp-foot"><i class="dmp-tape"></i>green tape: from inside the company</p>' : '');
    };

    VIEW.teams = function (view) {
      if (view === 'Chats') {
        var c = S.chats.filter(function (x) { return x.id === S.chatOpen; })[0];
        if (c) {
          return crumbs(['Chats', c.name], 'chat-back') + '<div class="dmp-chat" data-chat-log>' + c.msgs.map(function (m) {
            return '<div class="dmp-bubble' + (m[0] === 'You' ? ' is-me' : '') + '"><small>' + esc(m[0]) + '</small>' + esc(m[1]) + '</div>';
          }).join('') + '</div><form class="dmp-send" data-chat-form><label class="sr-only" for="dmp-chat-box">Message</label><input id="dmp-chat-box" type="text" data-chat-input placeholder="Type a message" autocomplete="off"><button class="dmp-btn dmp-btn--go" type="submit" aria-label="Send">' + ico(I.send) + '</button></form>';
        }
        return '<div class="dmp-list">' + S.chats.map(function (x) {
          var last = x.msgs[x.msgs.length - 1];
          return row(I.chat, x.name, last[0] + ': ' + last[1], 'data-act="chat-open" data-id="' + x.id + '"' + (x.unopened ? ' data-new' : ''), x.unopened ? '<i class="dmp-dot dmp-dot--red" title="Unopened"></i>' : '');
        }).join('') + '</div>';
      }
      if (view === 'Calendar') {
        var now = new Date(), y = now.getFullYear(), mo = now.getMonth(), today = now.getDate();
        var first = new Date(y, mo, 1).getDay(), days = new Date(y, mo + 1, 0).getDate();
        var busy = {}; busy[today] = 1; busy[Math.min(days, today + 2)] = 1; busy[Math.max(1, today - 3)] = 1;
        var cells = '';
        'SMTWTFS'.split('').forEach(function (d) { cells += '<span class="dmp-cal__dow">' + d + '</span>'; });
        for (var i = 0; i < first; i++) cells += '<span></span>';
        for (var d = 1; d <= days; d++) cells += '<span class="dmp-cal__day' + (d === today ? ' is-today' : '') + (busy[d] ? ' has-ev' : '') + '">' + d + '</span>';
        return '<div class="dmp-cal"><div class="dmp-cal__title">' + now.toLocaleString('en-US', { month: 'long' }) + ' ' + y + '</div><div class="dmp-cal__grid">' + cells + '</div></div>' +
          '<div class="dmp-list"><div class="dmp-ev"><b>9:30 AM</b><span>Design review, schematic set</span></div><div class="dmp-ev"><b>1:00 PM</b><span>EMC bay walk-through</span></div></div>';
      }
      if (view === 'Calls') {
        return '<div class="dmp-field"><label class="sr-only" for="dmp-call-box">Number, name or email</label><input id="dmp-call-box" type="text" data-call-input placeholder="Number, name or email" autocomplete="off"></div>' +
          '<div class="dmp-actions"><button class="dmp-btn dmp-btn--go" type="button" data-act="call">' + ico(I.phone) + 'Call</button><button class="dmp-btn" type="button" data-act="call" data-video="1">' + ico(I.video) + 'Video call</button></div>' +
          '<p class="dmp-say" data-call-say></p><p class="dmp-sub">People you work with</p><div class="dmp-list">' +
          ['Priya', 'Marcus', 'Dana'].map(function (n) { return row(I.phone, n, 'Teams call', 'data-act="call" data-who="' + n + '"'); }).join('') + '</div>';
      }
      return '<p class="dmp-lede">Calls and texts from your phone, through Microsoft Phone Link.</p><div class="dmp-actions"><button class="dmp-btn dmp-btn--go" type="button" data-act="demo-only">Open Phone Link beside this panel</button></div>';
    };

    function tree(rootName, data, path, actOpen, actBack, rootRows) {
      if (!path.length) return rootRows();
      var site = data[path[0]];
      if (path.length === 1) {
        return crumbs([rootName, path[0]], actBack) + '<div class="dmp-list">' + Object.keys(site).map(function (f) {
          return row(I.folder, f, site[f].length + (site[f].length === 1 ? ' file' : ' files'), 'data-act="' + actOpen + '" data-name="' + esc(f) + '"');
        }).join('') + '</div>';
      }
      return crumbs([path[0], path[1]], actBack) + '<div class="dmp-list">' + site[path[1]].map(function (f) {
        return row(I.file, f, 'Copy path', 'data-act="copy-path"');
      }).join('') + '</div>';
    }

    VIEW.sharepoint = function () {
      var body;
      if (S.spPath[0] === 'Issue Tracker') {
        body = crumbs(['Departments', 'Issue Tracker'], 'sp-back') + '<div class="dmp-list">' + S.issues.map(function (it, n) {
          return '<div class="dmp-issue"><span>' + esc(it[0]) + '</span>' + (it[1] === 'open'
            ? '<button class="dmp-chip dmp-chip--open" type="button" data-act="issue-close" data-n="' + n + '" title="Mark closed">open</button>'
            : '<span class="dmp-chip">closed</span>') + '</div>';
        }).join('') + '</div>';
      } else {
        body = tree('Departments', SITES, S.spPath, 'sp-open', 'sp-back', function () {
          var open = counts('sharepoint').red;
          return '<div class="dmp-list">' + row(I.share, 'Machines', 'site', 'data-act="sp-open" data-name="Machines"') +
            row(I.note, 'Issue Tracker', 'list', 'data-act="sp-open" data-name="Issue Tracker"', open ? '<i class="dmp-count">' + open + ' open</i>' : '') +
            row(I.share, 'Document Manager', 'site', 'data-act="sp-open" data-name="Document Manager"') +
            '<p class="dmp-sub">Department sites</p>' +
            ['Engineering', 'Production', 'Quality', 'Service'].map(function (n) { return row(I.folder, n, 'site', 'data-act="sp-open" data-name="' + n + '"'); }).join('') + '</div>';
        });
      }
      return body + '<div class="dmp-everything"><label class="sr-only" for="dmp-find-box">Search files</label>' + ico(I.search) + '<input id="dmp-find-box" type="text" data-find placeholder="Search files on this PC and mapped drives" autocomplete="off"></div><div class="dmp-found" data-found></div>';
    };

    VIEW.onenote = function (view) {
      if (view === 'Scratch pad') {
        return '<div class="dmp-ribbon"><b>Home</b><span>Insert</span><i></i><em>B</em><em><u>U</u></em><em>•</em></div>' +
          '<label class="sr-only" for="dmp-scratch">Scratch pad</label><textarea id="dmp-scratch" class="dmp-scratch" data-scratch spellcheck="false">' + esc(S.scratch) + '</textarea><p class="dmp-foot">One page that is always here. In the app you can drop files on it.</p>';
      }
      if (view === 'Notebook') {
        return '<div class="dmp-nb"><details open><summary>Engineering notebook</summary><details open><summary>Schematics</summary><p>Schematic follow-ups</p><p>Safety circuit review</p></details><details><summary>EMC</summary><p>Scan plan</p><p>Antenna positions</p></details><details><summary>Meetings</summary><p>Design review</p></details></details></div>';
      }
      return '<p class="dmp-lede">Chat with the AI agent. Settings changes which one.</p>' + empty('In the app this view hosts the chosen assistant in an embedded browser. It is left empty in the web demo.');
    };

    VIEW.files = function (view) {
      var path = S.nasPath[view] || [];
      var data = {}; data[view] = NAS[view];
      var body;
      if (!path.length) {
        body = '<div class="dmp-list">' + Object.keys(NAS[view]).map(function (f) {
          return row(I.folder, f, NAS[view][f].length + (NAS[view][f].length === 1 ? ' file' : ' files'), 'data-act="nas-open" data-name="' + esc(f) + '"');
        }).join('') + '</div>';
      } else {
        body = crumbs([view, path[0]], 'nas-back') + '<div class="dmp-list">' + NAS[view][path[0]].map(function (f) { return row(I.file, f, 'Copy path', 'data-act="copy-path"'); }).join('') + '</div>';
      }
      return body + '<div class="dmp-health"><span class="dmp-sub">' + ico(I.pulse) + 'Health</span>' +
        '<div class="dmp-meter"><span>CPU</span><i style="--v:14%"></i><b>14%</b></div><div class="dmp-meter"><span>RAM</span><i style="--v:41%"></i><b>41%</b></div><div class="dmp-meter"><span>Disk</span><i style="--v:63%"></i><b>63%</b></div></div>';
    };

    VIEW.mirror = function (view) {
      if (view === 'Storage') {
        return (S.paused ? '<p class="dmp-warn">' + ico(I.pause) + 'The mirror is paused. Right-click the tab to resume.</p>' : '') +
          (S.approval ? '<div class="dmp-approve"><b>1 large file is waiting for your approval</b><span>Line scan capture.zip · 7.4 GB</span><div class="dmp-actions"><button class="dmp-btn dmp-btn--go" type="button" data-act="approve">' + ico(I.check) + 'Approve</button><button class="dmp-btn" type="button" data-act="approve">Leave out</button></div></div>' : '') +
          '<div class="dmp-list"><div class="dmp-mirror"><span>Engineering</span><em>up to date</em></div><div class="dmp-mirror"><span>Released</span><em>up to date</em></div><div class="dmp-mirror"><span>Projects</span><em' + (S.approval ? ' class="is-wait">1 waiting' : '>up to date') + '</em></div></div>';
      }
      if (view === 'Activity') {
        var v = [38, 12, 55, 71, 20, 9, 46];
        return '<p class="dmp-sub">Backed up per night, last week</p><div class="dmp-bars">' + v.map(function (n, i) { return '<span style="--v:' + n + '%"><i></i><small>' + 'MTWTFSS'.charAt(i) + '</small></span>'; }).join('') + '</div>' +
          '<p class="dmp-sub">By file type</p><div class="dmp-types"><span style="--v:52%">drawings</span><span style="--v:31%">documents</span><span style="--v:17%">images</span></div>';
      }
      if (view === 'Schedule') {
        return '<div class="dmp-kv"><span>Night window</span><b>11:00 PM to 4:00 AM</b><span>Next run</span><b>' + (S.paused ? 'paused' : 'tonight') + '</b></div>' +
          '<div class="dmp-actions"><button class="dmp-btn' + (S.paused ? ' dmp-btn--go' : '') + '" type="button" data-act="pause">' + ico(S.paused ? I.play : I.pause) + (S.paused ? 'Resume mirroring' : 'Pause mirroring') + '</button></div>' +
          '<p class="dmp-sub">Rules in effect</p><div class="dmp-list"><div class="dmp-mirror"><span>Very large files</span><em>ask first</em></div><div class="dmp-mirror"><span>Temporary files</span><em>left out</em></div></div>';
      }
      return '<p class="dmp-sub">Mirrored</p><div class="dmp-list">' + ['Engineering', 'Released', 'Projects'].map(function (n) { return row(I.folder, n, 'to cloud storage'); }).join('') + '</div><p class="dmp-sub">Left out</p><div class="dmp-list">' + row(I.folder, 'Temp', 'never mirrored') + '</div>';
    };

    function renderPanel(focusFirst) {
      var t = TAB[S.open];
      if (!t) { ui.panel.hidden = true; ui.panel.innerHTML = ''; ui.shown = ''; return; }
      var view = S.view[t.id];
      var body;
      if (t.dev) {
        body = '<div class="dmp-view"><div class="dmp-soon">' + ico(t.icon) + '<b>' + esc(t.title) + '</b><span>Coming soon</span><p>This tab is in development. The dock already has its place, and the panel will follow.</p></div></div>';
      } else {
        body = '<div class="dmp-view" data-view>' + VIEW[t.id](view) + '</div>' +
          '<div class="dmp-rail" role="tablist" aria-orientation="vertical" aria-label="' + esc(t.title) + ' views">' + t.views.map(function (v) {
            return '<button class="dmp-rail__btn" type="button" role="tab" aria-selected="' + (v === view ? 'true' : 'false') + '" data-act="view" data-view="' + esc(v) + '"><span>' + esc(v) + '</span></button>';
          }).join('') + '</div>';
      }
      ui.panel.style.setProperty('--c', t.color);
      ui.panel.style.setProperty('--band', mix(t.color, '#101316', 0.66));
      ui.panel.innerHTML = '<div class="dmp-band"><span class="dmp-band__title">' + esc(t.title) + (view ? ' · ' + esc(view) : '') + '</span>' +
        '<button class="dmp-iconbtn" type="button" data-act="pin" aria-pressed="' + (S.pinned ? 'true' : 'false') + '" title="Pin: keep the panel open when the pointer leaves it" aria-label="Pin the panel open">' + ico(I.pin) + '</button>' +
        '<button class="dmp-iconbtn" type="button" data-act="close" title="Close (Esc)" aria-label="Close the panel">' + ico(I.x) + '</button></div><div class="dmp-body">' + body + '</div>';
      if (ui.shown !== t.id) { ui.panel.classList.remove('is-in'); void ui.panel.offsetWidth; ui.panel.classList.add('is-in'); }
      ui.shown = t.id;
      ui.panel.hidden = false;
      if (focusFirst) { var f = $('.dmp-view button, .dmp-view input, .dmp-view textarea', ui.panel); if (f) f.focus({ preventScroll: true }); }
    }

    function render(opts) {
      renderDock();
      renderPanel(opts && opts.focus);
      var t = TAB[S.open];
      captionEl.textContent = t ? t.cap : 'Click a tab in the lower right corner to open its panel. Right-click a tab for the dock menu.';
    }

    /* ----- toast, menu, overlays ----- */
    function toast(msg) {
      ui.toast.textContent = msg;
      ui.toast.hidden = false;
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { ui.toast.hidden = true; }, 2800);
    }
    var DEMO = 'Not part of the web demo.';

    function openMenu(id, x, y) {
      var t = TAB[id] || TAB[S.open] || TABS[0];
      S.menuFor = t.id;
      function item(label, icon, act) { return '<button class="dmp-menu__item" type="button" role="menuitem" data-menu-act="' + act + '">' + ico(icon) + '<span>' + esc(label) + '</span></button>'; }
      ui.menu.innerHTML = (t.id === 'mirror' ? item(S.paused ? 'Resume mirroring' : 'Pause mirroring', S.paused ? I.play : I.pause, 'pause') + '<hr>' : '') +
        item('Open ' + t.title, I.ext, 'open-app') + '<hr>' + item('Tools', I.tools, 'tools') + item('Update', I.download, 'update') + item('Settings', I.cog, 'demo') +
        item('Uninstall', I.bin, 'demo') + item('Privacy settings', I.lock, 'demo') + item('Program info', I.info, 'info') + item('Submit feedback', I.send, 'demo') + '<hr>' + item('Close', I.x, 'quit');
      ui.menu.hidden = false;
      var d = ui.desk.getBoundingClientRect();
      var mw = ui.menu.offsetWidth, mh = ui.menu.offsetHeight;
      ui.menu.style.left = Math.max(6, Math.min(x - d.left - mw, d.width - mw - 6)) + 'px';
      ui.menu.style.top = Math.max(6, Math.min(y - d.top - mh + 20, d.height - mh - 6)) + 'px';
      $('.dmp-menu__item', ui.menu).focus({ preventScroll: true });
    }
    function closeMenu() { if (!ui.menu.hidden) { ui.menu.hidden = true; S.menuFor = ''; } }

    function openOverlay(kind) {
      S.overlay = kind;
      var html = '';
      if (kind === 'tools') {
        html = '<div class="dmp-ov__bar"><b>Tools</b><button class="dmp-iconbtn" type="button" data-act="ov-close" aria-label="Close">' + ico(I.x) + '</button></div><div class="dmp-tools">' +
          [['Calculator', I.calc, 'A graphing calculator'], ['Convert', I.swap, 'Images, PDFs, Office files, DWG and DXF'], ['File organizer', I.folder, 'Two folders side by side: copy or move between them'], ['Map drives', I.drive, 'Map the shared drives in one click'], ['Health check', I.pulse, 'Windows Update, Defender and disk space']].map(function (x) {
            return '<button class="dmp-tool" type="button" data-act="demo-only">' + ico(x[1]) + '<b>' + x[0] + '</b><span>' + x[2] + '</span></button>';
          }).join('') + '</div>';
      } else if (kind === 'update') {
        html = '<div class="dmp-ov__bar"><b>Update ready</b><button class="dmp-iconbtn" type="button" data-act="ov-close" aria-label="Close">' + ico(I.x) + '</button></div><div class="dmp-ov__body"><p data-update-text>Version 0.17.14 (you have 0.17.13)</p><div class="dmp-actions"><button class="dmp-btn dmp-btn--go" type="button" data-act="update-now">' + ico(I.download) + 'Update now</button><button class="dmp-btn" type="button" data-act="ov-close">Later</button></div><p class="dmp-foot">Sample version number. In the app, new builds are picked up from a shared update folder.</p></div>';
      } else {
        html = '<div class="dmp-ov__bar"><b>Program info</b><button class="dmp-iconbtn" type="button" data-act="ov-close" aria-label="Close">' + ico(I.x) + '</button></div><div class="dmp-ov__body"><div class="dmp-kv"><span>Program</span><b>Document Manager Pro</b><span>Version</span><b>0.17.13</b><span>Built with</span><b>C#, .NET 8, WPF</b><span>Size</span><b>28,231 lines in 102 files</b><span>Sign-in</span><b>Windows account broker</b></div></div>';
      }
      ui.overlay.innerHTML = '<div class="dmp-ov" role="dialog" aria-label="' + (kind === 'tools' ? 'Tools' : kind === 'update' ? 'Update ready' : 'Program info') + '">' + html + '</div>';
      ui.overlay.hidden = false;
      $('button', ui.overlay).focus({ preventScroll: true });
    }
    function closeOverlay() { if (!ui.overlay.hidden) { ui.overlay.hidden = true; ui.overlay.innerHTML = ''; S.overlay = ''; } }

    /* ----- actions ----- */
    function openTab(id, opts) {
      closeMenu();
      if (S.open === id && !(opts && opts.keep)) S.open = '';
      else S.open = id;
      S.mailOpen = 0; S.replying = false;
      render(opts);
    }
    function setPaused(p) {
      S.paused = p;
      toast(p ? 'The mirror is paused. Right-click the tab to resume.' : 'The mirror is running again.');
      render();
    }

    function act(a, node) {
      var t = TAB[S.open];
      switch (a) {
        case 'close': S.open = ''; render(); break;
        case 'pin': S.pinned = !S.pinned; render(); toast(S.pinned ? 'Pinned: the panel stays open.' : 'Unpinned: the panel closes when the pointer leaves it.'); break;
        case 'view': S.view[t.id] = node.getAttribute('data-view'); S.mailOpen = 0; S.replying = false; S.chatOpen = ''; render(); var sel = $('.dmp-rail__btn[aria-selected="true"]', ui.panel); if (sel) sel.focus({ preventScroll: true }); break;
        case 'mail-open': {
          var id = +node.getAttribute('data-id');
          S.mail.forEach(function (m) { if (m.id === id) m.unread = false; });
          S.mailOpen = id; S.replying = false; render({ focus: true }); break;
        }
        case 'mail-back': S.mailOpen = 0; S.replying = false; render({ focus: true }); break;
        case 'mail-reply': S.replying = true; render(); var box = $('[data-reply]', ui.panel); if (box) box.focus({ preventScroll: true }); break;
        case 'mail-cancel': S.replying = false; render({ focus: true }); break;
        case 'mail-send': {
          var txt = ($('[data-reply]', ui.panel).value || '').trim();
          if (!txt) { toast('Write something first.'); break; }
          var src = S.mail.filter(function (m) { return m.id === S.mailOpen; })[0];
          src.waiting = false;
          S.sent += 1;
          S.mail.unshift({ id: 100 + S.sent, box: 'Sent Items', from: 'You', internal: true, subj: 'Re: ' + src.subj, time: 'Now', unread: false, body: [txt] });
          S.replying = false; S.mailOpen = 0; render({ focus: true }); toast('Sent. It is in Sent Items. (Demo: nothing left this page.)'); break;
        }
        case 'mail-archive':
        case 'mail-delete': {
          var gone = S.mail.filter(function (m) { return m.id === S.mailOpen; })[0];
          if (a === 'mail-delete') { gone.box = 'Deleted Items'; gone.unread = false; gone.waiting = false; }
          else S.mail.splice(S.mail.indexOf(gone), 1);
          S.mailOpen = 0; render({ focus: true }); toast(a === 'mail-delete' ? 'Moved to Deleted Items.' : 'Archived.'); break;
        }
        case 'chat-open': S.chatOpen = node.getAttribute('data-id'); S.chats.forEach(function (c) { if (c.id === S.chatOpen) c.unopened = false; }); render(); var ci = $('[data-chat-input]', ui.panel); if (ci) ci.focus({ preventScroll: true }); break;
        case 'chat-back': S.chatOpen = ''; render({ focus: true }); break;
        case 'call': {
          var say = $('[data-call-say]', ui.panel);
          var who = node.getAttribute('data-who') || ($('[data-call-input]', ui.panel).value || '').trim();
          if (!who) { say.textContent = 'Type a number, a name or an email first.'; break; }
          say.textContent = (node.getAttribute('data-video') ? 'Video call to ' : 'Call to ') + who + ': in the app this starts in Teams. Nothing was dialled here.'; break;
        }
        case 'sp-open': S.spPath.push(node.getAttribute('data-name')); render({ focus: true }); break;
        case 'sp-back': S.spPath.pop(); render({ focus: true }); break;
        case 'issue-close': S.issues[+node.getAttribute('data-n')][1] = 'closed'; render(); toast('Issue closed. The count on the tab went down.'); break;
        case 'nas-open': S.nasPath[S.view.files] = [node.getAttribute('data-name')]; render({ focus: true }); break;
        case 'nas-back': S.nasPath[S.view.files] = []; render({ focus: true }); break;
        case 'copy-path': toast('Path copied. (Demo: your clipboard was not touched.)'); break;
        case 'approve': S.approval = false; render(); toast('Done. Nothing is waiting for approval.'); break;
        case 'pause': setPaused(!S.paused); break;
        case 'demo-only': toast(DEMO); break;
        case 'ov-close': closeOverlay(); break;
        case 'update-now': {
          var p = $('[data-update-text]', ui.overlay);
          p.textContent = 'Installing 0.17.14: the installer builds it (a few minutes), then restarts the bar.';
          node.disabled = true;
          setTimeout(function () { if (S.overlay === 'update') { closeOverlay(); toast('Demo only: nothing was installed.'); } }, 1900);
          break;
        }
      }
    }
    function menuAct(a) {
      var id = S.menuFor;
      closeMenu();
      if (a === 'pause') setPaused(!S.paused);
      else if (a === 'open-app') toast('In the app this opens ' + TAB[id].title + ' itself.');
      else if (a === 'tools') openOverlay('tools');
      else if (a === 'update') openOverlay('update');
      else if (a === 'info') openOverlay('info');
      else if (a === 'quit') toast('In the app, Close quits the bar. The demo stays put.');
      else toast(DEMO);
    }

    /* ----- tour ----- */
    var TOUR = [['outlook', 'Inbox'], ['teams', 'Chats'], ['teams', 'Calendar'], ['sharepoint', 'Departments'], ['onenote', 'Scratch pad'], ['files', 'Engineering'], ['mirror', 'Storage'], ['mirror', 'Activity']];
    function tourStep() {
      var s = TOUR[tour.step % TOUR.length];
      S.open = s[0]; S.view[s[0]] = s[1]; S.mailOpen = 0; S.replying = false; S.chatOpen = ''; S.spPath = [];
      closeMenu(); closeOverlay(); render();
      tour.step += 1;
      if (tour.step >= TOUR.length) { stopTour(); return; }
      tour.timer = setTimeout(tourStep, 3400);
    }
    function startTour() { tour.on = true; tour.step = 0; tourLabel.textContent = 'Stop the tour'; tourBtn.setAttribute('aria-pressed', 'true'); tourStep(); }
    function stopTour() { if (!tour.on) return; tour.on = false; clearTimeout(tour.timer); tourLabel.textContent = 'Take the tour'; tourBtn.setAttribute('aria-pressed', 'false'); }

    /* ----- wiring ----- */
    reset();
    build();
    render();
    setInterval(tick, 30000);

    tourBtn.addEventListener('click', function () { if (tour.on) stopTour(); else startTour(); });
    $('[data-dmp-reset]', host).addEventListener('click', function () { stopTour(); closeMenu(); closeOverlay(); reset(); render(); toast('Demo reset.'); });
    $('[data-dmp-menu-btn]', host).addEventListener('click', function (e) {
      stopTour();
      e.stopPropagation();
      if (!ui.menu.hidden) { closeMenu(); return; }
      var b = $('.dmp-tab[data-tab="' + (S.open || 'outlook') + '"]', ui.dock).getBoundingClientRect();
      openMenu(S.open || 'outlook', b.left - 6, b.top + b.height / 2);
    });

    screen.addEventListener('pointerdown', stopTour);
    screen.addEventListener('click', function (e) {
      var m = e.target.closest('[data-menu-act]');
      if (m) { menuAct(m.getAttribute('data-menu-act')); return; }
      if (!ui.menu.hidden && !e.target.closest('[data-menu]')) closeMenu();
      var tab = e.target.closest('.dmp-tab');
      if (tab) { openTab(tab.getAttribute('data-tab')); return; }
      var a = e.target.closest('[data-act]');
      if (a) { act(a.getAttribute('data-act'), a); return; }
      if (e.target === ui.overlay) closeOverlay();
    });
    screen.addEventListener('contextmenu', function (e) {
      var tab = e.target.closest('.dmp-tab');
      if (!tab) return;
      e.preventDefault();
      stopTour();
      openMenu(tab.getAttribute('data-tab'), e.clientX, e.clientY);
    });
    screen.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-chat-form]');
      if (!f) return;
      e.preventDefault();
      var input = $('[data-chat-input]', f), txt = (input.value || '').trim();
      var c = S.chats.filter(function (x) { return x.id === S.chatOpen; })[0];
      if (!txt || !c) return;
      c.msgs.push(['You', txt]);
      render();
      var again = $('[data-chat-input]', ui.panel); if (again) again.focus({ preventScroll: true });
      var log = $('[data-chat-log]', ui.panel); if (log) log.scrollTop = log.scrollHeight;
      if (c.reply) {
        var canned = c.reply, who = c.msgs[0][0];
        c.reply = '';
        setTimeout(function () {
          c.msgs.push([who, canned]);
          if (S.open === 'teams' && S.chatOpen === c.id) {
            var keep = $('[data-chat-input]', ui.panel), val = keep ? keep.value : '', had = document.activeElement === keep;
            render();
            var box = $('[data-chat-input]', ui.panel); if (box) { box.value = val; if (had) box.focus({ preventScroll: true }); }
            var lg = $('[data-chat-log]', ui.panel); if (lg) lg.scrollTop = lg.scrollHeight;
          }
        }, 1300);
      }
    });
    screen.addEventListener('input', function (e) {
      if (e.target.matches('[data-scratch]')) { S.scratch = e.target.value; return; }
      if (e.target.matches('[data-find]')) {
        var q = e.target.value.trim().toLowerCase(), out = $('[data-found]', ui.panel);
        if (q.length < 2) { out.innerHTML = ''; return; }
        var hits = SEARCH.filter(function (x) { return x[0].toLowerCase().indexOf(q) >= 0; }).slice(0, 4);
        out.innerHTML = hits.length ? hits.map(function (x) { return '<div class="dmp-hit">' + ico(I.file) + '<span>' + esc(x[0]) + '<small>' + esc(x[1]) + '</small></span></div>'; }).join('') : '<p class="dmp-empty">No matches.</p>';
      }
    });
    screen.addEventListener('keydown', function (e) {
      stopTour();
      var k = e.key;
      var tab = e.target.closest && e.target.closest('.dmp-tab');
      if (k === 'Escape') {
        if (!ui.menu.hidden) { var back = $('.dmp-tab[data-tab="' + S.menuFor + '"]', ui.dock); closeMenu(); if (back) back.focus({ preventScroll: true }); e.stopPropagation(); }
        else if (!ui.overlay.hidden) { closeOverlay(); e.stopPropagation(); }
        else if (S.open && ui.panel.contains(e.target)) { var id = S.open; S.open = ''; render(); $('.dmp-tab[data-tab="' + id + '"]', ui.dock).focus({ preventScroll: true }); e.stopPropagation(); }
        return;
      }
      if (!ui.menu.hidden && (k === 'ArrowDown' || k === 'ArrowUp')) {
        e.preventDefault();
        var items = $$('.dmp-menu__item', ui.menu), i = items.indexOf(document.activeElement);
        items[(i + (k === 'ArrowDown' ? 1 : -1) + items.length) % items.length].focus({ preventScroll: true });
        return;
      }
      if (tab && (k === 'ArrowDown' || k === 'ArrowUp')) {
        e.preventDefault();
        var tabs = $$('.dmp-tab', ui.dock), n = tabs.indexOf(tab);
        tabs[(n + (k === 'ArrowDown' ? 1 : -1) + tabs.length) % tabs.length].focus({ preventScroll: true });
        return;
      }
      if (tab && (k === 'ContextMenu' || (k === 'F10' && e.shiftKey))) {
        e.preventDefault();
        var r = tab.getBoundingClientRect();
        openMenu(tab.getAttribute('data-tab'), r.left - 6, r.top + r.height / 2);
      }
    });
    /* unpinned panels behave like the app: they close when the pointer leaves */
    screen.addEventListener('pointerleave', function () {
      if (S.pinned || !S.open) return;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () { if (!S.pinned && S.open && !screen.matches(':hover')) { S.open = ''; render(); } }, 700);
    });
    WC.on('page', function (id) { if (id !== 'software') stopTour(); });
  }

  /* ---------- codebase map ---------- */

  var PARTS = {
    flyouts: ['36 files · 12,388 lines', 'Flyout panels', 'One class per panel: Outlook, Teams, SharePoint, OneNote, folders, search, the converter, a graphing calculator, a notepad, a terminal and the health view. Each builds its own interface and asks a service for data, so a panel can be rewritten without touching its neighbours.', ['SharePoint panel · 1,365', 'OneNote panel · 1,191', 'Outlook panel · 818', 'Teams panel · 714']],
    shell: ['12 files · 3,324 lines', 'Shell and theme', 'The part that owns the screen edge: the bar window, the base class every flyout inherits, the native Windows calls for docking and monitors, and one theme file that every panel draws from.', ['Bar window · 1,000', 'Shared context · 442', 'Theme · 380', 'Health · 308']],
    dock: ['9 files · 3,140 lines', 'Dock tabs', 'The stack of tabs in the corner and the rail that switches views inside a panel. It decides which panel opens, paints the count bubbles and keeps the tabs clear of the taskbar.', ['Tabs window · 897', 'Dock windows · 442', 'Dock views · 425', 'OneNote dock · 344']],
    m365: ['15 files · 2,458 lines', 'Microsoft 365 services', 'Sign-in through the Windows account broker, one Graph client with paging and throttling retries, and a service each for Outlook, Teams, SharePoint, OneNote and the calendar. A hub refreshes the bubble counts every 60 seconds.', ['SharePoint service · 320', 'Outlook service · 275', 'Graph client · 233', 'OneNote service · 171']],
    convert: ['11 files · 2,263 lines', 'Converters', 'Image, PDF, Office, vector and CAD conversion behind one small interface, including a renderer that turns drawings into PDF and a reader for layered image files.', ['Drawing to PDF · 531', 'Layered image reader · 269', 'SVG to PDF · 219', 'CAD converter · 209']],
    overlay: ['6 files · 2,067 lines', 'Overlay windows', 'The larger windows that open over the desktop: the tools window with its file organizer and drive mapping, settings and program information.', ['Overlay window · 732', 'Tools window · 510', 'Settings · 323']],
    tray: ['4 files · 1,213 lines', 'Tray and corner tabs', 'The tray icon, the corner tabs window, a communications bar and a watcher that notices finished downloads.', ['Corner tabs · 548', 'Communications bar · 304', 'Tray icon · 242']],
    platform: ['6 files · 777 lines', 'Platform', 'Everything about running on many desks: finding and installing updates, counting which tools are actually used, and reaching the file server.', ['File server client · 183', 'Update service · 145', 'Usage tracker · 135']],
    entry: ['3 files · 601 lines', 'Entry and test window', 'Application start-up, plus a test window that exercises every Microsoft 365 call so the connection can be proven before a panel is built on it.', ['Test window · 384', 'Pointers · 115', 'App start · 102']]
  };

  function initCodemap(page) {
    var host = $('[data-codemap]', page);
    if (!host) return;
    var kick = $('[data-codemap-kicker]', page), title = $('[data-codemap-title]', page), text = $('[data-codemap-text]', page), chips = $('[data-codemap-chips]', page);
    function pick(btn) {
      var p = PARTS[btn.getAttribute('data-part')];
      if (!p) return;
      $$('.codemap__row', host).forEach(function (b) { b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'); });
      kick.textContent = '// ' + p[0];
      title.textContent = p[1];
      text.textContent = p[2];
      chips.innerHTML = p[3].map(function (c) { return '<li class="chip">' + esc(c) + '</li>'; }).join('');
    }
    host.addEventListener('click', function (e) { var b = e.target.closest('.codemap__row'); if (b) pick(b); });
  }

  /* ---------- sub-pixel edge illustration ---------- */

  function initEdge(page) {
    var host = $('[data-edge]', page);
    if (!host) return;
    var cv = $('[data-edge-canvas]', host);
    var ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return;
    var posIn = $('[data-edge-pos]', host), noiseIn = $('[data-edge-noise]', host);
    var outTrue = $('[data-edge-true]', host), outEst = $('[data-edge-est]', host), outErr = $('[data-edge-err]', host);
    var N = 24, W = cv.width, H = cv.height, PX = W / N;
    var SIG = 1.15;

    /* fixed noise pattern, so dragging the edge does not make the picture flicker */
    var seed = 20261220, NOISE = [];
    function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (var i = 0; i < N; i++) NOISE.push((rnd() + rnd() + rnd() + rnd() - 2) * 0.87);

    function phi(z) {                      /* standard normal CDF */
      var t = 1 / (1 + 0.2316419 * Math.abs(z));
      var d = 0.3989423 * Math.exp(-z * z / 2);
      var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
      return z > 0 ? 1 - p : p;
    }
    function setFill(el) { el.style.setProperty('--fill', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }

    function draw() {
      var p = posIn.value / 100, noise = noiseIn.value / 1000;
      var eff = Math.sqrt(SIG * SIG + 1 / 12);
      var v = [], k;
      for (k = 0; k < N; k++) v.push(Math.min(1, Math.max(0, 0.12 + 0.76 * phi((k + 0.5 - p) / eff) + NOISE[k] * noise)));
      /* estimator: centroid of the brightness gradient around its peak */
      var g = [], best = 0;
      for (k = 0; k < N - 1; k++) { g.push(v[k + 1] - v[k]); if (g[k] > g[best]) best = k; }
      var num = 0, den = 0;
      for (k = Math.max(0, best - 4); k <= Math.min(N - 2, best + 4); k++) { var w = Math.max(0, g[k]); num += (k + 1) * w; den += w; }
      var est = den ? num / den : p;

      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#1b1c1e'; ctx.fillRect(0, 0, W, H);
      var stripY = 58, stripH = 128;
      for (k = 0; k < N; k++) {
        var c = Math.round(26 + v[k] * 214);
        ctx.fillStyle = 'rgb(' + c + ',' + c + ',' + c + ')';
        ctx.fillRect(k * PX, stripY, PX, stripH);
      }
      ctx.strokeStyle = 'rgba(27,28,30,0.55)'; ctx.lineWidth = 2; ctx.beginPath();
      for (k = 1; k < N; k++) { ctx.moveTo(k * PX, stripY); ctx.lineTo(k * PX, stripY + stripH); }
      ctx.stroke();
      ctx.font = '500 23px "JetBrains Mono", ui-monospace, monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#8b8b8b';
      for (k = 0; k < N; k += 4) ctx.fillText(String(k), (k + 0.5) * PX, stripY + stripH + 30);
      ctx.textAlign = 'left'; ctx.fillText('camera pixels', 6, 36);

      /* brightness plot */
      var top = 286, bot = 492;
      function y(val) { return bot - val * (bot - top); }
      ctx.strokeStyle = '#333333'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, bot + 0.5); ctx.lineTo(W, bot + 0.5); ctx.moveTo(0, top + 0.5); ctx.lineTo(W, top + 0.5); ctx.stroke();
      ctx.fillStyle = '#8b8b8b'; ctx.fillText('brightness of each pixel', 6, top - 16);
      ctx.strokeStyle = 'rgba(204,204,204,0.35)'; ctx.lineWidth = 2; ctx.beginPath();
      for (var x = 0; x <= W; x += 6) { var val = 0.12 + 0.76 * phi((x / PX - p) / eff); if (x === 0) ctx.moveTo(x, y(val)); else ctx.lineTo(x, y(val)); }
      ctx.stroke();
      ctx.fillStyle = '#cccccc';
      for (k = 0; k < N; k++) { ctx.beginPath(); ctx.arc((k + 0.5) * PX, y(v[k]), 5, 0, Math.PI * 2); ctx.fill(); }

      /* the two markers */
      function marker(at, colour, dash, label, up) {
        ctx.strokeStyle = colour; ctx.lineWidth = 3; ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(at * PX, stripY - 12); ctx.lineTo(at * PX, bot); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = colour; ctx.font = '600 23px "JetBrains Mono", ui-monospace, monospace';
        ctx.textAlign = up ? 'right' : 'left';
        ctx.fillText(label, at * PX + (up ? -10 : 10), stripY - 18);
      }
      marker(p, '#3794ff', [10, 8], 'true edge', true);
      marker(est, '#4ec9b0', [], 'estimate', false);

      var err = est - p;
      outTrue.textContent = p.toFixed(2) + ' px';
      outEst.textContent = est.toFixed(2) + ' px';
      outErr.textContent = (Math.abs(err) < 0.005 ? '' : (err > 0 ? '+' : '−')) + Math.abs(err).toFixed(2) + ' px';
      setFill(posIn); setFill(noiseIn);
    }
    posIn.addEventListener('input', draw);
    noiseIn.addEventListener('input', draw);
    draw();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw);
  }

  WC.registerPage('software', function (page) {
    initDmp(page);
    initCodemap(page);
    initEdge(page);
  });
})();
