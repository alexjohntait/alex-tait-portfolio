// Turns Studio's type settings into CSS. Used by the editor for the live
// preview and by the server to write /type.css, so both always agree.

// [key, label, note, [[selector, the size the site sets it at], …]]
export const ROLES = [
  ['heading', 'Headings', 'Project page titles, shop and panel headings', [
    ['.cs-title', 'clamp(38px, 6vw, 76px)'], ['.cs-next-t', 'clamp(32px, 4.6vw, 64px)'],
    ['.shop-head h1', 'clamp(46px, 6.6vw, 88px)'], ['.pop-body h2', 'clamp(38px, 4.4vw, 66px)'],
    ['.cs-heading', 'clamp(24px, 3vw, 38px)'], ['.cs-quote blockquote', 'clamp(22px, 3.2vw, 38px)'],
    ['.wrap h1, html main h1:not([class])', 'clamp(24px, 4vw, 40px)', '404'],
  ]],
  ['title', 'Project names', 'Under each tile, and shop items', [
    ['.card .t', 'clamp(20px, 1.7vw, 27px)'], ['.product-title', '23px'], ['.pv-nav .ti', 'clamp(17px, 2vw, 22px)'],
  ]],
  ['menu', 'Menu', 'Work, Sketchbook and Info', [
    ['.menu-btn', 'var(--info-fs, clamp(26px, 3.2vw, 48px))'],
  ]],
  ['body', 'Paragraphs', 'Info panel and project descriptions', [
    ['#aboutwrap .pop-desc', 'clamp(19px, 2.2vw, 33px)'], ['.about-cols li', 'clamp(19px, 2.2vw, 33px)'],
    ['#aboutwrap .pop-meta', 'clamp(12.7px, 1.47vw, 22px)'], ['.cs-desc', 'clamp(19px, 1.7vw, 26px)'],
    ['.cs-chapter p', '13.5px'], ['.cs-process p', '13px'], ['.shop-head p', '14px'], ['.product-desc', '13px'],
  ]],
  ['small', 'Small print', 'Client and year, facts, footers', [
    ['.card .m', '14px'], ['.cs-facts dt', '13px'], ['.cs-facts dd', '16px'], ['.cs-next-k', '13px'],
    ['.cs-foot', '14px'], ['.cs-meta', '12.5px'], ['.back-link', '13px'], ['.product-price', '13px'], ['footer .note', '12.5px'],
  ]],
].map(([key, label, note, rules]) => [key, label, note, rules.filter(r => r[2] !== '404')]);

const num = (v, lo, hi) => v === '' || v == null || !Number.isFinite(+v) ? null : Math.min(hi, Math.max(lo, +v));

function cleanFont(f) {
  if (!f || !/^[A-Za-z0-9 ]{1,60}$/.test(f.family || '') || !/^\d[\d.;]*$/.test(f.wght || '')) return null;
  return { family: f.family, wght: f.wght, kind: ['serif', 'cursive', 'monospace'].includes(f.kind) ? f.kind : 'sans-serif' };
}

// only known settings, in range: this is what gets saved
export function clean(s) {
  s = s || {};
  const out = { font: cleanFont(s.font), roles: {} };
  for (const [key] of ROLES) {
    const r = (s.roles || {})[key] || {}, o = {};
    const font = cleanFont(r.font); if (font) o.font = font;
    const size = num(r.size, 50, 250); if (size != null && size !== 100) o.size = size;
    const weight = num(r.weight, 100, 900); if (weight != null) o.weight = weight;
    const track = num(r.track, -0.1, 0.3); if (track != null) o.track = track;
    const lead = num(r.lead, 0.7, 2.4); if (lead != null) o.lead = lead;
    if (['uppercase', 'lowercase', 'none'].includes(r.case)) o.case = r.case;
    if (Object.keys(o).length) out.roles[key] = o;
  }
  return out;
}

export function fontURL(s) {
  const fams = new Map();
  for (const f of [s.font, ...Object.values(s.roles).map(r => r.font)]) if (f) fams.set(f.family, f.wght);
  if (!fams.size) return '';
  return 'https://fonts.googleapis.com/css2?' + [...fams].map(([n, w]) => `family=${n.replace(/ /g, '+')}:wght@${w}`).join('&') + '&display=swap';
}

const stack = f => `'${f.family}', ${f.kind}`;

export function rules(s) {
  const css = [];
  if (s.font) {
    css.push(`html:root { ${['--sans', '--mono', '--body', '--display'].map(v => `${v}: ${stack(s.font)};`).join(' ')} }`);
    css.push('html body { font-family: var(--sans); }');
  }
  for (const [key, , , sels] of ROLES) {
    const r = s.roles[key];
    if (!r) continue;
    const d = [];
    if (r.font) d.push(`font-family: ${stack(r.font)}`);
    if (r.weight != null) d.push(`font-weight: ${r.weight}`);
    if (r.track != null) d.push(`letter-spacing: ${r.track}em`);
    if (r.lead != null) d.push(`line-height: ${r.lead}`);
    if (r.case) d.push(`text-transform: ${r.case}`);
    if (d.length) css.push(`${sels.map(([q]) => 'html ' + q).join(', ')} { ${d.join('; ')}; }`);
    if (r.size) for (const [q, base] of sels) css.push(`html ${q} { font-size: calc(${base} * ${r.size / 100}); }`);
  }
  return css.join('\n');
}

export function sheet(settings) {
  const s = clean(settings), url = fontURL(s);
  return `${url ? `@import url("${url}");\n` : ''}/* Written by Studio's Type tab: change it there. */\n/* STUDIO_TYPE ${JSON.stringify(s)} */\n${rules(s)}\n`;
}
