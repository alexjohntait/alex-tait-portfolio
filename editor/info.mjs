// The Info panel: its words live in info.json, edited in Studio's Info tab,
// and are written into index.html (and from there every page) on Save.
// Shared by the server and the Studio preview, so both draw it identically.

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const safeUrl = u => {
  u = String(u || '').trim();
  return /^(https?:\/\/|mailto:|\/|#showreel$)/i.test(u) ? u : '';
};
const ext = u => /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '';

export const DEFAULT = {
  available: '',
  bio: "Illustration and motion designer based between Bath and London. Bringing playful simplicity to briefs, using characters, colour, and exciting compositions — I've worked with the likes of Netflix, Apple, Google and Adidas to bring campaigns a human touch.",
  cta: 'Want to work together? Get in touch directly, or through my agency, and let’s make something fun.',
  email: 'alexjohntait@gmail.com',
  agentName: 'Jelly',
  agentUrl: 'https://www.thisisjelly.com/uk/talent/alex-tait?splash=true',
  portrait: '',
  disciplines: ['Illustration', 'Motion Design', 'Art Direction', 'Editorial'],
  clients: [
    { name: 'Spotify', link: 'hiit-workout' }, { name: 'Apple', link: 'app-store' }, { name: 'Google', link: '' },
    { name: 'Adidas', link: 'yoga-x-oceans' }, { name: "Levi's", link: 'special-edition-royal-wedding' },
  ],
  selected: ['humantold-nyc', 'hiit-workout', 'kueski-pay'],
  links: [
    { label: 'Instagram', text: '@alextaitillustration', url: 'https://instagram.com/alextaitillustration' },
    { label: 'Showreel', text: 'Watch the reel →', url: '#showreel' },
    { label: 'Press', text: 'It’s Nice That', url: 'https://www.itsnicethat.com/articles/alex-tait' },
    { label: 'Press', text: 'LBB', url: 'https://lbbonline.com/news/style-guide-alex-tait' },
    { label: 'Press', text: 'Out of Commission', url: 'https://www.outofcommission.news/alex-tait-for-feldwick-co-ooc55/' },
    { label: 'Shop', text: 'Digital downloads →', url: '/shop.html' },
    { label: 'Location', text: 'Bath / London', url: '' },
  ],
};

export function clean(v) {
  const o = v && typeof v === 'object' ? v : {};
  const s = (x, n) => String(x ?? '').replace(/[<>]/g, '').slice(0, n).trim();
  const id = x => /^[a-z0-9-]{1,80}$/.test(x || '') ? x : '';
  return {
    available: s(o.available, 120), bio: s(o.bio, 1200), cta: s(o.cta, 400),
    email: /^[^\s@<>"]+@[^\s@<>"]+$/.test(o.email || '') ? o.email.trim() : DEFAULT.email,
    agentName: s(o.agentName, 60), agentUrl: safeUrl(o.agentUrl),
    portrait: /^[A-Za-z0-9._-]+$/.test(o.portrait || '') ? o.portrait : '',
    disciplines: (Array.isArray(o.disciplines) ? o.disciplines : []).map(x => s(x, 60)).filter(Boolean).slice(0, 12),
    clients: (Array.isArray(o.clients) ? o.clients : []).map(c => ({ name: s(c && c.name, 60), link: id(c && c.link) })).filter(c => c.name).slice(0, 30),
    selected: (Array.isArray(o.selected) ? o.selected : []).map(id).filter(Boolean).slice(0, 4),
    links: (Array.isArray(o.links) ? o.links : []).map(l => ({ label: s(l && l.label, 40), text: s(l && l.text, 120), url: safeUrl(l && l.url) })).filter(l => l.text).slice(0, 20),
  };
}

// projects: [{ id, title, hero }] so Selected work can show pictures
export function body(info, projects = []) {
  const I = clean(info), P = Object.fromEntries(projects.map(p => [p.id, p]));
  const a = (href, text, cls = '') => href ? `<a href="${esc(href)}"${href === '#showreel' ? ' id="reel-link"' : ''}${ext(href)}${cls ? ` class="${cls}"` : ''}>${text}</a>` : text;
  const sel = I.selected.filter(id => P[id]).map(id => `<a class="if-pick" href="/work/${id}.html">` +
    (P[id].hero ? `<span class="if-pick-img"><img src="/${esc(P[id].hero)}" alt="" loading="lazy" /></span>` : '') +
    `<span>${esc(P[id].title)}</span></a>`).join('');
  // rows with the same label run together: Press: A, B, C
  const rows = [];
  for (const l of I.links) {
    const last = rows[rows.length - 1], link = a(l.url, esc(l.text));
    if (last && last.label === l.label) last.parts.push(link); else rows.push({ label: l.label, parts: [link] });
  }
  return `
      ${I.available ? `<p class="if-avail"><i></i>${esc(I.available)}</p>` : ''}
      <div class="if-top">
        <div>
          <p class="if-bio">${esc(I.bio)}</p>
          ${I.cta ? `<p class="if-cta">${esc(I.cta)}</p>` : ''}
          <p class="if-big">${a('mailto:' + I.email, 'Email me ↗')}${I.agentName && I.agentUrl ? ` ${a(I.agentUrl, esc(I.agentName) + ' ↗')}` : ''}</p>
          <p class="if-mail">${esc(I.email)}</p>
        </div>
        ${I.portrait ? `<figure class="if-portrait"><img src="/images/${esc(I.portrait)}" alt="Alex Tait" loading="lazy" /></figure>` : ''}
      </div>
      <div class="if-cols">
        ${I.disciplines.length ? `<div><h3>What I do</h3><ul>${I.disciplines.map(d => `<li>${esc(d)}</li>`).join('')}</ul></div>` : ''}
        ${I.clients.length ? `<div><h3>Clients</h3><ul>${I.clients.map(c => `<li>${c.link && P[c.link] ? a('/work/' + c.link + '.html', esc(c.name)) : esc(c.name)}</li>`).join('')}</ul></div>` : ''}
        ${rows.length ? `<div><h3>Elsewhere</h3><dl>${rows.map(r => `<div><dt>${esc(r.label)}</dt><dd>${r.parts.join(', ')}</dd></div>`).join('')}</dl></div>` : ''}
      </div>
      ${sel ? `<div class="if-sel"><h3>Selected work</h3><div class="if-picks">${sel}</div></div>` : ''}`;
}

// the whole panel, as it sits in index.html (ids kept: the page's script opens and closes it)
export function panel(info, projects) {
  const html = body(info, projects);
  return `<div class="popwrap" id="aboutwrap" role="dialog" aria-modal="true" aria-label="About Alex Tait">
  <div class="pop if-pop" id="about-pop">
    <button class="pop-x" id="about-x" aria-label="Close"><svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8.6 8.6l6.8 6.8M15.4 8.6l-6.8 6.8" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>
    <div class="pop-body if-body">${html}${html.includes('id="reel-link"') ? '' : '<a href="#showreel" id="reel-link" hidden>Showreel</a>'}
    </div>
  </div>
</div>`;
}

export const CSS = `
  /* ─── Info: a full sheet in the accent, set large ─── */
  #aboutwrap { padding: 0; background: color-mix(in srgb, var(--ink) 30%, transparent); }
  #aboutwrap .if-pop { width: 100%; min-height: 100%; border: 0; background: var(--accent); color: #fff; }
  #aboutwrap .if-body { padding: clamp(28px, 5vw, 96px) var(--gx) clamp(40px, 6vw, 100px); max-width: calc(1240px + 2 * var(--gx)); margin: 0 auto; }
  /* the close mark is the Info "i" turned to an x: same size, line and place (features.js puts it there) */
  #aboutwrap .pop-x { position: fixed; background: none; color: #fff; border-radius: 50%; padding: 0; top: clamp(16px, 2vw, 32px); right: clamp(16px, 2vw, 32px); width: 35px; height: 35px; transition: opacity .2s; }
  #aboutwrap .pop-x:hover { background: none; opacity: .7; }
  #aboutwrap .pop-x svg { display: block; }
  #aboutwrap a { color: inherit; text-underline-offset: .18em; }
  #aboutwrap ::selection { background: #fff; color: var(--accent); }
  #aboutwrap :focus-visible { outline: 2px solid #fff; outline-offset: 3px; }
  .if-avail { display: inline-flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 500; padding: 8px 14px; border-radius: 99px;
    background: rgba(255,255,255,.16); margin-bottom: clamp(24px, 3vw, 44px); }
  .if-avail i { width: 9px; height: 9px; border-radius: 50%; background: #9dff8a; box-shadow: 0 0 0 4px rgba(157,255,138,.25); }
  .if-top { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: clamp(24px, 5vw, 90px); align-items: start; }
  .if-bio { font-family: var(--sans); font-size: clamp(26px, 3.3vw, 52px); line-height: 1.08; letter-spacing: -0.035em; max-width: 22ch; text-wrap: pretty; }
  .if-cta { font-size: clamp(16px, 1.3vw, 20px); line-height: 1.45; max-width: 44ch; margin-top: clamp(18px, 2vw, 30px); opacity: .9; }
  .if-big { display: flex; flex-wrap: wrap; gap: 10px 36px; margin-top: clamp(22px, 3vw, 44px);
    font-family: var(--sans); font-weight: 700; font-size: clamp(30px, 4.6vw, 76px); line-height: 1; letter-spacing: -0.04em; }
  .if-big a { text-decoration: none; background: linear-gradient(currentColor, currentColor) 0 100% / 0 3px no-repeat; transition: background-size .35s var(--out); }
  .if-big a:hover { background-size: 100% 3px; }
  .if-mail { margin-top: 12px; font-size: 14px; opacity: .75; }
  .if-portrait { width: clamp(140px, 20vw, 300px); aspect-ratio: 4 / 5; border-radius: var(--r); overflow: hidden; rotate: 3deg; box-shadow: 0 18px 40px rgba(0,0,0,.18); }
  .if-portrait img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .if-cols { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px clamp(20px, 4vw, 64px);
    margin-top: clamp(48px, 7vw, 110px); padding-top: clamp(24px, 3vw, 40px); border-top: 1px solid rgba(255,255,255,.35); }
  #aboutwrap h3 { font-size: 13px; font-weight: 500; opacity: .7; margin-bottom: 14px; letter-spacing: 0; }
  .if-cols ul { list-style: none; }
  .if-cols li { font-family: var(--sans); font-weight: 700; font-size: clamp(19px, 1.9vw, 30px); line-height: 1.22; letter-spacing: -0.035em; }
  .if-cols li a { text-decoration: none; } .if-cols li a::after { content: ' ↗'; font-weight: 400; font-size: .6em; vertical-align: .35em; opacity: .7; }
  .if-cols li a:hover { text-decoration: underline; }
  .if-cols dl > div { display: grid; grid-template-columns: 7em 1fr; gap: 10px; font-size: 15px; line-height: 1.5; padding: 4px 0; }
  .if-cols dt { opacity: .7; }
  .if-sel { margin-top: clamp(48px, 7vw, 110px); }
  .if-picks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(12px, 1.6vw, 28px); }
  .if-pick { text-decoration: none; font-weight: 500; font-size: 15px; display: grid; gap: 10px; }
  .if-pick-img { display: block; aspect-ratio: 4 / 3; border-radius: var(--r); overflow: hidden; background: rgba(255,255,255,.15); }
  .if-pick-img img { width: 100%; height: 100%; object-fit: cover; display: block; transition: scale .5s var(--out); }
  .if-pick:hover img { scale: 1.04; }
  @media (max-width: 820px) {
    .if-top { grid-template-columns: 1fr; } .if-portrait { order: -1; width: 140px; }
    .if-cols { grid-template-columns: 1fr 1fr; } .if-cols > div:last-child { grid-column: 1 / -1; }
    .if-picks { grid-template-columns: 1fr 1fr; }
  }
  @media (max-width: 520px) { .if-cols, .if-picks { grid-template-columns: 1fr; } }
`;

// write the panel and its styles into index.html's source
export function applyToIndex(html, info, PROJECTS, ASSETS) {
  const projects = PROJECTS.filter(p => !p.hidden).map(p => {
    const a = ASSETS[p.id] || {};
    return { id: p.id, title: p.title, hero: a.kind === 'video' ? 'images/posters/' + p.id + '.jpg' : a.file ? 'images/' + a.file : '' };
  });
  const re = /<div class="popwrap" id="aboutwrap"[\s\S]*?\r?\n<\/div>(?=\s*<canvas id="ink")/;
  if (!re.test(html)) throw new Error('Could not find the Info panel in index.html');
  html = html.replace(re, () => panel(info, projects));
  const block = '/* INFO_CSS_START */' + CSS + '/* INFO_CSS_END */';
  html = /\/\* INFO_CSS_START \*\/[\s\S]*?\/\* INFO_CSS_END \*\//.test(html)
    ? html.replace(/\/\* INFO_CSS_START \*\/[\s\S]*?\/\* INFO_CSS_END \*\//, () => block)
    : html.replace('</style>', () => block + '\n</style>');
  return html;
}