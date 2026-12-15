/* Hero C (market collage) and hero D (card fan). Loaded only by hero-c.html and hero-d.html. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const visibleOf = (el, set) => new IntersectionObserver(([e]) => set(e.isIntersecting), { threshold: 0.15 }).observe(el);

  /* ---------- C ---------- */
  const heroC = $('#heroC');
  if (heroC) {
    // the order card keeps getting new orders
    const orders = [['Ngozi O.', 'paid for 2 items', '38,000'], ['Tunde A.', 'paid for 1 item', '22,500'], ['Bisi K.', 'paid for 4 items', '61,000'], ['Emeka N.', 'paid by bank transfer', '15,800']];
    const card = $('#hcOrder'), t = $('#hcOrderT'), s = $('#hcOrderS');
    let oi = 0, seen = true;
    visibleOf(heroC, v => (seen = v));
    if (!reduce) setInterval(() => {
      if (!seen || document.hidden) return;
      const [n, d, a] = orders[++oi % orders.length];
      t.textContent = 'New order: ₦' + a; s.textContent = n + ' ' + d;
      card.classList.remove('tick'); void card.offsetWidth; card.classList.add('tick');
    }, 5200);

    // the WhatsApp message types itself out
    const atlas = $('.hc-atlas'), out = $('#hcType'), msg = 'Invoice Ngozi ₦38,000, due Friday';
    if (reduce) { out.textContent = msg; atlas.classList.add('done'); }
    else (async () => { await sleep(2300); for (const ch of msg) { out.textContent += ch; await sleep(38 + Math.random() * 40); } await sleep(900); atlas.classList.add('done'); })();

    // the collage drifts a little with the pointer
    if (finePointer && !reduce) {
      const col = $('#hcCol');
      const depth = { 'hc-photo': 6, 'hc-tag': 14, 'hc-phone': 12, 'hc-order': 22, 'hc-tix': 18, 'hc-atlas': 16, 'hc-ship': 20 };
      heroC.addEventListener('pointermove', e => {
        const r = col.getBoundingClientRect();
        const px = (e.clientX - (r.left + r.width / 2)) / innerWidth, py = (e.clientY - (r.top + r.height / 2)) / innerHeight;
        $$('.hc-it', col).forEach(el => {
          const k = Object.keys(depth).find(c => el.classList.contains(c));
          el.style.translate = `${(px * depth[k] * -2).toFixed(1)}px ${(py * depth[k] * -2).toFixed(1)}px`;
        });
      });
      heroC.addEventListener('pointerleave', () => $$('.hc-it', col).forEach(el => (el.style.translate = '')));
    }
  }

  /* ---------- D ---------- */
  const heroD = $('#heroD');
  if (heroD) {
    // the two highlights trade places now and then
    const h1 = $('#hdH1');
    let seen = true;
    visibleOf(heroD, v => (seen = v));
    if (!reduce) setInterval(() => { if (seen && !document.hidden) h1.classList.toggle('swap'); }, 3800);

    // the card fan: drifts by itself, drag or swipe to look around
    const fan = $('#hdFan'), track = $('#hdTrack');
    const set = $$('.hd-card', track);
    set.forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); track.appendChild(k); });
    let x = 0, vel = 0, dragging = false, hover = false, setW = 0, lastX = 0, startX = 0, moved = 0;
    const measure = () => { setW = track.scrollWidth / 2 + 18; if (!x) x = -setW * 0.04; };
    measure(); addEventListener('resize', measure); if (document.fonts) document.fonts.ready.then(measure);
    const wrap = () => { if (x <= -setW) x += setW; if (x > 0) x -= setW; };
    const paint = () => { track.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; };
    fan.addEventListener('pointerdown', e => { dragging = true; moved = 0; startX = lastX = e.clientX; vel = 0; fan.classList.add('drag'); fan.setPointerCapture(e.pointerId); });
    fan.addEventListener('pointermove', e => { if (!dragging) return; const dx = e.clientX - lastX; lastX = e.clientX; moved += Math.abs(dx); x += dx; vel = dx; wrap(); paint(); });
    const end = () => { dragging = false; fan.classList.remove('drag'); };
    fan.addEventListener('pointerup', end); fan.addEventListener('pointercancel', end);
    fan.addEventListener('pointerenter', () => { if (finePointer) hover = true; });
    fan.addEventListener('pointerleave', () => { hover = false; });
    fan.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { vel = 28; } if (e.key === 'ArrowLeft') { vel = -28; } });
    fan.tabIndex = 0;
    const speed = matchMedia('(max-width: 900px)').matches ? 0.45 : 0.6;
    (function loop() {
      if (!dragging) {
        if (Math.abs(vel) > 0.05) { x += vel; vel *= 0.94; }
        else if (!reduce && seen && !hover && !document.hidden) x -= speed;
        wrap(); paint();
      }
      requestAnimationFrame(loop);
    })();
  }
})();
