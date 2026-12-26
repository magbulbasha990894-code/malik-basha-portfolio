(function () {
  'use strict';
  var D = document, $ = function (i) { return D.getElementById(i); }, root = D.documentElement;
  var site = $('site'), cases = $('cases'), base = 'Shaik Malik Basha', home = $('home'), wake = function () {};

  /* ---------- pages ---------- */
  function route(first) {
    var id = location.hash.slice(1), el = id && $(id), isCase = !!el && el.parentNode === cases, i, all = cases.children;
    for (i = 0; i < all.length; i++) all[i].hidden = all[i] !== el;
    var was = site.hidden; cases.hidden = !isCase; site.hidden = isCase;
    D.title = isCase ? el.dataset.title + ' | ' + base : base;
    root.style.scrollBehavior = 'auto';
    if (isCase) { window.scrollTo(0, 0); if (!first) el.querySelector('h1').focus({ preventScroll: true }); }
    else if ((was || first) && el) el.scrollIntoView();
    root.style.scrollBehavior = '';
    mark(); wake();
  }
  var links = [].slice.call(D.querySelectorAll('nav a')), secs = [].slice.call(site.children), parent = { 'try': 'annotation' };
  function mark() {
    var now = 'projects', i;
    if (!site.hidden) { now = 'home'; for (i = 0; i < secs.length; i++) if (secs[i].getBoundingClientRect().top < window.innerHeight * .4) now = secs[i].id; now = parent[now] || now; }
    links.forEach(function (a) { if (a.getAttribute('href') === '#' + now && now !== 'home') a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('hashchange', function () { route(false); });
  window.addEventListener('scroll', function () { mark(); wake(); }, { passive: true });

  /* ---------- contact ---------- */
  $('copy-email').addEventListener('click', function () {
    var note = $('copy-note'), a = $('email');
    function hand() { var r = D.createRange(), s = window.getSelection(); r.selectNodeContents(a); s.removeAllRanges(); s.addRange(r); note.textContent = 'The address is selected. Copy it from there.'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(a.textContent).then(function () { note.textContent = 'Address copied.'; }, hand); else hand();
  });

  /* ---------- the labelling exercise: pairs from the project's own sample file ---------- */
  var J = [
    ['టికెట్ ధర ౨౫ రూపాయలు.', 'The ticket costs 35 rupees.', 1, 'The price is 25 in Telugu and 35 in English.'],
    ['ఈ రోజు సమావేశం ౧౨ గంటలకు.', 'The meeting is at 12 today.', 0, 'Both sides say 12, so the numbers match.'],
    ['This text is in English.', 'This text is in English.', 2, 'The Telugu side isn’t Telugu, and both sides are the same.'],
    ['పాఠశాల రేపు తెరుస్తారు.', 'The school opens tomorrow.', 0, 'Both sides say the same thing, and there are no numbers to check.']
  ], at = 0, right = 0, picks = [].slice.call($('picks').children), job = $('job');
  function show() {
    var j = J[at]; $('job-count').textContent = 'Pair ' + (at + 1) + ' of ' + J.length; job.classList.remove('marked');
    $('job-te').textContent = j[0]; $('job-te').lang = j[2] === 2 ? 'en' : 'te'; $('job-en').textContent = j[1]; $('job-say').textContent = ''; $('job-next').hidden = true;
    picks.forEach(function (b) { b.disabled = false; b.className = ''; });
  }
  picks.forEach(function (b) {
    b.addEventListener('click', function () {
      var j = J[at], ok = +b.dataset.k === j[2]; if (ok) right++;
      picks.forEach(function (p) { p.disabled = true; if (+p.dataset.k === j[2]) p.className = 'yes'; else if (p === b) p.className = 'no'; });
      job.style.setProperty('--c', j[2] === 1 ? 'var(--yellow)' : j[2] === 2 ? 'var(--pink)' : 'transparent'); job.classList.add('marked');
      var last = at === J.length - 1;
      $('job-say').textContent = (ok ? 'Yes. ' : 'Not quite. ') + j[3] + (last ? ' You labelled ' + right + ' of ' + J.length + ' correctly.' : '');
      $('job-next').textContent = last ? 'Start again' : 'Next pair'; $('job-next').hidden = false; $('job-next').focus({ preventScroll: true });
    });
  });
  $('job-next').addEventListener('click', function () { at = (at + 1) % J.length; if (!at) right = 0; show(); picks[0].focus({ preventScroll: true }); });

  /* ---------- the desk: a camera move, drawn from pictures as you scroll ---------- */
  function desk() {
    var cv = $('desk'), cx = cv.getContext && cv.getContext('2d'); if (!cx) return;
    var SETS = { w: { move: 20, hold: [10, 8, 8] }, t: { move: 14, hold: [10, 8, 8] } };
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var steps = [].slice.call(D.querySelectorAll('.step')), kind = '', set, imgs, marks, map, total, now = -1, raf = 0, last = 0, drawn = '';
    root.classList.add('tour');

    function pad(n) { return ('00' + n).slice(-3); }
    // scroll distance, in screens, for each part: wait, move, work, wait, move, work ...
    function plan() {
      var i, f = 0, y = .12; map = [[0, 0], [y, 0]]; marks = [[0, 0]];
      for (i = 0; i < 3; i++) { y += .85; f += set.move; map.push([y, f]); marks.push([y, f]); y += .1; map.push([y, f]); y += .75; f += set.hold[i]; map.push([y, f]); y += .22; map.push([y, f]); }
      total = y; home.style.setProperty('--tour', 'calc(' + (total * 100) + 'vh + 100vh)');
    }
    function frameAt(y) { for (var i = 1; i < map.length; i++) if (y <= map[i][0]) { var a = map[i - 1], b = map[i]; return a[1] + (b[1] - a[1]) * (b[0] === a[0] ? 1 : (y - a[0]) / (b[0] - a[0])); } return map[map.length - 1][1]; }
    function choose() {
      var k = window.innerWidth > window.innerHeight ? 'w' : 't'; if (k === kind) return; kind = k; set = SETS[k]; imgs = []; drawn = ''; now = -1; plan(); load();
    }
    function load() { // the main stops first, then the frames between them, coarse to fine
      var n = map[map.length - 1][1] + 1, order = [], seen = {}, k = kind, live = 0, s;
      function add(i) { if (i < n && !seen[i]) { seen[i] = 1; order.push(i); } }
      map.forEach(function (m) { add(m[1]); });
      if (!(still && still.matches)) [8, 4, 2, 1].forEach(function (g) { for (s = 0; s < n; s += g) add(s); });
      (function next() {
        while (live < 6 && order.length && k === kind) (function (i) {
          var im = new Image(); live++; im.onload = im.onerror = function (e) { live--; if (k === kind && e.type === 'load') { imgs[i] = im; wake(); } next(); }; im.src = k + '/' + pad(i) + '.webp';
        })(order.shift());
      })();
    }
    function near(i) { var d; for (d = 0; d < 120; d++) { if (imgs[i - d]) return i - d; if (imgs[i + d]) return i + d; } return -1; }
    function put(im, a) { // fill the screen, like object-fit: cover
      var W = cv.width, H = cv.height, s = Math.max(W / im.width, H / im.height), w = im.width * s, h = im.height * s; cx.globalAlpha = a; cx.drawImage(im, (W - w) * (kind === 'w' ? .6 : .5), (H - h) / 2, w, h);
    }
    function tick(t) {
      raf = 0; if (site.hidden) return; var r = home.getBoundingClientRect(), vh = window.innerHeight; if (r.bottom < 0) return;
      choose(); var d = Math.min(window.devicePixelRatio || 1, 1.5), w = Math.round(cv.clientWidth * d), h = Math.round(cv.clientHeight * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; drawn = ''; }
      var y = Math.max(0, -r.top / (window.CSS ? D.documentElement.clientHeight || vh : vh)), goal = frameAt(Math.min(total, y)), dt = Math.min(.05, (t - last) / 1000 || .016), calm = still && still.matches; last = t;
      if (calm) { goal = marks.reduce(function (a, m) { return Math.abs(m[1] - goal) < Math.abs(a - goal) ? m[1] : a; }, 0); }
      now = now < 0 || calm || Math.abs(goal - now) > 45 ? goal : now + (goal - now) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - now) < .02) now = goal; else wake();
      var a = Math.floor(now), f = now - a, i = near(a), j = f > .04 && imgs[a + 1] && i === a ? a + 1 : -1, key = i + '/' + (j < 0 ? 0 : f.toFixed(2));
      if (i >= 0 && key !== drawn) { drawn = key; put(imgs[i], 1); if (j >= 0) put(imgs[j], f); }
      // which words go with this part of the desk
      var on = 0, k; for (k = 1; k < 4; k++) if (y > marks[k][0] - .28) on = k;
      if (on < 3 && y > marks[on + 1][0] - .62) on = -1;
      steps.forEach(function (s, k) { s.classList.toggle('on', k === on); });
    }
    wake = function () { if (!raf && !D.hidden) raf = requestAnimationFrame(tick); };
    window.addEventListener('resize', wake); D.addEventListener('visibilitychange', wake); choose(); wake();
  }
  desk();
  route(true);
})();
