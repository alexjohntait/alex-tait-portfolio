/* Experimental features, switched on and off from Studio's Features tab.
   The next line is rewritten by Studio on Save: keep it on one line. */
window.SITE_FEATURES = {"trail":false,"lines":false,"glow":false,"tilt":true,"wobble":false,"float":false,"mono":false,"pop":false,"eyes":false,"takeover":false,"shuffle":false,"blob":false,"sticker":false,"jelly":false,"skew":false,"disco":false,"radius":6,"gap":100,"cols":1,"zoom":103,"logo":100,"magnet":true,"peel":false,"night":true,"doodle":false,"sound":false,"confetti":false,"secret":false,"rough":false,"accent":"#ff1f1f","ink":"","paper":"#f7f7f7"};
window.SITE_STICKERS = [{"id":"tmxjhju13","page":"index","x":39.8,"y":26.4,"w":22,"rot":0,"par":0,"z":"front","phones":true,"kind":"text","text":"Illustration and motion designer based between Bath and London. Bringing playful simplicity to briefs, using characters, colour, and exciting compositions — I've worked with the likes of Netflix, Apple, Google and Adidas to bring campaigns a human touch.","fs":1.7,"pad":5,"bg":"#f2f2f2","fg":"#3300ff","align":"left","html":"Illustration and motion designer based between Bath and London. Bringing playful simplicity to briefs, using characters, colour, and exciting compositions — I've worked with the likes of Netflix, Apple, Google and Adidas to bring campaigns a human touch.","tcols":1,"tgap":1.3,"mode":"grid","after":"dark-zone","cols":2},{"id":"smxjn73jz","page":"index","x":51.5,"y":53.9,"w":16,"rot":0,"par":0,"z":"front","phones":false,"src":"images/sticker-smxjn73js.gif"}];

(() => {
  const LIST = [
    ['trail',  'Cursor trail',     'The orange ink line that follows the pointer.'],
    ['lines',  'Project lines',    'A line under each project that turns orange on hover.'],
    ['glow',   'Glow',             'Light spills from each tile in the project’s own colour.'],
    ['tilt',   'Tilt',             'Tiles lean towards the pointer in 3D.'],
    ['wobble', 'Boiling line',     'Artwork jitters like frame-by-frame animation on hover.'],
    ['float',  'Float',            'Tiles drift gently up and down.'],
    ['mono',   'Colour on hover',  'Work sits in black and white until you point at it.'],
    ['pop',    'Click burst',      'Every click throws out a burst of colour.'],
    ['eyes',   'Watching eyes',    'A little character peeks up and watches the pointer.'],
    ['takeover', 'Page takeover',  'The whole page takes on each project’s colour as you point at it.'],
    ['shuffle', 'Shuffle',         'A button that deals the projects out in a random order.'],
    ['blob',   'Blobs',           'Tiles melt into slow, wobbly shapes.'],
    ['sticker', 'Stickers',       'Work gets a white border and sits a little crooked.'],
    ['jelly',  'Jelly',           'Tiles squash and wobble when you touch them.'],
    ['skew',   'Scroll wobble',   'The grid leans as you scroll, then springs back.'],
    ['disco',  'Disco',           'Colours cycle through the rainbow on hover.'],
    ['magnet', 'Magnetic tiles',  'Tiles drift towards the pointer as it passes.'],
    ['peel',   'Peel-off stickers', 'Visitors can pick up your stickers and move them. They go back on reload.'],
    ['night',  'Day and night',   'After 7pm, visitors see the site in dark colours.'],
    ['doodle', 'Doodle',          'A pen button: visitors can scribble over the page.'],
    ['sound',  'Pops',            'Soft pops on hover, once a visitor has clicked something.'],
    ['confetti', 'Email confetti', 'Confetti when someone clicks your email address.'],
    ['secret', 'Secret code',     'Type “alex” anywhere for a surprise.'],
    ['rough',  'Hand-drawn frames', 'A wobbly pen line around each piece of work.'],
  ];
  /* the site's own colours; empty means as designed */
  const COLOURWAYS = [
    ['accent', 'Accent', '#ff4a1d'],
    ['ink',    'Text',   '#16120f'],
    ['paper',  'Background', '#ffffff'],
  ];
  /* key, label, min, max, step, how the site comes, unit */
  const SLIDERS = [
    ['radius', 'Corners', 0, 120, 1, 6, 'px'],
    ['gap',    'Spacing', 0, 250, 5, 100, '%'],
    ['cols',   'Columns', 1, 6, 1, 1, ''],       /* 1 = leave it to the screen size */
    ['zoom',   'Hover zoom', 100, 140, 1, 103, '%'],
    ['logo',   'Logo size', 40, 220, 5, 100, '%'],
  ];
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOVER = matchMedia('(hover: hover)').matches;
  const root = document.documentElement;
  const COLOURS = ['#ff4a1d', '#ffc400', '#ff8fb1', '#244aff', '#82d33c', '#7a3cff'];
  let flags = {};

  const css = document.createElement('style');
  css.textContent = `
    html:not(.fx-trail) #ink { display: none; }

    .fx-lines .card .m { position: relative; }
    .fx-lines .card .m::before, .fx-lines .card .m::after {
      content: ''; position: absolute; left: 0; right: 0; top: calc(100% + 14px); height: 2px;
      background: var(--ink); opacity: .16;
    }
    .fx-lines .card .m::after {
      background: var(--accent); opacity: 1; transform: scaleX(0); transform-origin: left;
      transition: transform .45s cubic-bezier(.16, 1, .3, 1);
    }
    .fx-lines .card:hover .m::after { transform: scaleX(1); }

    .fx-glow .card .shot { box-shadow: 0 0 34px -4px var(--tab, var(--fx-glow, var(--accent))); transition: box-shadow .35s ease; }
    .fx-glow .card:hover .shot { box-shadow: 0 0 76px 8px var(--tab, var(--fx-glow, var(--accent))); }
    /* the home page has a hover glow of its own: the one switch runs both */
    html:not(.fx-glow) .card:not(.sketch):hover .shot { box-shadow: none; }
    .fx-glow .card.sketch .shot { box-shadow: none; }

    .fx-mono .card img, .fx-mono .card video { filter: grayscale(1); }
    .fx-mono .card:hover img, .fx-mono .card:hover video { filter: none; }

    .fx-takeover, .fx-takeover body { transition: background-color .5s ease; }
    .fx-takeover .name img { filter: none; }

    #fx-eyes { position: fixed; right: clamp(20px, 5vw, 90px); bottom: 0; width: 104px; height: 78px; z-index: 60; pointer-events: none;
      background: #16120f; border-radius: 52px 52px 0 0; transition: transform .45s cubic-bezier(.16, 1, .3, 1); }
    #fx-eyes.duck { transform: translateY(58px); }
    #fx-eyes i { position: absolute; top: 18px; width: 34px; height: 34px; border-radius: 50%; background: #fff; overflow: hidden; transition: scale .1s; }
    #fx-eyes i:first-child { left: 15px; } #fx-eyes i:last-child { right: 15px; }
    #fx-eyes i::after { content: ''; position: absolute; left: 9px; top: 9px; width: 16px; height: 16px; border-radius: 50%; background: #16120f;
      transform: translate(var(--x, 0px), var(--y, 0px)); }
    #fx-eyes.blink i { scale: 1 .08; }

    #fx-shuffle { position: fixed; left: 50%; bottom: 24px; transform: translateX(-50%); z-index: 60; border: 0; border-radius: 99px; cursor: pointer;
      padding: 13px 24px; background: var(--ink); color: var(--paper); font: 600 16px var(--sans); letter-spacing: -.01em; }
    #fx-shuffle:hover { background: var(--accent-sm); }
    #fx-shuffle:focus-visible { outline: 3px solid var(--accent); outline-offset: 3px; }

    .fx-gap #grid {
      --colgap: calc((clamp(16px, 1.8vw, 32px) + 20px) * var(--fx-gap));
      --rowgap: calc((clamp(26px, 3vw, 52px) + 20px) * var(--fx-gap));
    }
    @media (min-width: 621px) { .fx-cols #grid { --cols: var(--fx-cols); } }
    @media (hover: hover) { .fx-zoom .card:hover .shot img, .fx-zoom .card:hover .vid { transform: scale(var(--fx-zoom)); } }

    html.fx-sticker .card:not(.sketch) .shot, html.fx-sticker .card:not(.sketch):hover .shot {
      border: clamp(6px, .7vw, 11px) solid #fff; box-shadow: 0 2px 5px rgba(0,0,0,.18), 0 8px 18px rgba(0,0,0,.16);
      rotate: var(--fx-rot, 0deg);
    }

    @media (prefers-reduced-motion: no-preference) {
      .fx-sticker .card:not(.sketch):hover .shot { rotate: 0deg; }
      .fx-sticker .card .shot { transition: rotate .4s cubic-bezier(.16, 1, .3, 1), transform .25s ease-out; }
      .fx-blob .card .shot { animation: fxBlob 9s ease-in-out infinite alternate; animation-delay: var(--fx-delay, 0s); }
      .fx-disco .card:hover .shot img, .fx-disco .card:hover .vid { animation: fxDisco 1.8s linear infinite; }
      .fx-float .card .shot { animation: fxFloat 5s ease-in-out infinite alternate; animation-delay: var(--fx-delay, 0s); }
      .fx-float.fx-blob .card .shot { animation: fxFloat 5s ease-in-out infinite alternate, fxBlob 9s ease-in-out infinite alternate; animation-delay: var(--fx-delay, 0s); }
      .fx-wobble .card:hover .shot { filter: url(#fx-boil); }
      .fx-tilt .card .shot { transition: transform .25s ease-out, box-shadow .35s ease; }
    }
    @media (prefers-reduced-motion: reduce) { .fx-lines .card .m::after { transition: none; } }
    @keyframes fxBlob {
      0% { border-radius: 62% 38% 46% 54% / 44% 58% 42% 56%; }
      50% { border-radius: 42% 58% 60% 40% / 58% 40% 60% 42%; }
      100% { border-radius: 54% 46% 38% 62% / 40% 52% 48% 60%; }
    }
    @keyframes fxDisco { to { filter: hue-rotate(360deg); } }
    @keyframes fxFloat { from { translate: 0 -5px; } to { translate: 0 7px; } }
  `;
  document.head.appendChild(css);

  /* many projects are set on black or white, which cannot glow: use whichever
     of the project's two colours is the more colourful, else the accent */
  const chroma = hex => {
    const m = /^#([0-9a-f]{6})$/i.exec(hex || '');
    if (!m) return 0;
    const n = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16));
    return Math.max(...n) - Math.min(...n);
  };
  document.querySelectorAll('.card').forEach((el, i) => {
    el.style.setProperty('--fx-rot', (((i * 37) % 9) - 4) * .8 + 'deg');
    el.style.setProperty('--fx-delay', -(i * 1.37 % 10) + 's');
    const p = typeof PROJECTS !== 'undefined' && PROJECTS.find(x => x.id === el.dataset.id);
    if (!p) return;
    const best = chroma(p.fg) > chroma(p.bg) ? p.fg : p.bg;
    if (chroma(best) > 40) el.style.setProperty('--fx-glow', best);
  });

  /* tilt */
  let leaning = null;
  const level = () => { if (leaning) leaning.style.transform = ''; leaning = null; };
  addEventListener('pointermove', e => {
    if (!flags.tilt || REDUCED || !HOVER) return;
    const card = e.target.closest && e.target.closest('.card');
    const shot = card && card.querySelector('.shot');
    if (shot !== leaning) level();
    if (!shot) return;
    leaning = shot;
    const r = card.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = Math.max(-.5, Math.min(.5, (e.clientY - r.top) / r.height - .5));
    shot.style.transform = `perspective(900px) rotateX(${(-y * 10).toFixed(2)}deg) rotateY(${(x * 10).toFixed(2)}deg)`;
  }, { passive: true });
  document.addEventListener('pointerleave', level);

  /* boiling line: the displacement is redrawn eight times a second */
  let boil = null;
  function setBoil(on) {
    if (!on) { clearInterval(boil); boil = null; return; }
    if (boil || REDUCED) return;
    if (!document.getElementById('fx-boil')) {
      document.body.insertAdjacentHTML('beforeend', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="fx-boil"><feTurbulence type="turbulence" baseFrequency="0.018" numOctaves="2" seed="1"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter></svg>`);
    }
    const t = document.querySelector('#fx-boil feTurbulence');
    let seed = 1;
    boil = setInterval(() => t.setAttribute('seed', seed = seed % 6 + 1), 125);
  }

  /* click burst */
  addEventListener('pointerdown', e => {
    if (!flags.pop || REDUCED || !document.body.animate) return;
    for (let i = 0; i < 14; i++) {
      const d = document.createElement('i'), s = 6 + Math.random() * 10;
      d.style.cssText = `position:fixed;z-index:90;pointer-events:none;left:${e.clientX - s / 2}px;top:${e.clientY - s / 2}px;width:${s}px;height:${s}px;border-radius:${i % 3 ? '50%' : '2px'};background:${COLOURS[i % COLOURS.length]}`;
      document.body.appendChild(d);
      const a = i / 14 * Math.PI * 2, r = 40 + Math.random() * 70;
      d.animate([{ transform: 'none' }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r}px) rotate(200deg) scale(0)` }],
        { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' }).onfinish = () => d.remove();
    }
  }, true);

  /* watching eyes */
  let eyes = null, blinker = null;
  function setEyes(on) {
    if (!on) { if (eyes) eyes.remove(); eyes = null; clearInterval(blinker); return; }
    if (eyes) return;
    eyes = document.createElement('div'); eyes.id = 'fx-eyes'; eyes.setAttribute('aria-hidden', 'true'); eyes.innerHTML = '<i></i><i></i>';
    document.body.appendChild(eyes);
    const e = eyes;
    if (!REDUCED) blinker = setInterval(() => { e.classList.add('blink'); setTimeout(() => e.classList.remove('blink'), 130); }, 3700);
  }
  addEventListener('pointermove', e => {
    if (!eyes) return;
    const box = eyes.getBoundingClientRect();
    if (!REDUCED) eyes.classList.toggle('duck', e.clientX > box.left - 30 && e.clientX < box.right + 30 && e.clientY > innerHeight - 120);
    for (const i of eyes.children) {
      const r = i.getBoundingClientRect(), a = Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2);
      i.style.setProperty('--x', (Math.cos(a) * 8).toFixed(1) + 'px'); i.style.setProperty('--y', (Math.sin(a) * 8).toFixed(1) + 'px');
    }
  }, { passive: true });

  /* page takeover */
  let held = null;
  function tint(card) {
    if (card === held) return;
    held = card;
    const st = card && getComputedStyle(card);
    const c = st && (st.getPropertyValue('--tab').trim() || st.getPropertyValue('--fx-glow').trim() || '#ff4a1d');
    const v = c ? 'color-mix(in srgb, ' + c + ' 42%, #fff)' : '';
    root.style.backgroundColor = v; document.body.style.backgroundColor = v;
  }
  addEventListener('pointerover', e => { if (flags.takeover && HOVER) tint(e.target.closest ? e.target.closest('.card:not(.sketch)') : null); }, { passive: true });
  document.addEventListener('pointerleave', () => tint(null));

  /* shuffle: gather the tiles to the middle of the screen and deal them out */
  let dealBtn = null, original = null, restore = null;
  const gridEl = document.getElementById('grid');
  function deal(order) {
    order.forEach(el => gridEl.appendChild(el));
    dispatchEvent(new Event('resize'));
    if (REDUCED) return;
    scrollTo({ top: 0 });
    order.forEach((el, i) => {
      const r = el.getBoundingClientRect();
      if (r.top > innerHeight * 1.5) return;
      const x = innerWidth / 2 - r.left - r.width / 2, y = innerHeight * .6 - r.top - r.height / 2;
      el.animate([{ transform: 'translate(' + x + 'px,' + y + 'px) rotate(' + ((i % 5 - 2) * 9) + 'deg) scale(.35)', opacity: i < 7 ? 1 : 0 }, { transform: 'none', opacity: 1 }],
        { duration: 750, delay: i * 55, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' });
    });
  }
  function setShuffle(on) {
    if (!gridEl) return;
    if (!on) { if (dealBtn) dealBtn.remove(); dealBtn = null; return; }
    if (dealBtn) return;
    dealBtn = document.createElement('button'); dealBtn.id = 'fx-shuffle'; dealBtn.type = 'button'; dealBtn.textContent = 'Shuffle';
    document.body.appendChild(dealBtn);
    dealBtn.addEventListener('click', () => {
      const now = [...gridEl.querySelectorAll('.card')], mixed = now.slice();
      for (let i = mixed.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [mixed[i], mixed[j]] = [mixed[j], mixed[i]]; }
      if (document.body.classList.contains('studio')) {
        /* in Studio the order on screen is what gets saved: show it, then put it back */
        original = original || now; clearTimeout(restore);
        restore = setTimeout(() => { original.forEach(el => gridEl.appendChild(el)); original = null; dispatchEvent(new Event('resize')); }, 3500);
      }
      deal(mixed);
    });
  }

  /* jelly */
  addEventListener('pointerover', e => {
    if (!flags.jelly || REDUCED || !e.target.closest) return;
    const card = e.target.closest('.card:not(.sketch)');
    if (!card || card.contains(e.relatedTarget)) return;
    card.querySelector('.shot').animate(
      { scale: ['1 1', '1.07 .92', '.95 1.05', '1.03 .98', '.99 1.01', '1 1'] }, { duration: 750, easing: 'ease-out' });
  }, { passive: true });

  /* scroll wobble: lean by the speed of the scroll, sprung back to level */
  let lastY = scrollY, lean = 0, push = 0, rolling = false;
  function roll() {
    push += (0 - lean) * .12; push *= .78; lean += push;
    if (Math.abs(lean) < .02 && Math.abs(push) < .02) { lean = push = 0; rolling = false; gridEl.style.transform = ''; return; }
    gridEl.style.transform = 'skewY(' + lean.toFixed(2) + 'deg)';
    requestAnimationFrame(roll);
  }
  addEventListener('scroll', () => {
    const d = scrollY - lastY; lastY = scrollY;
    if (!flags.skew || REDUCED || !gridEl) return;
    /* pivot on what is on screen, or a long page swings wildly */
    if (!rolling) gridEl.style.transformOrigin = '50% ' + (innerHeight / 2 - gridEl.getBoundingClientRect().top) + 'px';
    push = Math.max(-1.6, Math.min(1.6, push + d * .012));
    if (!rolling) { rolling = true; requestAnimationFrame(roll); }
  }, { passive: true });

  let layout = '';
  function applySliders(next) {
    const v = {};
    for (const [k, , lo, hi, , rest] of SLIDERS) {
      const n = typeof next[k] === 'number' ? Math.min(hi, Math.max(lo, next[k])) : rest;
      v[k] = flags[k] = n;
      root.classList.toggle('fx-' + k, n !== rest);
    }
    const css = (name, on, val) => on ? root.style.setProperty(name, val) : root.style.removeProperty(name);
    css('--r', v.radius !== 6, v.radius + 'px');
    css('--fx-gap', v.gap !== 100, v.gap / 100);
    css('--fx-cols', v.cols > 1, v.cols);
    css('--fx-zoom', v.zoom !== 103, v.zoom / 100);
    css('--sigsz', v.logo !== 100, 'calc(clamp(72px, 12vw, 180px) * ' + v.logo / 100 + ')');
    /* tiles have changed size: have the grid measure itself again */
    const now = [v.gap, v.cols, v.logo, flags.sticker].join();
    if (now !== layout) { if (layout || now !== '100,1,100,false') dispatchEvent(new Event('resize')); layout = now; }
  }

  /* ── colours ── */
  const mix = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b);
    return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  function applyColours(next) {
    const hex = v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : '';
    const a = hex(next.accent), i = hex(next.ink), p = hex(next.paper);
    const set = (k, v) => v ? root.style.setProperty(k, v) : root.style.removeProperty(k);
    set('--accent', a); set('--accent-sm', a && mix(a, '#000000', .18)); set('--ink', i); set('--paper', p);
  }

  /* ── magnetic tiles ── */
  addEventListener('pointermove', e => {
    if (!flags.magnet || REDUCED || !HOVER) return;
    for (const c of document.querySelectorAll('.grid > .card')) {
      const r = c.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), d = Math.hypot(dx, dy), reach = Math.max(r.width, 260);
      const k = d < reach ? (1 - d / reach) * 14 / Math.max(d, 1) : 0;
      c.style.translate = k ? (dx * k).toFixed(1) + 'px ' + (dy * k).toFixed(1) + 'px' : '';
    }
  }, { passive: true });
  const unMagnet = () => document.querySelectorAll('.grid > .card').forEach(c => c.style.translate = '');

  /* ── day and night ── */
  function setNight() { const h = new Date().getHours(); root.classList.toggle('fx-dark', flags.night && (h >= 19 || h < 7)); }
  setInterval(setNight, 60000);

  /* ── doodle ── */
  let pen = null, pad = null;
  function setDoodle(on) {
    if (!on) { if (pen) { pen.remove(); pen = null; } if (pad) { pad.remove(); pad = null; } return; }
    if (pen) return;
    pen = document.createElement('button'); pen.id = 'fx-pen'; pen.type = 'button'; pen.textContent = '✎'; pen.title = 'Doodle on the page';
    pen.setAttribute('aria-pressed', 'false');
    pen.onclick = () => {
      if (pad) { pad.remove(); pad = null; pen.setAttribute('aria-pressed', 'false'); return; }
      pen.setAttribute('aria-pressed', 'true');
      pad = document.createElement('canvas'); pad.id = 'fx-pad';
      const dpr = devicePixelRatio || 1, H = document.documentElement.scrollHeight;
      pad.width = innerWidth * dpr; pad.height = H * dpr; pad.style.height = H + 'px';
      const g = pad.getContext('2d'); g.scale(dpr, dpr); g.lineCap = g.lineJoin = 'round'; g.lineWidth = 4;
      g.strokeStyle = getComputedStyle(root).getPropertyValue('--accent').trim() || '#ff4a1d';
      let last = null;
      pad.onpointerdown = e => { last = [e.pageX, e.pageY]; pad.setPointerCapture(e.pointerId); };
      pad.onpointermove = e => { if (!last) return; g.beginPath(); g.moveTo(...last); g.lineTo(e.pageX, e.pageY); g.stroke(); last = [e.pageX, e.pageY]; };
      pad.onpointerup = pad.onpointercancel = () => { last = null; };
      document.body.appendChild(pad);
    };
    document.body.appendChild(pen);
  }

  /* ── pops ── */
  let audio = null, armed = false, lastPop = null;
  addEventListener('pointerdown', () => { armed = true; }, { once: true, capture: true });
  addEventListener('pointerover', e => {
    if (!flags.sound || !armed || !HOVER) return;
    const c = e.target.closest && e.target.closest('.card');
    if (!c || c === lastPop) return;
    lastPop = c;
    try {
      audio = audio || new AudioContext();
      const o = audio.createOscillator(), v = audio.createGain(), t = audio.currentTime;
      o.frequency.setValueAtTime(520 + Math.random() * 380, t); o.frequency.exponentialRampToValueAtTime(180, t + .09);
      v.gain.setValueAtTime(.06, t); v.gain.exponentialRampToValueAtTime(.0001, t + .1);
      o.connect(v).connect(audio.destination); o.start(t); o.stop(t + .11);
    } catch (_) {}
  }, { passive: true });

  /* ── confetti ── */
  function confetti(x, y, n = 90) {
    if (REDUCED || !document.body.animate) return;
    for (let i = 0; i < n; i++) {
      const d = document.createElement('i'), a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 380;
      d.style.cssText = `position:fixed;z-index:95;pointer-events:none;left:${x}px;top:${y}px;width:${6 + Math.random() * 6}px;height:${4 + Math.random() * 8}px;background:${COLOURS[i % COLOURS.length]};border-radius:${i % 4 ? '1px' : '50%'}`;
      document.body.appendChild(d);
      d.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${Math.cos(a) * v}px, ${Math.sin(a) * v + 260}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }],
        { duration: 1100 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => d.remove();
    }
  }
  addEventListener('click', e => {
    const a = flags.confetti && e.target.closest && e.target.closest('a[href^="mailto:"]');
    if (a) confetti(e.clientX, e.clientY);
  });

  /* ── secret code ── */
  let typed = '';
  addEventListener('keydown', e => {
    if (!flags.secret || e.target.closest && e.target.closest('input, textarea, [contenteditable]')) return;
    typed = (typed + (e.key || '').toLowerCase()).slice(-4);
    if (typed !== 'alex') return;
    typed = '';
    confetti(innerWidth / 2, innerHeight / 2, 160);
    if (!REDUCED) for (const c of document.querySelectorAll('.card, .cs-fig')) {
      c.animate([{ rotate: '0deg', scale: 1 }, { rotate: (Math.random() < .5 ? -1 : 1) * 360 + 'deg', scale: .9 }, { rotate: '0deg', scale: 1 }],
        { duration: 1200, delay: Math.random() * 300, easing: 'cubic-bezier(.5,0,.2,1)' });
    }
  });

  /* ── hand-drawn frames: a turbulence filter roughs up a plain outline ── */
  const svgNS = 'http://www.w3.org/2000/svg', rough = document.createElementNS(svgNS, 'svg');
  rough.setAttribute('width', '0'); rough.setAttribute('height', '0'); rough.style.position = 'absolute';
  rough.innerHTML = '<filter id="fx-rough"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter>';
  document.body.appendChild(rough);

  const fx2 = document.createElement('style');
  fx2.textContent = `
    .fx-peel .fx-stk:not(.txt):not(.edit) { pointer-events: auto; cursor: grab; }
    .fx-peel .fx-stk:not(.txt):not(.edit):active { cursor: grabbing; }
    .fx-dark { --paper: #141217; --ink: #f1ece6; }
    .fx-dark .name img { filter: invert(1) hue-rotate(180deg); }
    #fx-pen { position: fixed; left: 20px; bottom: 20px; z-index: 61; width: 46px; height: 46px; border: 0; border-radius: 50%;
      background: var(--accent); color: #fff; font-size: 20px; cursor: pointer; box-shadow: 0 4px 14px rgba(0,0,0,.2); }
    #fx-pen[aria-pressed="true"] { background: var(--ink); color: var(--paper); }
    #fx-pad { position: absolute; left: 0; top: 0; width: 100%; z-index: 60; cursor: crosshair; touch-action: none; }
    .fx-rough .card:not(.sketch) .shot, .fx-rough .cs-m { overflow: visible; }
    .fx-rough .card:not(.sketch) .shot::after, .fx-rough .cs-m::after { content: ''; position: absolute; inset: -5px; border: 2.5px solid var(--ink);
      border-radius: calc(var(--r, 6px) + 4px); filter: url(#fx-rough); pointer-events: none; }
    .fx-rough .cs-m { position: relative; }
  `;
  document.head.appendChild(fx2);

  /* visitors moving stickers (never saved) */
  addEventListener('pointerdown', e => {
    const d = flags.peel && e.target.closest && e.target.closest('.fx-stk:not(.txt):not(.edit)');
    if (!d) return;
    e.preventDefault();
    const x0 = e.clientX, y0 = e.clientY, l = parseFloat(d.style.left), t = parseFloat(d.style.top), vw = innerWidth / 100;
    d.setPointerCapture(e.pointerId); d.style.transition = 'scale .15s'; d.style.scale = '1.08';
    const mv = ev => { d.style.left = (l + (ev.clientX - x0) / vw) + 'vw'; d.style.top = (t + (ev.clientY - y0) / vw) + 'vw'; };
    const up = () => { d.style.scale = ''; d.removeEventListener('pointermove', mv); d.removeEventListener('pointerup', up); };
    d.addEventListener('pointermove', mv); d.addEventListener('pointerup', up);
  });

  function apply(next) {
    flags = {};
    LIST.forEach(([k]) => { flags[k] = !!next[k]; root.classList.toggle('fx-' + k, flags[k]); });
    if (!flags.magnet) unMagnet();
    setNight();
    setDoodle(flags.doodle);
    applyColours(next);
    if (!flags.tilt) level();
    setBoil(flags.wobble);
    setEyes(flags.eyes);
    setShuffle(flags.shuffle);
    if (!flags.takeover) tint(null);
    applySliders(next);
  }
  apply(window.SITE_FEATURES);

  /* ── stickers ──
     Placed in Studio. Measured in widths of the window (vw), so a sticker
     keeps its place against the work as the window grows or shrinks. */
  const stkCSS = document.createElement('style');
  stkCSS.textContent = `
    .fx-stk { position: absolute; z-index: 40; pointer-events: none; user-select: none; touch-action: none; }
    .fx-stk.back { z-index: -1; }
    .fx-stk.txt { border-radius: var(--r, 6px); white-space: pre-wrap; overflow-wrap: break-word; line-height: 1.3; box-sizing: border-box; }
    .fx-stk.txt:not(.edit) { pointer-events: auto; user-select: text; }
    .fx-tcard { align-self: start; display: block; }
    .fx-tcard .fx-tbox { border-radius: var(--r, 6px); white-space: pre-wrap; overflow-wrap: break-word; line-height: 1.3; }
    @media (max-width: 620px) { .fx-tcard:not(.phones) { display: none; } }
    .fx-tcard.edit { cursor: grab; touch-action: none; user-select: none; }
    .fx-tcard.edit:hover { outline: 1px dashed rgba(255, 74, 29, .6); outline-offset: 4px; }
    .fx-tcard.sel { outline: 2px dashed #ff4a1d; outline-offset: 4px; }
    .fx-tcard.lift { opacity: .35; }
    .fx-stk.txt.fx-rich, .fx-tcard .fx-tbox.fx-rich { white-space: normal; }
    .fx-rich p, .fx-rich div { margin: 0; }
    .fx-rich h2, .fx-rich h3 { font-size: 1.45em; line-height: 1.15; margin: 0 0 .35em; break-after: avoid; }
    .fx-rich ul, .fx-rich ol { margin: .3em 0; padding-left: 1.2em; }
    .fx-rich li { break-inside: avoid; }
    .fx-rich a { color: inherit; text-decoration: underline; text-underline-offset: .15em; }
    .fx-snap { outline: 2px dashed #1a73e8 !important; outline-offset: 4px; }
    .fx-stk img { display: block; width: 100%; height: auto; -webkit-user-drag: none; }
    @media (max-width: 620px) { .fx-stk:not(.phones) { display: none; } }
    .fx-stk.edit { pointer-events: auto; cursor: grab; }
    .fx-stk.edit:active { cursor: grabbing; }
    .fx-stk.edit:hover { outline: 1px dashed rgba(255, 74, 29, .6); outline-offset: 4px; }
    .fx-stk.edit.sel { outline: 2px dashed #ff4a1d; outline-offset: 4px; z-index: 45; }
    .fx-stk-h { position: absolute; right: -11px; bottom: -11px; width: 20px; height: 20px; border-radius: 50%;
      background: #ff4a1d; border: 3px solid #fff; box-shadow: 0 1px 4px rgba(0,0,0,.3); cursor: nwse-resize; }
  `;
  document.head.appendChild(stkCSS);
  const pageKey = () => location.pathname.replace(/^\/+/, '').replace(/\.html$/, '').replace(/\/$/, '') || 'index';
  let stickers = [], stkOpt = {}, dragging = false, pRaf = 0;

  function parallax() {
    if (pRaf) return;
    pRaf = requestAnimationFrame(() => {
      pRaf = 0;
      for (const d of document.querySelectorAll('.fx-stk')) {
        const s = stickers.find(x => x.id === d.dataset.id), p = REDUCED || dragging ? 0 : (s && s.par) || 0;
        d.style.translate = p ? '0 ' + ((scrollY + innerHeight / 2 - s.y * innerWidth / 100) * p * -0.004).toFixed(1) + 'px' : '';
      }
    });
  }
  addEventListener('scroll', parallax, { passive: true });
  addEventListener('resize', parallax);

  function select(d) {
    document.querySelectorAll('.fx-stk.sel, .fx-tcard.sel').forEach(x => { x.classList.remove('sel'); const h = x.querySelector('.fx-stk-h'); if (h) h.remove(); });
    if (!d) return;
    d.classList.add('sel');
    if (!d.classList.contains('fx-tcard')) d.insertAdjacentHTML('beforeend', '<i class="fx-stk-h"></i>');
  }

  /* ── snapping text into the grid ──
     A text block "in the grid" is a tile of its own, placed after a named
     project (or another text block), so the masonry flows around it. */
  /* the text itself: formatted HTML from Studio, cleaned again here so only
     simple formatting tags (and safe links) can ever reach the page */
  const RICH_OK = new Set(['B', 'STRONG', 'I', 'EM', 'U', 'S', 'STRIKE', 'BR', 'P', 'DIV', 'UL', 'OL', 'LI', 'H2', 'H3', 'A', 'BLOCKQUOTE']);
  function richify(el, s) {
    if (s.html) {
      const src = new DOMParser().parseFromString('<body>' + s.html + '</body>', 'text/html').body;
      const walk = (from, to) => {
        for (const n of [...from.childNodes]) {
          if (n.nodeType === 3) { to.appendChild(document.createTextNode(n.nodeValue)); continue; }
          if (n.nodeType !== 1 || /^(SCRIPT|STYLE|IFRAME|OBJECT|TEMPLATE)$/.test(n.tagName)) continue;
          if (!RICH_OK.has(n.tagName)) { walk(n, to); continue; }
          const c = document.createElement(n.tagName);
          const h = n.tagName === 'A' && n.getAttribute('href');
          if (h && /^(https?:|mailto:|\/)/i.test(h.trim())) { c.setAttribute('href', h.trim()); if (/^https?:/i.test(h.trim())) { c.target = '_blank'; c.rel = 'noopener'; } }
          walk(n, c); to.appendChild(c);
        }
      };
      el.textContent = ''; walk(src, el); el.classList.add('fx-rich');
    } else el.textContent = s.text || '';
    const n = Math.round(s.tcols || 1);
    el.style.columnCount = n > 1 ? n : '';
    el.style.columnGap = n > 1 ? (s.tgap ?? 2) + 'vw' : '';
  }
  const theGrid = () => document.getElementById('grid');
  const keyOf = el => el.dataset.id || (el.dataset.tid ? 't:' + el.dataset.tid : null);
  function snapTarget(x, y, self) {
    const g = theGrid(); if (!g) return null;
    const r = g.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    for (const el of document.elementsFromPoint(x, y)) {
      const c = el.closest && el.closest('#grid > .card');
      if (c && c !== self && !c.hidden) return c;
    }
    return { gap: true };   // over the grid, between tiles
  }
  function afterFor(t, x, self) {
    if (t.gap) return null;
    const r = t.getBoundingClientRect();
    let p = x > r.left + r.width / 2 ? t : t.previousElementSibling;
    while (p && (p === self || !p.classList.contains('card') || !keyOf(p))) p = p.previousElementSibling;
    return p ? keyOf(p) : '';
  }
  function markSnap(t) {
    document.querySelectorAll('.fx-snap').forEach(x => x.classList.remove('fx-snap'));
    if (t && !t.gap) t.classList.add('fx-snap');
  }
  function fitSpan(d) {
    const g = theGrid(); if (!g || !d.isConnected) return;
    const p = document.createElement('i'); p.className = 'gap-probe'; g.appendChild(p);
    const gap = p.getBoundingClientRect().height; p.remove();
    d.style.setProperty('--span', '1');
    d.style.setProperty('--span', Math.max(1, Math.ceil((d.getBoundingClientRect().height + gap) / 4)));
  }
  const spanObs = 'ResizeObserver' in window ? new ResizeObserver(es => es.forEach(e => fitSpan(e.target.parentNode))) : null;

  function grabGrid(d, s) {
    d.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); e.stopPropagation();
      if (!d.classList.contains('sel')) { select(d); stkOpt.onSelect && stkOpt.onSelect(s.id); }
      const x0 = e.clientX, y0 = e.clientY; let moved = false, t = null;
      d.setPointerCapture(e.pointerId);
      const move = ev => {
        if (!moved && Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
        moved = true; d.classList.add('lift');
        t = snapTarget(ev.clientX, ev.clientY, d); markSnap(t);
      };
      const up = ev => {
        d.removeEventListener('pointermove', move); d.removeEventListener('pointerup', up); d.removeEventListener('pointercancel', up);
        d.classList.remove('lift'); markSnap(null);
        if (!moved) return;
        if (t) { const a = afterFor(t, ev.clientX, d); if (a !== null && a !== s.after) stkOpt.onChange && stkOpt.onChange(s.id, { after: a }); return; }
        // dropped off the grid: it floats free again, where it was let go
        const vw = innerWidth / 100, r = v => Math.round(v * 10) / 10;
        stkOpt.onChange && stkOpt.onChange(s.id, { mode: 'free', x: r(ev.clientX / vw - 6), y: r((ev.clientY + scrollY) / vw - 2) });
      };
      d.addEventListener('pointermove', move); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
    });
  }

  function gridCard(s) {
    const g = theGrid();
    const d = document.createElement('div');
    d.className = 'card fx-tcard' + (s.cols === 2 ? ' wide' : '') + (s.phones ? ' phones' : '') + (stkOpt.edit ? ' edit' : '');
    d.dataset.tid = s.id; d.dataset.cats = 'advertising editorial personal';
    const b = document.createElement('div'); b.className = 'fx-tbox';
    b.style.cssText = 'padding:' + (s.pad ?? 1.2) + 'vw;background:' + (s.bg || 'transparent') + ';color:' + (s.fg || 'inherit') +
      ';font-size:' + (s.fs ?? 1.4) + 'vw;text-align:' + (s.align || 'left');
    richify(b, s); if (stkOpt.edit) d.addEventListener('click', e => e.preventDefault());
    d.appendChild(b);
    const a = s.after || '';
    const ref = a && g.querySelector(a.startsWith('t:') ? '[data-tid="' + CSS.escape(a.slice(2)) + '"]' : '.card[data-id="' + CSS.escape(a) + '"]');
    if (ref) ref.after(d); else if (!a) g.prepend(d); else g.append(d);
    fitSpan(d); if (spanObs) spanObs.observe(b);
    if (stkOpt.edit) { grabGrid(d, s); if (stkOpt.selected === s.id) select(d); }
  }

  function grab(d, s) {
    d.addEventListener('pointerdown', e => {
      if (e.button) return;
      e.preventDefault(); e.stopPropagation();
      if (!d.classList.contains('sel')) { select(d); stkOpt.onSelect && stkOpt.onSelect(s.id); }
      const sizing = e.target.classList.contains('fx-stk-h'), x0 = e.clientX, y0 = e.clientY, start = { x: s.x, y: s.y, w: s.w }, vw = innerWidth / 100;
      dragging = true; parallax(); d.setPointerCapture(e.pointerId);
      const move = ev => {
        const dx = (ev.clientX - x0) / vw, dy = (ev.clientY - y0) / vw;
        if (sizing) { s.w = Math.max(2, Math.min(100, start.w + Math.max(dx, dy))); d.style.width = s.w + 'vw'; }
        else {
          s.x = start.x + dx; s.y = start.y + dy; d.style.left = s.x + 'vw'; d.style.top = s.y + 'vw';
          if (s.kind === 'text') { d.style.pointerEvents = 'none'; markSnap(snapTarget(ev.clientX, ev.clientY, d)); d.style.pointerEvents = ''; }
        }
      };
      const up = ev => {
        d.removeEventListener('pointermove', move); d.removeEventListener('pointerup', up); d.removeEventListener('pointercancel', up);
        dragging = false; parallax(); markSnap(null);
        const r = v => Math.round(v * 10) / 10;
        if (!sizing && s.kind === 'text' && ev && ev.type === 'pointerup') {
          d.style.pointerEvents = 'none';
          const t = snapTarget(ev.clientX, ev.clientY, d), a = t && afterFor(t, ev.clientX, d);
          d.style.pointerEvents = '';
          if (t && a !== null) { stkOpt.onChange && stkOpt.onChange(s.id, { mode: 'grid', after: a, phones: true }); return; }
        }
        if (s.x !== start.x || s.y !== start.y || s.w !== start.w) stkOpt.onChange && stkOpt.onChange(s.id, { x: r(s.x), y: r(s.y), w: r(s.w) });
      };
      d.addEventListener('pointermove', move); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
    });
  }

  function renderStickers(list, opt) {
    stickers = Array.isArray(list) ? list : []; stkOpt = opt || {};
    document.querySelectorAll('.fx-stk, .fx-tcard').forEach(d => d.remove());
    if (spanObs) spanObs.disconnect();
    const here = pageKey();
    for (const s of stickers) {
      if (s.page !== here) continue;
      if (s.kind === 'text' && s.mode === 'grid' && theGrid()) { gridCard(s); continue; }
      const d = document.createElement('div');
      d.className = 'fx-stk' + (s.z === 'back' ? ' back' : '') + (s.phones ? ' phones' : '') + (stkOpt.edit ? ' edit' : '');
      d.dataset.id = s.id; d.setAttribute('aria-hidden', 'true');
      d.style.cssText = 'left:' + s.x + 'vw;top:' + s.y + 'vw;width:' + s.w + 'vw;rotate:' + (s.rot || 0) + 'deg';
      if (s.kind === 'text') {
        // a text block: real text for visitors and search engines, so not aria-hidden
        d.removeAttribute('aria-hidden'); d.classList.add('txt');
        d.style.padding = (s.pad ?? 1.2) + 'vw';
        d.style.background = s.bg || 'transparent';
        d.style.color = s.fg || 'inherit';
        d.style.fontSize = (s.fs ?? 1.4) + 'vw';
        d.style.textAlign = s.align || 'left';
        richify(d, s); if (stkOpt.edit) d.addEventListener('click', e => e.preventDefault());
      } else {
        const img = document.createElement('img'); img.src = '/' + s.src; img.alt = ''; img.draggable = false;
        d.appendChild(img);
      }
      document.body.appendChild(d);
      if (stkOpt.edit) { grab(d, s); if (stkOpt.selected === s.id) select(d); }
    }
    parallax();
  }
  renderStickers(window.SITE_STICKERS);

  window.siteFeatures = { list: LIST, sliders: SLIDERS, colours: COLOURWAYS, apply, stickers: { render: renderStickers, page: pageKey }, get: () => ({ ...flags }) };
})();
