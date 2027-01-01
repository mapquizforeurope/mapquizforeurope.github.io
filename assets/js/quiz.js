/* Europe Map Quiz: game logic */
(function () {
  'use strict';
  var root = document.getElementById('quiz'); if (!root || !window.EUROPE) return;
  var $ = function (id) { return document.getElementById(id); }, NS = 'http://www.w3.org/2000/svg';
  var ALL = window.EUROPE.map(function (x, i) { return { a: x[0], name: x[1], cap: x[2], reg: x[3], eu: x[4], ll: x[5], tip: x[6], nb: x[7], at: x[8], size: x[9], i: i }; }), by = {};
  ALL.forEach(function (s) { by[s.a] = s; });
  var REG = { N: 'Northern Europe', W: 'Western Europe', C: 'Central and Eastern Europe', S: 'Southern Europe and the Balkans', X: 'Europe and Asia' };
  var stage = $('qStage'), map = $('euMap'), input = $('qInput'), ask = $('qAsk'), small = matchMedia('(max-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  var flag = function (s, c) { return '<span class="flag' + (c ? ' ' + c : '') + '" style="--x:' + s.i % 8 + ';--y:' + (s.i / 8 | 0) + '"></span>'; };

  /* ---------- Saved in this browser ---------- */
  var mem = { best: {}, stamps: {}, weak: {}, sound: true, borders: true };
  try { var old = JSON.parse(localStorage.getItem('europe_quiz_v1') || '{}'); for (var k in old) mem[k] = old[k]; } catch (e) { /* storage is off */ }
  function save() { try { localStorage.setItem('europe_quiz_v1', JSON.stringify(mem)); } catch (e) { /* storage is off */ } }
  function stamps() { return ALL.filter(function (s) { return s.a !== 'TR' && mem.stamps[s.a]; }).length; }
  function weak() { return ALL.filter(function (s) { return mem.weak[s.a] > 0; }); }

  /* ---------- Enlarged middle part for phones ---------- */
  (function () {
    var svg = document.createElementNS(NS, 'svg'), h = '<path class="abroad" d="' + map.querySelector('.abroad').getAttribute('d') + '"/><g id="qIn">'; svg.setAttribute('viewBox', '296 398 276 178'); svg.setAttribute('aria-hidden', 'true');
    'FR DE PL UA MD CZ SK AT HU CH LI IT SM VA MC SI HR BA RS ME XK AL MK GR BG RO'.split(' ').forEach(function (a) { var p = map.querySelector('.states [data-s="' + a + '"]'); h += '<path class="' + p.getAttribute('class') + '" data-s="' + a + '" d="' + p.getAttribute('d') + '"/>'; });
    h += '</g>'; var txt = '';
    ['MC', 'LI', 'SM', 'VA'].forEach(function (a) { var p = by[a].at; h += '<g class="mk"><circle class="hit state" data-s="' + a + '" cx="' + p[0] + '" cy="' + p[1] + '" r="9"/><circle class="pin state" data-s="' + a + '" cx="' + p[0] + '" cy="' + p[1] + '" r="4"/></g>'; });
    map.querySelectorAll('.labels text').forEach(function (t) { if (/^(CZ|SK|AT|HU|CH|LI|IT|SM|VA|MC|SI|HR|BA|RS|ME|XK|AL|MK|BG|RO)$/.test(t.dataset.l)) { var f = Math.min(7.5, Math.max(4.4, +t.getAttribute('font-size'))); txt += '<text data-l="' + t.dataset.l + '" x="' + t.getAttribute('x') + '" y="' + t.getAttribute('y') + '" font-size="' + f + '">' + t.textContent + '</text>'; } });
    svg.innerHTML = h + '<g class="labels">' + txt + '</g>'; $('qInset').insertBefore(svg, $('qInset').firstChild);
  })();
  var parts = function (a) { return root.querySelectorAll('.state[data-s="' + a + '"]:not(.hit)'); }, labels = function (a) { return root.querySelectorAll('[data-l="' + a + '"]'); };

  /* ---------- Sound ---------- */
  var ac;
  function tone(freqs, len, type, vol) {
    if (!mem.sound) return;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume();
      freqs.forEach(function (f, i) { var o = ac.createOscillator(), v = ac.createGain(), t = ac.currentTime + i * len * .55; o.type = type || 'triangle'; o.frequency.value = f; v.gain.setValueAtTime(.0001, t); v.gain.exponentialRampToValueAtTime(vol || .15, t + .012); v.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(v); v.connect(ac.destination); o.start(t); o.stop(t + len + .02); });
    } catch (e) { /* no sound available */ }
  }
  var snd = { ok: function () { tone([659, 988], .16); }, again: function () { tone([554], .15); }, bad: function () { tone([208, 165], .16, 'sine', .22); }, win: function () { tone([523, 659, 784, 1047, 1319], .3); }, stamp: function () { tone([784, 1175, 1568], .2); } };

  /* ---------- Game ---------- */
  var mode = root.dataset.mode, g, wait;
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.random() * (i + 1) | 0, t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function pool() { var r = $('qRegion').value; if (r === 'weak') return weak(); return ALL.filter(function (s) { return r === 'all47' || s.a !== 'TR' && (r === 'all' || r === 'eu' && s.eu || s.reg === r); }); }
  function fmt(ms) { var s = ms / 1000 | 0; return (s / 60 | 0) + ':' + ('0' + s % 60).slice(-2); }
  function elapsed() { return !g || !g.t0 ? 0 : (g.t1 || Date.now()) - g.t0; }
  function clock() { if (!g.t0) g.t0 = Date.now(); }
  function cur() { return g.queue[g.i]; }
  function start(list, practice) {
    clearTimeout(wait); root.querySelectorAll('.q-end,.ghost,.q-tip,.conf').forEach(function (e) { e.remove(); });
    list = list || pool(); if (!list.length) { $('qRegion').value = 'all'; list = pool(); }
    g = { all: list, queue: shuffle(list.slice()), i: 0, miss: 0, res: {}, row: 0, fresh: 0, practice: !!practice, hints: false };
    var on = {}; list.forEach(function (s) { on[s.a] = 1; });
    root.querySelectorAll('.state').forEach(function (e) { e.classList.remove('s1', 's2', 's3', 's4', 'beat', 'wrong', 'pick', 'near', 'off'); if (mode !== 'learn' && !on[e.dataset.s]) e.classList.add('off'); });
    root.querySelectorAll('.labels text').forEach(function (e) { e.classList.remove('on', 'l2'); });
    root.className = root.className.replace(/mode-\w+/, 'mode-' + mode); root.classList.toggle('show-labels', mode === 'learn');
    var type = mode === 'type', learn = mode === 'learn';
    $('qTypeBox').hidden = !type; $('qOpts').hidden = mode !== 'choice'; $('qLearn').hidden = !learn; $('qNums').hidden = $('qActs').hidden = $('qRegion').hidden = learn;
    $('qSkip').textContent = type ? 'Give up' : 'Skip'; note('');
    root.querySelectorAll('.q-dock [data-mode]').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.mode === mode); });
    var w = weak().length, wo = $('qRegion').querySelector('[value=weak]'); wo.textContent = 'My weak spots (' + w + ')'; wo.disabled = !w;
    home(); if (learn) { say('Tap any country', 'Learn the map'); learnCard(null); } else if (type) { input.value = ''; say('You have named', '0 of ' + list.length); } else next(); nums();
  }
  function say(a, b, pic) { ask.innerHTML = (pic || '') + '<small></small><strong></strong>'; ask.querySelector('small').textContent = a; ask.querySelector('strong').textContent = b; var lw = Math.max.apply(null, b.split(' ').map(function (x) { return x.length; })); ask.classList.toggle('long', lw > 8 && lw < 11); ask.classList.toggle('xlong', lw > 10 || b.length > 20); ask.classList.remove('in'); void ask.offsetWidth; ask.classList.add('in'); }
  function note(t) { $('qTipLine').hidden = !t; $('qTipLine').textContent = t; }
  function next() {
    g.miss = 0; g.hinted = g.lock = false; note(''); root.querySelectorAll('.beat,.pick,.near').forEach(function (e) { e.classList.remove('beat', 'pick', 'near'); });
    if (g.i >= g.queue.length) return finish(); var s = cur();
    if (mode === 'find') say('Find', s.name); else if (mode === 'capitals') say('Which country has', s.cap); else if (mode === 'flags') say('Click the country', 'Whose flag?', flag(s, 'big'));
    else { say('The yellow one', 'Which country?'); parts(s.a).forEach(function (e) { e.classList.add('pick'); }); options(s); if (!small.matches) { if (s.size < 9) fly(s.at, s.size < 4 ? 4 : 2.6); else if (v.k > home.k + .05) home(); } }
  }
  function nums() {
    if (mode === 'learn') return; var n = 0, c = [0, 0, 0, 0, 0]; Object.keys(g.res).forEach(function (a) { c[g.res[a]]++; n++; });
    $('qDone').textContent = n + '/' + g.all.length; $('qAcc').textContent = n ? Math.round(c[1] / n * 100) + '%' : '–'; $('qAcc').parentNode.hidden = mode === 'type' || !n;
    $('qBar').innerHTML = [1, 2, 3, 4].map(function (i) { return c[i] ? '<i class="c' + i + '" style="width:' + c[i] / g.all.length * 100 + '%"></i>' : ''; }).join(''); $('qStamps').textContent = stamps();
  }
  function mark(a, r) {
    g.res[a] = r; if (r === 1 && !g.hinted && mode !== 'learn') { if (!mem.stamps[a]) { mem.stamps[a] = 1; if (a !== 'TR') g.fresh++; } mem.weak[a] = Math.max(0, (mem.weak[a] || 0) - 1); } else if (r > 1) mem.weak[a] = Math.min(3, (mem.weak[a] || 0) + 1); save();
    parts(a).forEach(function (e) {
      e.classList.remove('beat', 'wrong', 'pick'); e.classList.add('s' + r); if (calm.matches || e.classList.contains('pin')) return;
      var c = e.cloneNode(false); c.setAttribute('class', 'ghost s' + r); c.removeAttribute('data-s'); (e.closest('#world') || $('qIn')).appendChild(c); setTimeout(function () { c.remove(); }, 620);
    });
    labels(a).forEach(function (e) { e.classList.add('on'); if (r === 2) e.classList.add('l2'); });
  }
  function tip(text, ev, good) {
    var r = stage.getBoundingClientRect(), t = document.createElement('div'); t.className = 'q-tip' + (good ? ' good' : ''); t.textContent = text; stage.querySelectorAll('.q-tip').forEach(function (x) { x.remove(); }); stage.appendChild(t);
    var w = t.offsetWidth / 2 + 8; t.style.left = Math.min(r.width - w, Math.max(w, ev.clientX - r.left)) + 'px'; t.style.top = Math.min(r.height - 10, Math.max(70, ev.clientY - r.top)) + 'px'; setTimeout(function () { t.remove(); }, 1500);
  }
  function good(r, ev) { if (r === 1) { snd.ok(); g.row++; if (ev && g.row % 5 === 0) tip(g.row + ' in a row!', ev, true); } else { snd.again(); g.row = 0; } }

  /* ---------- Answers on the map ---------- */
  function pick(a, ev) {
    if (mode === 'learn') return learnCard(a); if (mode === 'type') { if (!g.res[a]) tip('Type the name to fill it', ev, true); return; } if (mode === 'choice' || g.lock || g.done) return;
    clock(); var s = cur();
    if (a === s.a) { var r = Math.min(4, g.miss + 1); mark(a, r); good(r, ev); if (mode === 'flags' || mode === 'capitals') tip(s.name, ev, true); g.i++; nums(); next(); return; }
    if (g.miss >= 3) return; g.miss++; g.row = 0; snd.bad(); tip("That's " + by[a].name, ev);
    parts(a).forEach(function (e) { e.classList.remove('wrong'); void e.getBoundingClientRect(); e.classList.add('wrong'); });
    if (g.miss >= 3) { parts(s.a).forEach(function (e) { e.classList.add('beat'); }); note('It is the blinking one. ' + s.tip); if (mode !== 'find') say(mode === 'flags' ? 'This is the flag of' : s.cap + ' is the capital of', s.name, mode === 'flags' ? flag(s, 'big') : ''); if (!small.matches && s.size < 5) fly(s.at, 3); }
  }
  function d(a, b) { return Math.pow(a.at[0] - b.at[0], 2) + Math.pow(a.at[1] - b.at[1], 2); }
  $('qHint').addEventListener('click', function () {
    if (g.done || g.lock) return; clock();
    if (mode === 'type') { var left = g.all.filter(function (s) { return !g.res[s.a]; }); if (!left.length) return; var h = left[Math.random() * left.length | 0]; g.hints = true; note('Starts with ' + h.name[0] + '. ' + h.tip); root.querySelectorAll('.pick').forEach(function (e) { e.classList.remove('pick'); }); parts(h.a).forEach(function (e) { e.classList.add('pick'); }); if (!small.matches) input.focus({ preventScroll: true }); return; }
    if (g.hinted) return; g.hinted = true; g.miss = Math.max(1, g.miss); var s = cur(); note(s.tip);
    if (mode === 'choice') { shuffle([].slice.call(root.querySelectorAll('.q-opts button:not(:disabled)')).filter(function (b) { return b.dataset.o !== s.a; })).slice(0, 2).forEach(function (b) { b.disabled = true; }); return; }
    var near = g.all.slice().sort(function (x, y) { return d(x, s) - d(y, s); }).slice(0, g.all.length < 20 ? 3 : 5); near.forEach(function (x) { if (!g.res[x.a]) parts(x.a).forEach(function (e) { e.classList.add('near'); setTimeout(function () { e.classList.remove('near'); }, 2800); }); });
  });
  $('qSkip').addEventListener('click', function () {
    if (g.done || g.lock) return; clock(); if (mode === 'type') return finish(true);
    var s = cur(); g.lock = true; g.row = 0; mark(s.a, 4); snd.bad(); nums(); if (mode === 'choice') { var b = root.querySelector('.q-opts [data-o="' + s.a + '"]'); if (b) b.classList.add('right'); }
    say(mode === 'capitals' ? s.cap + ' is the capital of' : 'This is', s.name, mode === 'flags' ? flag(s, 'big') : ''); note(s.tip); g.i++; wait = setTimeout(next, 1900);
  });

  /* ---------- Pick the name ---------- */
  function options(s) {
    var near = ALL.filter(function (x) { return x.a !== s.a && x.a !== 'TR'; }).sort(function (x, y) { return d(x, s) - d(y, s); }).slice(0, 7), list = shuffle([s].concat(shuffle(near).slice(0, 3)));
    $('qOpts').innerHTML = list.map(function (x, i) { return '<button type="button" data-o="' + x.a + '"><kbd>' + (i + 1) + '</kbd>' + x.name + '</button>'; }).join('');
  }
  $('qOpts').addEventListener('click', function (e) {
    var b = e.target.closest('[data-o]'); if (!b || b.disabled || g.lock || g.done) return; clock(); var s = cur();
    if (b.dataset.o !== s.a) { b.classList.add('bad'); b.disabled = true; g.miss++; g.row = 0; snd.bad(); return; }
    g.lock = true; var r = Math.min(4, g.miss + 1); mark(s.a, r); good(r); b.classList.add('right'); say('Yes, this is', s.name, flag(s, 'big')); g.i++; nums(); wait = setTimeout(next, 1050);
  });
  document.addEventListener('keydown', function (e) { if (mode !== 'choice' || e.ctrlKey || e.metaKey || e.altKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; var b = root.querySelectorAll('.q-opts button')[+e.key - 1]; if (b) b.click(); });

  /* ---------- Type them all ---------- */
  var ALSO = { czechrepublic: 'CZ', uk: 'GB', greatbritain: 'GB', britain: 'GB', bosnia: 'BA', bosniaherzegovina: 'BA', macedonia: 'MK', vatican: 'VA', holysee: 'VA', holland: 'NL', thenetherlands: 'NL', turkey: 'TR', russianfederation: 'RU' };
  function norm(t) { return t.normalize('NFD').toLowerCase().replace(/&/g, 'and').replace(/[^a-z]/g, ''); }
  function which(v) { var n = norm(v); return by[ALSO[n]] || ALL.filter(function (x) { return norm(x.name) === n; })[0]; }
  function typed(s) { input.value = ''; input.classList.remove('hit'); void input.offsetWidth; input.classList.add('hit'); mark(s.a, 1); note(''); snd.ok(); nums(); var n = Object.keys(g.res).length; say('You have named', n + ' of ' + g.all.length); if (n === g.all.length) finish(); }
  input.addEventListener('input', function () { if (g.done || mode !== 'type') return; if (input.value) clock(); var s = which(input.value); if (!s || g.res[s.a] || g.all.indexOf(s) < 0) return; if (/^(bosnia|vatican|uk)$/.test(norm(input.value))) return; typed(s); });
  input.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || !input.value || g.done) return; e.preventDefault(); var s = which(input.value); if (s && !g.res[s.a] && g.all.indexOf(s) >= 0) return typed(s); note(s ? g.res[s.a] ? 'You already have ' + s.name + '.' : s.name + ' is not in this round.' : 'No country with that spelling. Try again.'); input.select(); });

  /* ---------- Learn ---------- */
  function learnCard(a) {
    var c = $('qLearn'); root.querySelectorAll('.pick').forEach(function (e) { e.classList.remove('pick'); });
    if (!a) { c.innerHTML = '<p>See the flag, the capital and the neighbors of each country. Or choose one here:</p><select aria-label="Choose a country"><option value="">Choose a country</option>' + ALL.map(function (s) { return '<option value="' + s.a + '">' + s.name + '</option>'; }).join('') + '</select>'; c.querySelector('select').onchange = function () { if (this.value) learnCard(this.value); }; return; }
    var s = by[a]; say(REG[s.reg], s.name, flag(s, 'big')); parts(a).forEach(function (e) { e.classList.add('pick'); });
    c.innerHTML = '<p>' + s.tip + '</p><dl><div><dt>Capital</dt><dd>' + s.cap + '</dd></div><div><dt>In the EU</dt><dd>' + (s.eu ? 'Yes' : 'No') + '</dd></div><div><dt>' + (s.a === 'RU' || s.a === 'TR' ? 'Neighbors in Europe' : 'Neighbors') + (s.ll ? ' (no coast)' : '') + '</dt><dd class="nb">' + (s.nb.length ? s.nb.map(function (n) { return '<button type="button" data-n="' + n + '">' + by[n].name + '</button>'; }).join('') : 'None, it is an island') + '</dd></div></dl>';
  }
  $('qLearn').addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (b) learnCard(b.dataset.n); });

  /* ---------- Result ---------- */
  function finish(gaveUp) {
    g.t1 = Date.now(); g.done = true; if (gaveUp) g.all.forEach(function (s) { if (!g.res[s.a]) mark(s.a, 4); }); root.querySelectorAll('.pick').forEach(function (e) { e.classList.remove('pick'); }); nums(); note(''); home(); $('qOpts').innerHTML = '';
    var n = g.all.length, ok = g.all.filter(function (s) { return g.res[s.a] === 1; }).length, t = elapsed(), missed = g.all.filter(function (s) { return g.res[s.a] !== 1; }), key = mode + '-' + $('qRegion').value, b = mem.best[key], rec = false;
    if (!g.practice && !g.hints && $('qRegion').value !== 'weak' && (!b || ok > b[0] || ok === b[0] && t < b[1])) { rec = !!b || ok === n; mem.best[key] = [ok, t]; save(); b = mem.best[key]; }
    var p = ok / n, title = p === 1 ? n > 45 ? 'Perfect! You know all of Europe' : 'Perfect score!' : p >= .9 ? 'So close to perfect' : p >= .7 ? 'Great work' : p >= .4 ? 'Good start' : 'Every round helps'; say('Finished', ok + ' of ' + n);
    var el = document.createElement('div'); el.className = 'q-end';
    el.innerHTML = '<div role="dialog" aria-label="Your result"><h2>' + title + '</h2><p>' + (rec ? 'This is your new best result.' : b && !g.practice ? 'Your best: ' + b[0] + ' of ' + n + ' in ' + fmt(b[1]) + '.' : 'Practice round finished.') + '</p><div class="big"><div><strong>' + ok + '/' + n + '</strong><span>' + (mode === 'type' ? 'Named' : 'First try') + '</span></div><div><strong>' + Math.round(p * 100) + '%</strong><span>Score</span></div><div><strong>' + fmt(t) + '</strong><span>Time</span></div></div>' +
      (g.fresh ? '<p class="new">' + g.fresh + (g.fresh === 1 ? ' new stamp' : ' new stamps') + ' in your passport. You have ' + stamps() + ' of 46.</p>' : '') + (missed.length ? '<p class="todo"><strong>To practice:</strong> ' + missed.slice(0, 12).map(function (s) { return s.name + (mode === 'capitals' ? ' (' + s.cap + ')' : ''); }).join(', ') + (missed.length > 12 ? ' and ' + (missed.length - 12) + ' more' : '') + '</p>' : '') +
      '<div class="acts">' + (missed.length ? '<button type="button" class="qb main" data-e="miss">Practice ' + (missed.length === 1 ? 'this one' : 'these ' + missed.length) + '</button>' : '') + '<button type="button" class="qb' + (missed.length ? '' : ' main') + '" data-e="again">Play again</button><button type="button" class="qb" data-e="share">Share result</button><button type="button" class="qb" data-e="map">See the map</button></div></div>';
    root.appendChild(el); el.addEventListener('click', function (e) { var x = e.target.closest('[data-e]'); if (!x) return; var y = x.dataset.e; if (y === 'miss') start(missed, true); else if (y === 'again') start(); else if (y === 'map') el.remove(); else share(ok, n, t, x); });
    el.querySelector('button').focus({ preventScroll: true }); if (p >= .8) { snd.win(); confetti(); } else if (g.fresh) snd.stamp();
  }
  function confetti() { if (calm.matches) return; var l = shuffle(g.all.slice()).slice(0, 26); while (l.length < 26) l.push(l[l.length % g.all.length]); l.forEach(function (s, i) { var e = document.createElement('i'); e.className = 'conf flag'; e.style.cssText = '--x:' + s.i % 8 + ';--y:' + (s.i / 8 | 0) + ';left:' + (i * 3.9 + Math.random() * 3) + '%;animation-duration:' + (2 + Math.random() * 1.8) + 's;animation-delay:' + Math.random() * .8 + 's'; root.appendChild(e); setTimeout(function () { e.remove(); }, 4700); }); }
  function share(ok, n, t, btn) {
    var what = { find: 'found', choice: 'knew', type: 'named', capitals: 'matched the capitals of', flags: 'matched the flags of' }[mode], text = 'I ' + what + ' ' + ok + ' of ' + n + ' European countries in ' + fmt(t) + '. Can you beat me?', url = location.origin + location.pathname;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { navigator.share({ title: document.title, text: text, url: url }).catch(function () { /* closed */ }); return; }
    (navigator.clipboard ? navigator.clipboard.writeText(text + ' ' + url) : Promise.reject()).then(function () { btn.textContent = 'Copied'; }, function () { btn.textContent = 'Could not copy'; });
  }

  /* ---------- Passport ---------- */
  function passport() { var n = stamps(), dl = $('qDlg'); $('qDlgP').textContent = n === 46 ? 'All 46 stamps. You have seen the whole continent!' : 'Get a country right on the first try, without a hint, and you earn its stamp. You have ' + n + ' of 46.'; $('qGrid').innerHTML = ALL.filter(function (s) { return s.a !== 'TR'; }).map(function (s) { return '<div class="' + (mem.stamps[s.a] ? 'got' : '') + '">' + flag(s) + '<span>' + s.name + '</span></div>'; }).join(''); if (!dl.open) dl.showModal(); dl.scrollTop = 0; }
  $('qPass').addEventListener('click', passport); $('qClose').addEventListener('click', function () { $('qDlg').close(); });
  $('qWipe').addEventListener('click', function () { var b = this; if (b.dataset.sure) { mem.stamps = {}; mem.weak = {}; save(); nums(); passport(); b.textContent = 'Start a new passport'; delete b.dataset.sure; } else { b.dataset.sure = 1; b.textContent = 'Delete all stamps?'; setTimeout(function () { b.textContent = 'Start a new passport'; delete b.dataset.sure; }, 4000); } });
  $('qDlg').addEventListener('click', function (e) { if (e.target === this) this.close(); });

  /* ---------- Zoom, drag and tap ---------- */
  var v = { x: 0, y: 0, k: 1 }, pts = {}, moved = 0, pinch = 0, anim;
  // The map fills the whole stage. view() is the free part that the text does not cover.
  function view() { var w = stage.clientWidth, h = stage.clientHeight; if (small.matches) return { w: w, h: h, l: 0, t: 0, r: 0, b: 0 }; var s = $('qSide'); return { w: w, h: h, l: s.offsetLeft + s.offsetWidth + 10, t: 84, r: 70, b: 26 }; }
  function box() { var q = view(), X = small.matches ? [92, 4, 656, 650] : [92, 4, 745, 648], fw = q.w - q.l - q.r, fh = q.h - q.t - q.b, s = Math.max(.1, Math.min(fw / X[2], fh / X[3])); return [X[0] - (q.l + (fw - X[2] * s) / 2) / s, X[1] - (q.t + (fh - X[3] * s) / 2) / s, q.w / s, q.h / s]; }
  function mid() { var q = view(); return [(q.l + (q.w - q.l - q.r) / 2) / q.w, (q.t + (q.h - q.t - q.b) / 2) / q.h, (q.w - q.l - q.r) / q.w, (q.h - q.t - q.b) / q.h]; }
  function draw() {
    var b = box(), w = b[2] / v.k, h = b[3] / v.k; v.x = Math.min(b[0] + b[2] - w * .8, Math.max(b[0] - w * .25 * (v.k > 1 ? 1 : 0), v.x)); v.y = Math.min(b[1] + b[3] - h * .85, Math.max(b[1] - h * .15, v.y)); if (v.k <= 1.01) { v.x = b[0]; v.y = b[1]; }
    map.setAttribute('viewBox', v.x.toFixed(1) + ' ' + v.y.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1)); root.classList.toggle('zoomed', v.k > 1.01); root.classList.toggle('deep', v.k > 1.9);
    var z = Math.pow(v.k, .75), u = small.matches ? 1.35 : 1; map.querySelectorAll('.pin').forEach(function (e) { e.setAttribute('r', (5.2 * u / z).toFixed(2)); }); map.querySelectorAll('.hit').forEach(function (e) { e.setAttribute('r', (11 * u / z).toFixed(2)); });
  }
  function go(t) { cancelAnimationFrame(anim); if (calm.matches) { v = t; return draw(); } var a = { x: v.x, y: v.y, k: v.k }, t0 = performance.now(); (function f(n) { var q = Math.min(1, Math.max(0, (n - t0) / 420)), e = 1 - Math.pow(1 - q, 3), b = box(); v.k = a.k * Math.pow(t.k / a.k, e); var c = function (o, i, ax) { return o[ax] + b[i] / o.k / 2; }; v.x = c(a, 2, 'x') + (c(t, 2, 'x') - c(a, 2, 'x')) * e - b[2] / v.k / 2; v.y = c(a, 3, 'y') + (c(t, 3, 'y') - c(a, 3, 'y')) * e - b[3] / v.k / 2; draw(); if (q < 1) anim = requestAnimationFrame(f); })(t0); }
  function fly(p, k) { var b = box(); go({ k: k, x: p[0] - b[2] / k * mid()[0], y: p[1] - b[3] / k * mid()[1] }); }
  function home() {
    var b = box(), r = $('qRegion').value; home.k = 1;
    if (mode !== 'learn' && /^[NWS]$/.test(r) && !(small.matches && r === 'N')) { var l = pool(), x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; l.forEach(function (s) { if (s.a === 'CY') return; x0 = Math.min(x0, s.at[0]); x1 = Math.max(x1, s.at[0]); y0 = Math.min(y0, s.at[1]); y1 = Math.max(y1, s.at[1]); }); var pad = r === 'N' ? 80 : 62, k = Math.min(b[2] * mid()[2] / (x1 - x0 + pad * 2), b[3] * mid()[3] / (y1 - y0 + pad * 2)); home.k = Math.max(1, Math.min(2.6, k)); return fly([(x0 + x1) / 2 + (r === 'S' ? 24 : 0), (y0 + y1) / 2], home.k); }
    go({ x: b[0], y: b[1], k: 1 });
  }
  function zoomAt(f, px, py) { cancelAnimationFrame(anim); var m = map.getScreenCTM().inverse(), q = map.createSVGPoint(); q.x = px; q.y = py; q = q.matrixTransform(m); var k = Math.min(9, Math.max(1, v.k * f)), s = v.k / k; v.x = q.x - (q.x - v.x) * s; v.y = q.y - (q.y - v.y) * s; v.k = k; draw(); }
  root.querySelector('.q-tools').addEventListener('click', function (e) { var b = e.target.closest('[data-z]'); if (!b) return; var r = map.getBoundingClientRect(), m = mid(); zoomAt(b.dataset.z === 'in' ? 1.6 : 1 / 1.6, r.left + r.width * m[0], r.top + r.height * m[1]); });
  map.addEventListener('wheel', function (e) { if (!e.ctrlKey && v.k <= 1.01) return; e.preventDefault(); zoomAt(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX, e.clientY); }, { passive: false });
  map.addEventListener('pointerdown', function (e) { pts[e.pointerId] = [e.clientX, e.clientY]; if (Object.keys(pts).length === 1) moved = 0; pinch = 0; });
  window.addEventListener('pointermove', function (e) {
    var p = pts[e.pointerId]; if (!p) return; var ids = Object.keys(pts), dx = e.clientX - p[0], dy = e.clientY - p[1]; pts[e.pointerId] = [e.clientX, e.clientY];
    if (ids.length === 2) { var a = pts[ids[0]], b = pts[ids[1]], q = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoomAt(q / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); pinch = q; moved = 99; }
    else { moved += Math.abs(dx) + Math.abs(dy); if (v.k > 1.01 && moved > 7) { cancelAnimationFrame(anim); var s = map.getScreenCTM().a; v.x -= dx / s; v.y -= dy / s; draw(); } }
  });
  ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function (e) { delete pts[e.pointerId]; pinch = 0; }); });
  function tap(e) { var s = e.target.closest && e.target.closest('.state'); if (!s || moved > 9 || s.classList.contains('off')) return; pick(s.dataset.s, e); }
  map.addEventListener('click', tap); $('qInset').addEventListener('click', function (e) { moved = 0; tap(e); });

  /* ---------- Buttons ---------- */
  root.querySelector('.q-dock').addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (!b) return; mode = b.dataset.mode; start(); if (mode === 'type' && matchMedia('(hover: hover)').matches) input.focus({ preventScroll: true }); });
  $('qRegion').addEventListener('change', function () { start(); }); $('qNew').addEventListener('click', function () { start(); });
  function flags() { root.classList.toggle('no-borders', !mem.borders); $('qBorders').setAttribute('aria-pressed', mem.borders); $('qSound').setAttribute('aria-pressed', mem.sound); }
  $('qBorders').addEventListener('click', function () { mem.borders = !mem.borders; flags(); save(); }); $('qSound').addEventListener('click', function () { mem.sound = !mem.sound; flags(); save(); if (mem.sound) snd.ok(); });
  $('qFull').addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else if (root.requestFullscreen) root.requestFullscreen().catch(function () { root.classList.toggle('pinned'); }); else root.classList.toggle('pinned'); });
  document.querySelectorAll('[data-play]').forEach(function (b) { b.addEventListener('click', function () { mode = b.dataset.play; if (b.dataset.reg) $('qRegion').value = b.dataset.reg; start(); root.scrollIntoView({ block: 'start' }); }); });
  var rw = innerWidth; window.addEventListener('resize', function () { if (small.matches && innerWidth === rw) return; rw = innerWidth; home(); }); setInterval(function () { if (mode !== 'learn') $('qTime').textContent = fmt(elapsed()); }, 250); flags(); start();
  window.__quiz = { target: function () { return g && !g.done && cur() ? cur().a : null; }, state: function () { return g; } };
})();
