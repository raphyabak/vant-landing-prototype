/* Vant landing prototype: motion and micro-interactions.
   Vanilla JS, no dependencies. Everything degrades to a static page when
   JS is off (reveal classes are only hidden under html.js) and when the
   visitor prefers reduced motion. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => (r ? [...r.querySelectorAll(s)] : []);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mobileMQ = matchMedia('(max-width: 900px)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  /* ------------------------------------------------------------------
     Scroll loop: one rAF-throttled handler drives every scroll-linked bit
  ------------------------------------------------------------------ */
  const hooks = [];
  let ticking = false;
  const onScroll = fn => hooks.push(fn);
  const run = () => { ticking = false; hooks.forEach(fn => fn(scrollY, innerHeight)); };
  const kick = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);

  /* ------------------------------------------------------------------
     Nav: pill turns solid, mobile sheet, sticky download bar
  ------------------------------------------------------------------ */
  const nav = $('#nav'), burger = $('#burger'), sheet = $('#sheet'), dlbar = $('#dlbar');
  const heroB = document.documentElement.dataset.hero === 'b';
  const hero = $('#hero, #heroB, #heroC, #heroD'), foot = $('#foot');
  onScroll(y => {
    nav.classList.toggle('solid', y > 24);
    const pastHero = y > hero.offsetHeight * 0.8;
    const footVisible = foot.getBoundingClientRect().top < innerHeight - 20;
    dlbar.classList.toggle('show', pastHero && !footVisible && !sheet.classList.contains('open'));
  });
  const setSheet = open => {
    sheet.classList.toggle('open', open);
    sheet.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setSheet(!sheet.classList.contains('open')));
  $$('a', sheet).forEach(a => a.addEventListener('click', () => setSheet(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape') setSheet(false); });

  // buttons: wrap each label in per-letter spans so it can roll on hover
  document.querySelectorAll('.btn, .store-pill').forEach(b => {
    b.childNodes.forEach(n => {
      if (n.nodeType !== 3 || !n.textContent.trim()) return;
      const t = n.textContent.trim(), bt = document.createElement('span');
      bt.className = 'bt'; bt.setAttribute('aria-hidden', 'true');
      [...t].forEach((ch, i) => { const s = document.createElement('span'); s.className = 'bl'; s.dataset.c = ch; s.textContent = ch; s.style.setProperty('--dl', i * 18 + 'ms'); bt.appendChild(s); });
      if (!b.getAttribute('aria-label')) b.setAttribute('aria-label', t);
      n.replaceWith(bt);
    });
  });

  // nav: the two store icons live in one pill; it opens a small card with the real badges
  const pill = $('#storePill'), pop = $('#storePop');
  const setPop = open => { pop.hidden = !open; pill.setAttribute('aria-expanded', String(open)); };
  pill.addEventListener('click', e => { e.preventDefault(); setPop(pop.hidden); });
  addEventListener('click', e => { if (!pop.hidden && !pop.contains(e.target) && !pill.contains(e.target)) setPop(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') setPop(false); });
  onScroll(() => { if (!pop.hidden) setPop(false); });

  /* ------------------------------------------------------------------
     Hero B: four verbs take turns, the phone screen follows
  ------------------------------------------------------------------ */
  (() => {
    const sec = $('#heroB'); if (!sec) return;
    const verbs = $$('.hb-v', sec), shots = $$('.hb-s', sec), bars = $$('.hb-prog i', sec), line = $('#hbLine'), chip = $('#hbChip');
    const copy = [
      ['A shop link, a POS and invoices that share one stock count.', 'Your shop is live'],
      ['A real account number, card payments in naira, pounds and dollars, and a wallet for each.', '+₦38,000 landed'],
      ['Set delivery rates by state, book a carrier or use your own rider, and track every order.', 'Rider on the way'],
      ['Books that fill themselves, and business loans from inside Vant when you qualify.', 'Books up to date']
    ];
    const HOLD = reduce ? 6000 : 3600;
    sec.style.setProperty('--hb', HOLD + 'ms');
    let i = 0, timer, visible = true;
    function show(k, auto) {
      i = k;
      verbs.forEach((v, n) => v.classList.toggle('on', n === k));
      shots.forEach((s, n) => s.classList.toggle('on', n === k));
      bars.forEach((b, n) => { b.classList.remove('run'); b.classList.toggle('done', n < k); });
      void sec.offsetWidth; bars[k].classList.add('run');
      line.classList.add('swap');
      setTimeout(() => { line.textContent = copy[k][0]; line.classList.remove('swap'); }, 220);
      chip.textContent = copy[k][1]; chip.classList.remove('pop'); void chip.offsetWidth; chip.classList.add('pop');
      clearTimeout(timer); timer = setTimeout(next, HOLD);
    }
    const next = () => { if (!visible || document.hidden) { timer = setTimeout(next, 800); return; } show((i + 1) % 4); };
    verbs.forEach((v, n) => v.addEventListener('click', () => show(n)));
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.3 }).observe(sec);
    if (document.documentElement.dataset.hero === 'b') show(0);
  })();

  /* ------------------------------------------------------------------
     Reveal on view: once, 25% visible, never replayed
  ------------------------------------------------------------------ */
  $$('.snap li').forEach((li, i) => li.firstElementChild.nextElementSibling.style.setProperty('--i', i));
  $$('.rv').forEach((el, i) => {
    // stagger siblings inside the same parent
    const sibs = [...el.parentElement.children].filter(c => c.classList.contains('rv'));
    const idx = sibs.indexOf(el);
    if (idx > 0 && !el.style.getPropertyValue('--d')) el.style.setProperty('--d', Math.min(idx * 90, 360) + 'ms');
  });
  const io = new IntersectionObserver(entries => {
    entries.forEach(e => {
      // reveal when visible, or when already scrolled past (fast flicks skip frames)
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;
      e.target.classList.add('in');
      io.unobserve(e.target);
      if (e.target.matches('.tickets')) countUp(e.target);
    });
  }, { threshold: 0.25, rootMargin: '0px 0px -8% 0px' });
  $$('.rv, .tickets').forEach(el => io.observe(el));

  /* ------------------------------------------------------------------
     Number helpers
  ------------------------------------------------------------------ */
  const fmt = (n, dec = 0) => n.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  function tween(from, to, dur, step) {
    if (reduce) return step(to);
    const t0 = performance.now();
    const f = t => {
      const p = clamp((t - t0) / dur, 0, 1), e = 1 - Math.pow(1 - p, 3);
      step(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  }
  function countUp(root) {
    $$('[data-count]', root).forEach((el, i) => {
      const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), pre = el.dataset.prefix || '';
      setTimeout(() => tween(0, to, 900, v => { el.textContent = pre + fmt(v, dec); }), i * 140 + 250);
    });
  }

  /* ------------------------------------------------------------------
     Hero: parallax on the screens + the story toast
     (someone orders, pays, and the money shows up)
  ------------------------------------------------------------------ */
  const stage = $('#heroStage');
  if (stage && finePointer && !reduce) {
    hero.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      const px = (e.clientX - (r.left + r.width / 2)) / innerWidth;
      const py = (e.clientY - (r.top + r.height / 2)) / innerHeight;
      $$('.hs-layer', stage).forEach(l => {
        const d = +l.dataset.depth;
        l.style.translate = `${(px * d * -2).toFixed(1)}px ${(py * d * -2).toFixed(1)}px`;
      });
    });
    hero.addEventListener('pointerleave', () => $$('.hs-layer', stage).forEach(l => (l.style.translate = '')));
  }
  if ($('#toast')) {
  const orders = [
    ['Ngozi O.', 'paid for 2 items', 38000],
    ['Tunde A.', 'paid for 1 item', 22500],
    ['Bisi K.', 'paid for 4 items', 61000],
    ['Emeka N.', 'paid by bank transfer', 15800],
  ];
  const toast = $('#toast'), plus = $('#plus');
  let oi = 0, heroVisible = true, toastTimer;
  new IntersectionObserver(([e]) => { heroVisible = e.isIntersecting; }, { threshold: 0.2 }).observe(hero);
  function nextOrder() {
    if (!heroVisible || document.hidden) { toastTimer = setTimeout(nextOrder, 1500); return; }
    const [n, s, amt] = orders[oi++ % orders.length];
    $('#toastTitle').textContent = 'New order: ₦' + fmt(amt);
    $('#toastSub').textContent = n + ' ' + s;
    plus.textContent = '+₦' + fmt(amt);
    toast.classList.add('show');
    setTimeout(() => { plus.classList.remove('go'); void plus.offsetWidth; plus.classList.add('go'); }, 650);
    setTimeout(() => toast.classList.remove('show'), 3600);
    toastTimer = setTimeout(nextOrder, 6200);
  }
  toastTimer = setTimeout(nextOrder, reduce ? 99999999 : 2600);
  }

  /* ------------------------------------------------------------------
     Pinned steps: scroll picks the step, stage cross-slides
  ------------------------------------------------------------------ */
  const steps = $('#how'), items = $$('.step', steps), states = $$('.state', steps), stageNum = $('#stageNum');
  let cur = -1;
  function setStep(i, animate = true) {
    if (i === cur) return;
    const prev = cur; cur = i;
    items.forEach((it, k) => {
      it.classList.toggle('active', k === i);
      $('.step-h', it).setAttribute('aria-expanded', String(k === i));
    });
    states.forEach((s, k) => {
      if (k === i) {
        s.classList.remove('out');
        if (animate) s.classList.add('pre');
        s.classList.add('on');
        void s.offsetWidth;
        s.classList.remove('pre');
      } else if (k === prev && animate) {
        s.classList.remove('on'); s.classList.add('out');
        setTimeout(() => s.classList.remove('out'), 520);
      } else s.classList.remove('on', 'out');
    });
    if (stageNum.textContent !== String(i + 1)) {
      stageNum.textContent = i + 1;
      stageNum.classList.remove('swap'); void stageNum.offsetWidth; stageNum.classList.add('swap');
    }
  }
  // phones: mark each step when it scrolls into view so its entrance plays
  const stepIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting || e.boundingClientRect.top < 0) { e.target.classList.add('seen'); stepIO.unobserve(e.target); }
  }), { threshold: 0.2 });
  items.forEach(it => stepIO.observe(it));
  // phones: a step opens once its heading passes 60% of the screen, closes again when scrolled back above it
  let want = [];
  const setOpen = (it, open) => { it.classList.toggle('active', open); $('.step-h', it).setAttribute('aria-expanded', String(open)); };
  function mobileSteps() {
    items.forEach((it, k) => {
      const t = $('.step-h', it).getBoundingClientRect().top;
      const w = want[k] ? t < innerHeight * 0.72 : t < innerHeight * 0.6; // small dead zone so it never flickers
      if (w !== want[k]) { want[k] = w; setOpen(it, w); }
    });
  }
  const pinRange = () => steps.offsetHeight - innerHeight;
  onScroll(() => {
    if (mobileMQ.matches) { mobileSteps(); return; }
    if (!steps) return;
    const rect = steps.getBoundingClientRect();
    const p = clamp(-rect.top / pinRange(), 0, 1);
    const idx = Math.min(4, Math.floor(p * 5));
    setStep(idx);
    const f = clamp(p * 5 - idx, 0, 1);
    items.forEach((it, k) => { $('.bar i', it).style.width = (k < idx ? 100 : k === idx ? f * 100 : 0) + '%'; });
  });
  items.forEach((it, k) => $('.step-h', it).addEventListener('click', () => {
    if (mobileMQ.matches) setOpen(it, !it.classList.contains('active'));
    else {
      const top = steps.getBoundingClientRect().top + scrollY;
      scrollTo({ top: top + ((k + 0.04) / 5) * pinRange(), behavior: reduce ? 'auto' : 'smooth' });
    }
  }));
  const syncMode = () => {
    cur = -1;
    if (mobileMQ.matches) { want = []; items.forEach(x => setOpen(x, false)); states.forEach(s => s.classList.remove('on', 'out')); mobileSteps(); $$('.bar i', steps).forEach(b => (b.style.width = '')); }
    else { setStep(0, false); kick(); }
  };
  if (steps) mobileMQ.addEventListener("change", syncMode);
  if (steps) syncMode();

  /* ------------------------------------------------------------------
     Atlas: the chat plays itself, then the stickers pop
  ------------------------------------------------------------------ */
  const phone = $('#atlasPhone'), chat = $('#chat');
  let chatRun = 0;
  async function playChat() {
    const id = ++chatRun;
    const live = () => id === chatRun;
    const nodes = [...chat.children];
    nodes.forEach(n => n.classList.remove('shown'));
    phone.classList.remove('done');
    chat.scrollTop = 0;
    if (reduce) { nodes.forEach(n => !n.classList.contains('typing') && n.classList.add('shown')); phone.classList.add('done'); return; }
    await sleep(500);
    for (const n of nodes) {
      if (!live()) return;
      if (n.classList.contains('typing')) { n.classList.add('shown'); chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' }); await sleep(900); n.classList.remove('shown'); continue; }
      n.classList.add('shown');
      chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' });
      await sleep(n.classList.contains('user') ? 650 : n.classList.contains('inv') ? 2600 : 1300);
    }
    if (live()) phone.classList.add('done');
  }
  if (phone) new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); playChat(); } }, { threshold: 0.4 }).observe(phone);
  $('#replay')?.addEventListener('click', playChat);

  /* ------------------------------------------------------------------
     Pricing: the token slider
  ------------------------------------------------------------------ */
  const calc = $('#calc'), packs = $$('.pack');
  const packSizes = [100, 250, 500, 1000], packNaira = ['₦1,000', '₦2,500', '₦5,000', '₦10,000'];
  let shownTokens = 82, lastPack = -1;
  function updateCalc(initial) {
    if (!calc) return;
    const vals = $$('input', calc).map(i => {
      i.style.setProperty('--p', (i.value / i.max * 100) + '%');
      $(`output[data-o="${i.dataset.k}"]`, calc).textContent = i.value;
      return +i.value;
    });
    const tokens = vals.reduce((a, b) => a + b, 0);
    tween(shownTokens, tokens, initial ? 0 : 350, v => {
      $('#calcTokens').textContent = Math.round(v);
      $('#calcNaira').textContent = '₦' + fmt(Math.round(v) * 10);
    });
    shownTokens = tokens;
    const k = packSizes.findIndex(s => s >= tokens);
    $('#calcPack').textContent = tokens === 0 ? 'Slide to see what a month of extras would cost.'
      : k === -1 ? 'That is more than the biggest pack, so you would top up more than once a month.'
      : `Your month fits in the ${packSizes[k]}-token pack (${packNaira[k]}).`;
    if (k !== lastPack && !initial && k >= 0) { packs[k].classList.remove('hit'); void packs[k].offsetWidth; packs[k].classList.add('hit'); }
    lastPack = k;
  }
  $$('input', calc).forEach(i => i.addEventListener('input', () => updateCalc(false)));
  updateCalc(true);

  /* ------------------------------------------------------------------
     FAQ: one open at a time, arrow keys, deep links
  ------------------------------------------------------------------ */
  const qs = $$('.q');
  const openQ = q => {
    qs.forEach(x => { const on = x === q; x.classList.toggle('open', on); $('button', x).setAttribute('aria-expanded', String(on)); });
  };
  qs.forEach(q => $('button', q).addEventListener('click', () => (q.classList.contains('open') ? openQ(null) : openQ(q))));
  $('#faqList')?.addEventListener('keydown', e => {
    const btns = qs.map(q => $('button', q)), i = btns.indexOf(document.activeElement);
    if (i < 0) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); btns[(i + 1) % btns.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); btns[(i - 1 + btns.length) % btns.length].focus(); }
  });
  const fromHash = () => {
    const q = location.hash.startsWith('#faq-') && document.getElementById(location.hash.slice(1));
    if (q && q.classList.contains('q')) { openQ(q); q.classList.add('in'); q.scrollIntoView({ block: 'center' }); }
  };
  addEventListener('hashchange', fromHash); fromHash();

  /* ------------------------------------------------------------------
     Footer: peekers rise, eyes follow, blink, wordmark slides up
  ------------------------------------------------------------------ */
  new IntersectionObserver(([e]) => { if (e.isIntersecting) foot.classList.add('seen'); }, { threshold: 0.12 }).observe(foot);
  const eyes = $$('.eye', foot);
  const look = (cx, cy) => eyes.forEach(eye => {
    const r = eye.getBoundingClientRect(), x = cx - (r.left + r.width / 2), y = cy - (r.top + r.height / 2);
    const d = Math.hypot(x, y) || 1, m = Math.min(8, d / 14);
    $('i', eye).style.transform = `translate(${(x / d * m).toFixed(1)}px,${(y / d * m).toFixed(1)}px)`;
  });
  if (finePointer && !reduce) addEventListener('pointermove', e => look(e.clientX, e.clientY), { passive: true });
  let lastY = scrollY;
  onScroll(y => {
    if (reduce) return;
    if (!finePointer) { const dir = y > lastY ? 1 : -1; $$('.eye i', foot).forEach(p => (p.style.transform = `translate(0,${dir * 6}px)`)); }
    lastY = y;
  });
  (function blinkLoop() {
    if (!reduce) eyes.forEach(e => { e.classList.remove('blink'); void e.offsetWidth; e.classList.add('blink'); });
    setTimeout(blinkLoop, 4000 + Math.random() * 3000);
  })();
  const wm = $('#wordmark');
  onScroll(() => {
    if (reduce) { wm.style.setProperty('--wy', '0%'); return; }
    const r = foot.getBoundingClientRect();
    const p = clamp((innerHeight - r.top) / (foot.offsetHeight * 0.95), 0, 1);
    wm.style.setProperty('--wy', (45 * (1 - p)).toFixed(1) + '%');
  });

  /* ------------------------------------------------------------------
     The dotted trail: a line that links the page and draws as you scroll
     (desktop only). Rebuilt from real section positions, never hardcoded.
  ------------------------------------------------------------------ */
  const svg = $('#trail'), NS = 'http://www.w3.org/2000/svg';
  let trail = null;
  const el = (n, a = {}) => { const e = document.createElementNS(NS, n); Object.entries(a).forEach(([k, v]) => e.setAttribute(k, v)); return e; };

  function buildTrail() {
    svg.innerHTML = ''; trail = null;
    if (mobileMQ.matches) return;
    const W = document.documentElement.clientWidth, H = document.documentElement.scrollHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('width', W); svg.setAttribute('height', H);
    const secs = $$('[data-path]');
    const top = s => s.getBoundingClientRect().top + scrollY;
    const xR = W - 30, xL = 30, colour = s => (s.dataset.path === 'green' ? '#26AE5F' : '#141414');
    const segs = []; let full = '';
    let x = xR, y = top(secs[0]) + 150;
    full += `M${x} ${y}`;
    for (let i = 1; i < secs.length; i++) {
      const yb = top(secs[i]), y0 = yb + 6, y1 = yb + 78, nx = x === xR ? xL : xR, ym = (y0 + y1) / 2;
      const run = `M${x} ${y} L${x} ${y0}`;
      segs.push({ d: run, c: colour(secs[i - 1]) });
      const sw = `M${x} ${y0} C${x} ${ym} ${nx} ${ym} ${nx} ${y1}`;
      segs.push({ d: sw, c: colour(secs[i]) === '#26AE5F' ? '#26AE5F' : colour(secs[i - 1]) });
      full += ` L${x} ${y0} C${x} ${ym} ${nx} ${ym} ${nx} ${y1}`;
      x = nx; y = y1;
    }
    const last = secs[secs.length - 1];
    const yEnd = top(last) + last.offsetHeight - clamp(last.offsetHeight * 0.18, 140, 280);
    segs.push({ d: `M${x} ${y} L${x} ${yEnd}`, c: colour(last) });
    full += ` L${x} ${yEnd}`;

    const defs = el('defs'), mask = el('mask', { id: 'trailMask', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H });
    const mp = el('path', { d: full, fill: 'none', stroke: '#fff', 'stroke-width': 16 });
    mask.append(mp); defs.append(mask); svg.append(defs);
    const g = el('g', { mask: 'url(#trailMask)' });
    segs.forEach(s => g.append(el('path', { d: s.d, fill: 'none', stroke: s.c, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-dasharray': '0.1 12' })));
    svg.append(g);
    const L = mp.getTotalLength();
    mp.setAttribute('stroke-dasharray', L); mp.setAttribute('stroke-dashoffset', L);
    // sample y by length (path is monotonic in y)
    const N = Math.ceil(L / 14), ys = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) ys[i] = mp.getPointAtLength(Math.min(L, (i / N) * L)).y;
    const endPt = mp.getPointAtLength(L);
    svg.append(el('circle', { class: 'trail-end', cx: endPt.x, cy: endPt.y, r: 9 }));
    const dot = el('circle', { class: 'trail-dot', r: 9, cx: -50, cy: -50 });
    svg.append(dot);
    trail = { mp, L, ys, N, dot };
    drawTrail();
  }
  function lenAtY(t) {
    const { ys, N, L } = trail;
    if (t <= ys[0]) return 0;
    if (t >= ys[N]) return L;
    let lo = 0, hi = N;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; ys[m] < t ? (lo = m) : (hi = m); }
    const f = (t - ys[lo]) / ((ys[hi] - ys[lo]) || 1);
    return ((lo + f) / N) * L;
  }
  let idleT;
  function drawTrail() {
    if (!trail || mobileMQ.matches) return;
    const reveal = reduce ? trail.L : lenAtY(scrollY + innerHeight * 0.62);
    trail.mp.setAttribute('stroke-dashoffset', trail.L - reveal);
    const pt = trail.mp.getPointAtLength(reveal);
    trail.dot.setAttribute('cx', reveal > 1 ? pt.x : -50); trail.dot.setAttribute('cy', reveal > 1 ? pt.y : -50);
    trail.dot.classList.remove('idle');
    clearTimeout(idleT); idleT = setTimeout(() => trail && trail.dot.classList.add('idle'), 800);
  }
  onScroll(drawTrail);
  let rt;
  const rebuild = () => { clearTimeout(rt); rt = setTimeout(buildTrail, 150); };
  addEventListener('resize', rebuild);
  addEventListener('load', () => { buildTrail(); });
  new ResizeObserver(rebuild).observe(document.body);
  mobileMQ.addEventListener('change', buildTrail);
  document.fonts && document.fonts.ready.then(buildTrail);
  buildTrail();
})();
