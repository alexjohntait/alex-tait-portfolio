// Studio's on-page editor for project pages. Loaded into the preview frame
// only (never on the live site). Every block can be moved, duplicated or
// removed; words are typed straight onto the page; pictures are dragged
// between grids. Studio holds the data; this draws it and reports changes.
import { render, TYPES } from '/editor/blocks.mjs';

const root = document.querySelector('.cs-blocks');
const id = root && root.dataset.id;
let B = null;
const post = o => parent.postMessage({ studio: true, id, ...o }, '*');
const changed = () => post({ type: 'blocks', blocks: B });
const title = () => (document.querySelector('.cs-title') || {}).textContent || '';

const css = document.createElement('style');
css.textContent = `
  .cs-blocks { gap: clamp(28px, 4vw, 64px); }
  .cb { position: relative; outline: 1px dashed transparent; outline-offset: 10px; border-radius: 4px; transition: outline-color .12s; }
  .cb:hover, .cb.pe-on { outline-color: rgba(255, 74, 29, .45); }
  .cb-space { margin: 0; background: repeating-linear-gradient(45deg, transparent 0 8px, rgba(255,74,29,.06) 8px 16px); min-height: 16px; }
  .pe-bar { position: absolute; top: -18px; right: 0; z-index: 20; display: flex; gap: 2px; align-items: center; padding: 3px;
    border-radius: 9px; background: #17161b; color: #fff; font: 600 11px/1 system-ui, sans-serif; opacity: 0; transition: opacity .12s;
    box-shadow: 0 4px 14px rgba(0,0,0,.25); }
  .cb:hover > .pe-bar, .cb.pe-on > .pe-bar { opacity: 1; }
  .pe-bar b { font-weight: 600; color: #ff7a55; padding: 0 8px 0 6px; letter-spacing: .02em; }
  .pe-bar i { width: 1px; height: 16px; background: #3a3940; margin: 0 3px; }
  .pe-bar button, .pe-fmt button, .pe-fig button { min-width: 26px; height: 24px; padding: 0 6px; border: 0; border-radius: 6px; background: none;
    color: #fff; font: 600 12px/1 system-ui, sans-serif; cursor: pointer; }
  .pe-bar button:hover, .pe-fmt button:hover, .pe-fig button:hover { background: #33323a; }
  .pe-bar button.on, .pe-fig button.on { background: #ff4a1d; }
  .pe-bar button.del:hover, .pe-fig button.del:hover { background: #c3361a; }
  .pe-add { display: flex; justify-content: center; position: relative; height: 0; z-index: 15; }
  .pe-add > button { position: absolute; top: -14px; width: 28px; height: 28px; border-radius: 50%; border: 0; cursor: pointer;
    background: #ff4a1d; color: #fff; font: 600 18px/28px system-ui; opacity: 0; transform: scale(.8); transition: opacity .12s, transform .12s;
    box-shadow: 0 3px 10px rgba(255,74,29,.4); }
  .cs-blocks:hover .pe-add > button { opacity: .35; } .pe-add > button:hover, .pe-add.open > button { opacity: 1 !important; transform: scale(1); }
  .pe-add.solo > button { position: static; opacity: 1; width: auto; padding: 0 16px; border-radius: 99px; font-size: 13px; }
  .pe-add.solo { height: auto; padding: 24px 0; }
  .pe-menu { position: absolute; top: 20px; display: none; gap: 4px; padding: 5px; border-radius: 12px; background: #17161b; box-shadow: 0 8px 24px rgba(0,0,0,.3); }
  .pe-add.solo .pe-menu { top: 64px; }
  .pe-add.open .pe-menu { display: flex; }
  .pe-menu button { border: 0; border-radius: 8px; background: none; color: #fff; padding: 9px 12px; font: 600 12px system-ui; cursor: pointer; }
  .pe-menu button:hover { background: #ff4a1d; }
  [contenteditable] { outline: none; cursor: text; }
  [contenteditable]:focus { box-shadow: 0 0 0 2px rgba(255,74,29,.35); border-radius: 3px; }
  [contenteditable]:empty::before { content: attr(data-ph); color: color-mix(in srgb, currentColor 35%, transparent); }
  .pe-fmt { position: absolute; z-index: 30; display: none; gap: 2px; padding: 3px; border-radius: 9px; background: #17161b; box-shadow: 0 4px 14px rgba(0,0,0,.25); }
  .pe-fmt.show { display: flex; }
  .pe-fig { position: absolute; top: 8px; right: 8px; z-index: 5; display: flex; gap: 2px; padding: 3px; border-radius: 9px; background: rgba(23,22,27,.9);
    opacity: 0; transition: opacity .12s; }
  .cs-fig { position: relative; cursor: grab; }
  .cs-fig:hover .pe-fig { opacity: 1; }
  .cs-fig.pe-drag { opacity: .35; }
  .cs-fig.pe-over .cs-m { outline: 3px solid #1a73e8; outline-offset: 3px; }
  .cs-gal.pe-over { outline: 2px dashed #1a73e8; outline-offset: 6px; }
  .cs-gal:empty { min-height: 140px; border: 2px dashed rgba(255,74,29,.35); border-radius: var(--r); display: grid; place-items: center; }
  .cs-gal:empty::before { content: 'Drag pictures here, or press + Image'; grid-column: 1 / -1; font: 13px system-ui; color: #999; }
  .cs-fig figcaption:empty { min-height: 1.4em; }
  .cs-fig img { cursor: grab !important; }
`;
document.head.appendChild(css);

const btn = (label, title, fn, cls = '') => {
  const b = document.createElement('button'); b.type = 'button'; b.innerHTML = label; b.title = title; if (cls) b.className = cls;
  b.addEventListener('mousedown', e => e.preventDefault());
  b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); fn(b); });
  return b;
};
const sep = () => document.createElement('i');
const plainPaste = el => el.addEventListener('paste', e => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain')); });

// one floating bar for formatting whichever text block has the caret
const fmt = document.createElement('div'); fmt.className = 'pe-fmt';
[['<b>B</b>', 'Bold', () => document.execCommand('bold')],
 ['<i>I</i>', 'Italic', () => document.execCommand('italic')],
 ['<u>U</u>', 'Underline', () => document.execCommand('underline')],
 ['H', 'Heading (click again for larger, then back to text)', () => { const v = String(document.queryCommandValue('formatBlock')).toLowerCase(); document.execCommand('formatBlock', false, v === 'h3' ? 'h2' : v === 'h2' ? 'p' : 'h3'); }],
 ['<s>S</s>', 'Strikethrough', () => document.execCommand('strikeThrough')],
 ['•', 'Bulleted list', () => document.execCommand('insertUnorderedList')],
 ['1.', 'Numbered list', () => document.execCommand('insertOrderedList')],
 ['🔗', 'Link', () => { const u = prompt('Link to (https://… or mailto:…)'); if (u && /^(https?:|mailto:|\/)/i.test(u.trim())) document.execCommand('createLink', false, u.trim()); }],
 ['⌫', 'Clear formatting', () => { document.execCommand('removeFormat'); document.execCommand('unlink'); }],
].forEach(([l, t, f]) => fmt.appendChild(btn(l, t, () => { f(); const el = document.activeElement; if (el && el.oninput) el.oninput(); })));
document.body.appendChild(fmt);
document.addEventListener('focusin', e => {
  const body = e.target.closest && e.target.closest('.cb-body[contenteditable]');
  if (!body) { fmt.classList.remove('show'); return; }
  const r = body.getBoundingClientRect();
  fmt.style.left = (r.left + scrollX) + 'px'; fmt.style.top = (r.top + scrollY - 40) + 'px'; fmt.classList.add('show');
});
document.addEventListener('focusout', () => setTimeout(() => { if (!(document.activeElement && document.activeElement.closest('.cb-body'))) fmt.classList.remove('show'); }, 0));

function adder(at, solo) {
  const a = document.createElement('div'); a.className = 'pe-add' + (solo ? ' solo' : '');
  const menu = document.createElement('div'); menu.className = 'pe-menu';
  for (const [k, T] of Object.entries(TYPES)) menu.appendChild(btn(T.label, 'Add ' + T.label.toLowerCase(), () => { B.splice(at, 0, T.make()); changed(); draw(); }));
  a.appendChild(btn(solo ? '+ Add a block' : '+', 'Add a block here', () => {
    const was = a.classList.contains('open'); document.querySelectorAll('.pe-add.open').forEach(x => x.classList.remove('open')); if (!was) a.classList.add('open');
  }));
  a.appendChild(menu);
  return a;
}

function draw() {
  if (!B) return;
  const y = scrollY;
  root.innerHTML = render(B, { title: title(), src: f => '/images/' + f, edit: true });
  const secs = [...root.querySelectorAll(':scope > .cb')];
  if (!secs.length) root.appendChild(adder(0, true));
  else root.insertBefore(adder(0), secs[0]);
  secs.forEach((sec, i) => {
    const b = B[i];
    sec.after(adder(i + 1));
    const bar = document.createElement('div'); bar.className = 'pe-bar';
    bar.innerHTML = `<b>${TYPES[b.t].label}</b>`;
    if (b.t === 'text' || b.t === 'images') {
      for (const n of [1, 2, 3]) bar.appendChild(btn(n, n + ' column' + (n > 1 ? 's' : ''), () => { b.cols = n; changed(); draw(); }, (b.cols || (b.t === 'text' ? 1 : 3)) === n ? 'on' : ''));
      bar.appendChild(sep());
    }
    if (b.t === 'text' || b.t === 'quote') {
      const w = b.w || 3, at = b.at || 1;
      const set = (nw, nat) => { if (nw === 3) { delete b.w; delete b.at; } else { b.w = nw; b.at = Math.min(4 - nw, Math.max(1, nat)); } changed(); draw(); };
      bar.appendChild(btn('⅓', 'One third wide', () => set(1, at), w === 1 ? 'on' : ''));
      bar.appendChild(btn('⅔', 'Two thirds wide', () => set(2, at), w === 2 ? 'on' : ''));
      bar.appendChild(btn('Full', 'Full width', () => set(3, 1), w === 3 ? 'on' : ''));
      if (w < 3) { bar.appendChild(btn('◀', 'Move left a column', () => set(w, at - 1))); bar.appendChild(btn('▶', 'Move right a column', () => set(w, at + 1))); }
      bar.appendChild(sep());
    }
    if (b.t === 'images') { bar.appendChild(btn('+ Image', 'Upload pictures or videos into this grid', () => post({ type: 'blocks-upload', bi: i }))); bar.appendChild(sep()); }
    if (b.t === 'space') { for (const n of [1, 2, 3, 4]) bar.appendChild(btn(['S', 'M', 'L', 'XL'][n - 1], 'Size', () => { b.size = n; changed(); draw(); }, (b.size || 2) === n ? 'on' : '')); bar.appendChild(sep()); }
    bar.appendChild(btn('↑', 'Move up', () => { if (i) { [B[i - 1], B[i]] = [B[i], B[i - 1]]; changed(); draw(); } }));
    bar.appendChild(btn('↓', 'Move down', () => { if (i < B.length - 1) { [B[i + 1], B[i]] = [B[i], B[i + 1]]; changed(); draw(); } }));
    bar.appendChild(btn('⧉', 'Duplicate', () => { B.splice(i + 1, 0, JSON.parse(JSON.stringify(b))); changed(); draw(); }));
    bar.appendChild(btn('✕', 'Remove this block', () => {
      if (b.t === 'images' && b.items.length && !confirm('Remove this grid and its ' + b.items.length + ' picture(s) from the page?')) return;
      if (b.t === 'images') b.items.forEach(m => post({ type: 'blocks-drop-file', file: m.file }));
      B.splice(i, 1); changed(); draw();
    }, 'del'));
    sec.prepend(bar);
    sec.addEventListener('focusin', () => sec.classList.add('pe-on'));
    sec.addEventListener('focusout', () => sec.classList.remove('pe-on'));

    // words, typed on the page
    for (const el of sec.querySelectorAll('[data-k]')) {
      const k = el.dataset.k;
      if (el.tagName === 'FIGURE') continue;
      el.contentEditable = 'true';
      if (k === 'eyebrow') { el.dataset.ph = 'Small label (optional)'; plainPaste(el); el.oninput = () => { b.eyebrow = el.textContent; changed(); }; }
      if (k === 'html') { el.dataset.ph = 'Write something…'; plainPaste(el); el.oninput = () => { b.html = el.innerHTML; changed(); }; }
      if (k === 'text') { el.dataset.ph = 'A line worth repeating.'; plainPaste(el); el.oninput = () => { b.text = el.innerText; changed(); }; }
      if (k === 'cap') {
        const fig = el.closest('figure'), m = b.items[+fig.dataset.k];
        el.dataset.ph = 'Add a caption'; plainPaste(el);
        el.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); el.blur(); } });
        el.oninput = () => { m.cap = el.textContent; changed(); };
      }
    }

    // pictures: column span, alt text, remove, and drag anywhere
    const gal = sec.querySelector('.cs-gal');
    if (!gal) return;
    gal.dataset.bi = i;
    for (const fig of gal.querySelectorAll('.cs-fig')) {
      const m = b.items[+fig.dataset.k];
      fig.draggable = true;
      const tb = document.createElement('div'); tb.className = 'pe-fig';
      const cols = b.cols || 3;
      if (cols > 1) for (let n = 1; n <= cols; n++) tb.appendChild(btn(n, 'Span ' + n + ' column' + (n > 1 ? 's' : ''), () => { m.span = n; changed(); draw(); }, +(fig.className.match(/\bs(\d)\b/) || [, 1])[1] === n ? 'on' : ''));
      tb.appendChild(btn('Alt', 'Describe this picture for screen readers and search', () => {
        const v = prompt('Describe this picture (for screen readers and search engines):', m.alt || ''); if (v !== null) { m.alt = v.trim(); changed(); }
      }, m.alt ? 'on' : ''));
      tb.appendChild(btn('✕', 'Remove from the page', () => { b.items.splice(+fig.dataset.k, 1); post({ type: 'blocks-drop-file', file: m.file }); changed(); draw(); }, 'del'));
      fig.appendChild(tb);
    }
  });
  scrollTo(0, y);
}

// dragging pictures, within a grid or from one grid to another
let drag = null;
root.addEventListener('dragstart', e => {
  const fig = e.target.closest && e.target.closest('.cs-fig'); if (!fig) return;
  drag = { bi: +fig.closest('.cs-gal').dataset.bi, k: +fig.dataset.k, el: fig };
  fig.classList.add('pe-drag'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'x'); } catch (_) {}
});
root.addEventListener('dragover', e => {
  if (!drag) return;
  const gal = e.target.closest && e.target.closest('.cs-gal'); if (!gal) return;
  e.preventDefault();
  document.querySelectorAll('.pe-over').forEach(x => x.classList.remove('pe-over'));
  const fig = e.target.closest('.cs-fig');
  (fig && fig !== drag.el ? fig : gal).classList.add('pe-over');
});
root.addEventListener('drop', e => {
  if (!drag) return;
  const gal = e.target.closest && e.target.closest('.cs-gal'); if (!gal) return;
  e.preventDefault();
  const to = B[+gal.dataset.bi], from = B[drag.bi], fig = e.target.closest('.cs-fig');
  const [m] = from.items.splice(drag.k, 1);
  let at = to.items.length;
  if (fig && fig !== drag.el) {
    const r = fig.getBoundingClientRect();
    at = +fig.dataset.k + ((e.clientX - r.left) / r.width > .5 ? 1 : 0);
    if (from === to && drag.k < at) at--;
  }
  to.items.splice(at, 0, m);
  drag = null; changed(); draw();
});
root.addEventListener('dragend', () => { document.querySelectorAll('.pe-over, .pe-drag').forEach(x => x.classList.remove('pe-over', 'pe-drag')); drag = null; });

// no lightbox or links while editing
root.addEventListener('click', e => {
  if (e.target.closest('button, [contenteditable]')) return;
  e.preventDefault(); e.stopImmediatePropagation();
}, true);
document.addEventListener('click', e => { if (!e.target.closest('.pe-add')) document.querySelectorAll('.pe-add.open').forEach(x => x.classList.remove('open')); });

addEventListener('message', e => {
  const d = e.data || {};
  if (!d.studio || d.id !== id) return;
  if (d.type === 'blocks-data') { B = JSON.parse(JSON.stringify(d.blocks || [])); draw(); }
});
if (root) post({ type: 'blocks-hello' });
