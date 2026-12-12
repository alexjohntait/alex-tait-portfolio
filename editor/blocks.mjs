// Project-page blocks: shared by the site build (Node) and Studio (browser),
// so what you arrange in Studio is exactly what the build writes out.
//
// A project page is its title, main image and details, then a stack of blocks:
//   { t:'text',   eyebrow, html, cols }      words, with formatting
//   { t:'quote',  text }                     a pull quote
//   { t:'images', items:[{ file, kind, w, h, span, cap, alt }] }   a 3-column grid
//   { t:'space',  size }                     breathing room
// Blocks live in blocks.json, keyed by project id. A project with none just
// shows its gallery as one grid.

export const TYPES = {
  text:   { label: 'Text',    make: () => ({ t: 'text', eyebrow: '', html: '<h3>A heading</h3><div>Write something here.</div>', cols: 1 }) },
  quote:  { label: 'Quote',   make: () => ({ t: 'quote', text: 'A line worth repeating.' }) },
  images: { label: 'Images',  make: () => ({ t: 'images', cols: 3, items: [] }) },
  space:  { label: 'Spacer',  make: () => ({ t: 'space', size: 2 }) },
};

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// formatted text keeps simple formatting tags only; every attribute goes
// except a safe href on links
const RICH_TAGS = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'br', 'p', 'div', 'ul', 'ol', 'li', 'h2', 'h3', 'a', 'blockquote']);
export function richClean(html) {
  if (typeof html !== 'string' || !html) return '';
  return html.slice(0, 20000)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|style|iframe|object|template)\b[\s\S]*?<\/\1\s*>/gi, '')
    .replace(/<(\/?)([a-z0-9]+)\b([^>]*)>/gi, (m, close, tag, attrs) => {
      tag = tag.toLowerCase();
      if (!RICH_TAGS.has(tag)) return '';
      if (close) return '</' + tag + '>';
      if (tag === 'a') {
        const h = (attrs.match(/href\s*=\s*"([^"]*)"/i) || attrs.match(/href\s*=\s*'([^']*)'/i) || [])[1];
        return h && /^(https?:|mailto:|\/)/i.test(h.trim()) ? '<a href="' + h.trim().replace(/[<>"]/g, '') + '">' : '<a>';
      }
      return '<' + tag + '>';
    })
    .replace(/<(?![a-z\/])/gi, '&lt;');
}

const autoSpan = m => { const ar = m.w && m.h ? m.w / m.h : 0; return ar >= 1.6 ? 3 : ar >= 1.2 ? 2 : 1; };
const isFile = f => typeof f === 'string' && /^[A-Za-z0-9._-]+$/.test(f);

export function defaultBlocks(gallery) {
  const items = (gallery || []).filter(m => m && isFile(m.file)).map(m => ({ ...m }));
  return items.length ? [{ t: 'images', items }] : [];
}

// anything in the gallery that no block shows yet joins the last image grid,
// so a picture added in the panel always turns up on the page
export function merge(blocks, gallery) {
  const out = Array.isArray(blocks) ? JSON.parse(JSON.stringify(blocks)) : defaultBlocks(gallery);
  const used = new Set(out.flatMap(b => b.t === 'images' ? b.items.map(m => m.file) : []));
  const extra = (gallery || []).filter(m => m && isFile(m.file) && !used.has(m.file)).map(m => ({ ...m }));
  if (!extra.length) return out;
  let last = [...out].reverse().find(b => b.t === 'images');
  if (!last) { last = { t: 'images', items: [] }; out.push(last); }
  last.items.push(...extra);
  return out;
}

// what the server accepts: known block types, sane values, clean text
// where a text or quote block sits on the page's 3-column grid: start column and width
const place = b => { const w = Math.min(3, Math.max(1, Math.round(+b.w) || 3)); const at = Math.min(4 - w, Math.max(1, Math.round(+b.at) || 1)); return w === 3 ? {} : { at, w }; };
const placeAttr = b => b.w && b.w < 3 ? ` style="--at:${b.at || 1};--w:${b.w}"` : '';
export function cleanBlocks(all) {
  const out = {};
  if (!all || typeof all !== 'object') return out;
  const n = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d;
  const str = (v, max) => String(v ?? '').replace(/[<>]/g, '').slice(0, max);
  for (const [id, list] of Object.entries(all)) {
    if (!/^[a-z0-9-]{1,80}$/.test(id) || !Array.isArray(list)) continue;
    out[id] = list.slice(0, 200).map(b => {
      if (!b || !TYPES[b.t]) return null;
      if (b.t === 'text') return { t: 'text', eyebrow: str(b.eyebrow, 120), html: richClean(b.html), cols: n(b.cols, 1, 3, 1), ...place(b) };
      if (b.t === 'quote') return { t: 'quote', text: str(b.text, 600), ...place(b) };
      if (b.t === 'space') return { t: 'space', size: n(b.size, 1, 4, 2) };
      return { t: 'images', cols: n(b.cols, 1, 3, 3), items: (Array.isArray(b.items) ? b.items : []).filter(m => m && isFile(m.file)).slice(0, 100).map(m => {
        const o = { file: m.file, kind: m.kind === 'video' ? 'video' : 'image', span: n(m.span, 1, 3, 1) };
        if (Number.isFinite(+m.w) && Number.isFinite(+m.h)) { o.w = Math.round(+m.w); o.h = Math.round(+m.h); }
        if (m.cap) o.cap = str(m.cap, 300);
        if (m.alt) o.alt = str(m.alt, 300);
        return o;
      }) };
    }).filter(Boolean);
  }
  return out;
}

// ctx: { title, src(file) → url, srcset(m, span) → ' srcset=.. sizes=..' or '', edit }
export function render(blocks, ctx) {
  let n = 2;
  return (blocks || []).map((b, i) => {
    const open = `<section class="cb cb-${b.t}" data-bi="${i}"${placeAttr(b)}>`;
    if (b.t === 'text') {
      return open + (b.eyebrow || ctx.edit ? `<p class="cb-eye" data-k="eyebrow">${esc(b.eyebrow)}</p>` : '') +
        `<div class="cb-body fx-rich c${b.cols || 1}" data-k="html">${b.html || ''}</div></section>`;
    }
    if (b.t === 'quote') return open + `<blockquote data-k="text">${esc(b.text)}</blockquote></section>`;
    if (b.t === 'space') return open.replace('class="cb', `style="--sz:${b.size || 2}" class="cb`) + `</section>`;
    const figs = (b.items || []).map((m, k) => {
      const span = [1, 2, 3].includes(m.span) ? m.span : autoSpan(m);
      const ar = m.w && m.h ? m.w / m.h : null;
      const style = ar ? ` style="--ar:${m.w} / ${m.h}; --f:${ar.toFixed(4)}"` : '';
      const alt = m.alt || `${ctx.title}, image ${n++}`;
      const size = m.w && m.h ? ` width="${m.w}" height="${m.h}"` : '';
      const media = m.kind === 'video'
        ? `<video src="${ctx.src(m.file)}#t=0.1" muted loop playsinline autoplay preload="metadata" data-auto aria-label="${esc(alt)}"${size}></video>`
        : `<img src="${ctx.src(m.file)}"${ctx.srcset ? ctx.srcset(m, span) : ''} alt="${esc(alt)}"${size} loading="lazy" decoding="async" />`;
      const cap = m.cap || ctx.edit ? `<figcaption data-k="cap">${esc(m.cap)}</figcaption>` : '';
      return `<figure class="cs-fig s${span}" data-file="${esc(m.file)}" data-k="${k}"${style}><div class="cs-m">${media}</div>${cap}</figure>`;
    }).join('');
    return open + `<div class="cs-gal g${b.cols || 3}">${figs}</div></section>`;
  }).join('\n    ');
}

// the look of the blocks, written into every project page
export const CSS = `
  .cs-blocks { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(40px, 6vw, 100px) clamp(16px, 2vw, 32px); }
  .cs-blocks > .cb { grid-column: var(--at, 1) / span var(--w, 3); min-width: 0; }
  @media (max-width: 760px) { .cs-blocks > .cb { grid-column: 1 / -1; } }
  .cb-eye { font-size: 13px; line-height: 1.4; color: var(--accent); margin: 0 0 14px; }
  .cb-body { font-size: clamp(17px, 1.3vw, 21px); line-height: 1.55; max-width: 62ch; }
  .cb-body.c2, .cb-body.c3 { max-width: none; column-gap: clamp(24px, 4vw, 72px); }
  .cb-body.c2 { columns: 2; } .cb-body.c3 { columns: 3; }
  .cb-body h2, .cb-body h3 { font-weight: 400; font-size: clamp(26px, 2.6vw, 40px); line-height: 1.1; letter-spacing: -0.015em;
    margin: 0 0 .55em; max-width: 24ch; break-after: avoid; column-span: all; }
  .cb-body p, .cb-body div { margin: 0 0 .8em; } .cb-body > :last-child { margin-bottom: 0; }
  .cb-body ul, .cb-body ol { margin: 0 0 .8em; padding-left: 1.2em; }
  .cb-body a { color: inherit; text-decoration: underline; text-underline-offset: .15em; }
  .cb-quote blockquote { margin: 0; font-size: clamp(28px, 3.4vw, 54px); line-height: 1.08; letter-spacing: -0.02em;
    color: var(--accent); max-width: 22ch; text-wrap: balance; }
  .cb-space { height: calc(var(--sz, 2) * clamp(12px, 2vw, 32px)); margin: calc(-1 * clamp(40px, 6vw, 100px)) 0 0; }
  .cs-gal.g2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .cs-gal.g1 { grid-template-columns: minmax(0, 1fr); }
  @media (max-width: 560px) { .cs-gal.g2 { grid-template-columns: 1fr; } }
  .cs-gal .cs-fig { background: none; overflow: visible; border-radius: 0; aspect-ratio: auto; }
  .cs-m { aspect-ratio: var(--ar, auto); border-radius: var(--r); overflow: hidden; background: var(--pb); }
  .cs-m img, .cs-m video { display: block; width: 100%; height: 100%; object-fit: cover; }
  .cs-fig figcaption { font-size: 13px; line-height: 1.45; margin-top: 10px; max-width: 60ch;
    color: color-mix(in srgb, var(--ink) 60%, transparent); }
  @media (max-width: 760px) { .cb-body.c2, .cb-body.c3 { columns: 1; } }
`;
