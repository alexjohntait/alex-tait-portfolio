// Alex Tait — Studio: a local visual editor for the portfolio.
//
// Renders the real site in a frame and lets you edit it directly: click a
// project to change its words, colours and images, drag tiles to set the
// running order, drag-drop to swap a hero or add gallery shots. Edits are
// written back into index.html's PROJECTS / ASSETS / GALLERY — the SAME
// constants Airtable's refresh writes — then the project pages are rebuilt,
// so the editor and the Airtable pipeline stay compatible.
//
// Run:  node editor/server.mjs   (or double-click edit.bat)
// Then open http://localhost:4000
//
// No npm dependencies: Node built-ins only. The rebuild step shells out to
// your existing build-pages.mjs (which uses sharp, already installed).

import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFile } from 'child_process';
import crypto from 'crypto';
import { pipeline } from 'stream/promises';
import { sheet } from './type-css.mjs';
import { prepare, poster } from './media.mjs';

const __dir = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dir, '..');            // the portfolio repo root
const INDEX = path.join(ROOT, 'index.html');
const IMAGES = path.join(ROOT, 'images');
const TYPE = path.join(ROOT, 'type.css');
const FEATURES = path.join(ROOT, 'features.js');
const FEATURES_RE = /^window\.SITE_FEATURES = (\{.*\});$/m;
const STICKERS_RE = /^window\.SITE_STICKERS = (\[.*\]);$/m;
function readStickers() {
  const m = fs.readFileSync(FEATURES, 'utf8').match(STICKERS_RE);
  return m ? JSON.parse(m[1]) : [];
}
// formatted text keeps simple formatting tags only; every attribute goes
// except a safe href on links
const RICH_TAGS = new Set(['b', 'strong', 'i', 'em', 'u', 's', 'strike', 'br', 'p', 'div', 'ul', 'ol', 'li', 'h2', 'h3', 'a', 'blockquote']);
function richClean(html) {
  if (typeof html !== 'string' || !html) return '';
  return html.slice(0, 12000)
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
// only well-formed stickers, with every number in range
function writeStickers(list) {
  const n = (v, lo, hi, d) => Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d;
  const out = (Array.isArray(list) ? list : [])
    .filter(s => s && /^[a-z0-9]{1,20}$/.test(s.id) && /^[a-z0-9-]+(\/[a-z0-9-]+)?$/.test(s.page) && (s.kind === 'text' || /^images\/[A-Za-z0-9._-]+$/.test(s.src)))
    .slice(0, 300)
    .map(s => {
      const o = { id: s.id, page: s.page, x: n(s.x, -50, 150, 40), y: n(s.y, -50, 5000, 10), w: n(s.w, 1, 100, 16),
        rot: n(s.rot, -180, 180, 0), par: n(s.par, -100, 100, 0), z: s.z === 'back' ? 'back' : 'front', phones: !!s.phones };
      if (s.kind !== 'text') return { ...o, src: s.src };
      const col = v => /^#[0-9a-fA-F]{6}$/.test(v) ? v : '';
      return { ...o, kind: 'text', text: String(s.text || '').slice(0, 2000), fs: n(s.fs, 0.5, 8, 1.4), pad: n(s.pad, 0, 6, 1.2),
        bg: col(s.bg), fg: col(s.fg), align: ['left', 'center', 'right'].includes(s.align) ? s.align : 'left',
        html: richClean(s.html), tcols: Math.round(n(s.tcols, 1, 4, 1)), tgap: n(s.tgap, 0, 6, 2),
        mode: s.mode === 'grid' ? 'grid' : 'free', after: /^(t:)?[a-z0-9-]{0,80}$/.test(s.after || '') ? s.after || '' : '', cols: s.cols === 2 ? 2 : 1 };
    });
  const js = fs.readFileSync(FEATURES, 'utf8'), line = 'window.SITE_STICKERS = ' + JSON.stringify(out) + ';';
  fs.writeFileSync(FEATURES, STICKERS_RE.test(js) ? js.replace(STICKERS_RE, () => line) : js.replace(FEATURES_RE, m => m + '\n' + line));
}
const PORT = 4000;

// ── content read / write (mirrors refresh.mjs + build-pages.mjs exactly) ──
const RE = {
  projects: /const PROJECTS = \[[\s\S]*?\n\];/,
  projectsCap: /const PROJECTS = (\[[\s\S]*?\n\]);/,
  assets: /const ASSETS = \{[\s\S]*?\};/,
  assetsCap: /const ASSETS = (\{[\s\S]*?\});/,
  gallery: /const GALLERY = \{[\s\S]*?\};/,
  galleryCap: /const GALLERY = (\{[\s\S]*?\});/,
};

function readType() {
  const m = fs.existsSync(TYPE) && fs.readFileSync(TYPE, 'utf8').match(/\/\* STUDIO_TYPE (.*) \*\//);
  return m ? JSON.parse(m[1]) : { font: null, roles: {} };
}

// the Google Fonts catalogue, fetched once per run
let fontList = null;
async function googleFonts() {
  if (fontList) return fontList;
  const res = await fetch('https://fonts.google.com/metadata/fonts', { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error('Google Fonts answered ' + res.status);
  const data = JSON.parse((await res.text()).replace(/^\)\]\}'/, ''));
  const kinds = { 'Sans Serif': 'sans-serif', Serif: 'serif', Handwriting: 'cursive', Monospace: 'monospace', Display: 'sans-serif' };
  fontList = data.familyMetadataList
    .filter(f => /^[A-Za-z0-9 ]+$/.test(f.family) && !/^(Noto (Sans|Serif) .+|.*Barcode.*|Material .*|Noto .*Emoji)$/.test(f.family))
    .map(f => {
      const w = Object.keys(f.fonts).filter(k => /^\d+$/.test(k)).map(Number).sort((a, b) => a - b);
      const ax = (f.axes || []).find(a => a.tag === 'wght');
      return { family: f.family, cat: f.category, kind: kinds[f.category] || 'sans-serif', pop: f.popularity || 9999,
        wght: ax ? ax.min + '..' + ax.max : w.join(';'), one: w.includes(400) ? 400 : w[0] };
    })
    .filter(f => f.one)
    .sort((a, b) => a.pop - b.pop);
  return fontList;
}

function readFeatures() {
  const m = fs.readFileSync(FEATURES, 'utf8').match(FEATURES_RE);
  if (!m) throw new Error('Could not find SITE_FEATURES in features.js');
  return JSON.parse(m[1]);
}
// only settings that already exist, and only their own kind
function writeFeatures(next) {
  const out = readFeatures();
  for (const k of Object.keys(out)) if (typeof next[k] === typeof out[k] && (typeof next[k] === 'boolean' || Number.isFinite(next[k]))) out[k] = next[k];
  const js = fs.readFileSync(FEATURES, 'utf8');
  fs.writeFileSync(FEATURES, js.replace(FEATURES_RE, () => 'window.SITE_FEATURES = ' + JSON.stringify(out) + ';'));
}

function readContent() {
  const html = fs.readFileSync(INDEX, 'utf8');
  const grab = (re, label) => {
    const m = html.match(re);
    if (!m) throw new Error('Could not find ' + label + ' in index.html');
    return JSON.parse(m[1]);
  };
  return {
    PROJECTS: grab(RE.projectsCap, 'PROJECTS'),
    ASSETS: grab(RE.assetsCap, 'ASSETS'),
    GALLERY: grab(RE.galleryCap, 'GALLERY'),
    FEATURES: readFeatures(),
    TYPE: readType(),
    STICKERS: readStickers(),
  };
}

function writeContent({ PROJECTS, ASSETS, GALLERY }) {
  let html = fs.readFileSync(INDEX, 'utf8');
  // identical formatting to refresh.mjs injectData() so diffs stay minimal
  const projects = 'const PROJECTS = [\n' + PROJECTS.map(p => '  ' + JSON.stringify(p)).join(',\n') + '\n];';
  html = html.replace(RE.projects, () => projects);
  html = html.replace(RE.assets, () => 'const ASSETS = ' + JSON.stringify(ASSETS) + ';');
  html = html.replace(RE.gallery, () => 'const GALLERY = ' + JSON.stringify(GALLERY) + ';');
  fs.writeFileSync(INDEX, html);
}

// a fingerprint of what is on disk: a Studio tab opened before something else
// changed the site must not be able to save its stale copy over the top
const revision = () => crypto.createHash('sha1').update(JSON.stringify(readContent())).digest('hex').slice(0, 12);

// ── history: the content of each save, kept on this computer ──
const HIST = path.join(ROOT, '.studio-history');
const histFiles = () => fs.existsSync(HIST) ? fs.readdirSync(HIST).filter(f => /^\d+\.json$/.test(f)).sort((a, b) => parseInt(b) - parseInt(a)) : [];
const readHist = f => JSON.parse(fs.readFileSync(path.join(HIST, f), 'utf8'));
function remember(label) {
  fs.mkdirSync(HIST, { recursive: true });
  const content = readContent(), files = histFiles();
  if (files.length && JSON.stringify(readHist(files[0]).content) === JSON.stringify(content)) return;
  fs.writeFileSync(path.join(HIST, Date.now() + '.json'), JSON.stringify({ label, content }));
  for (const f of histFiles().slice(100)) fs.unlinkSync(path.join(HIST, f));
}
function describe(a, b) {
  const out = [], by = l => Object.fromEntries(l.map(p => [p.id, p])), A = by(a.PROJECTS), B = by(b.PROJECTS), J = JSON.stringify;
  const name = l => l.slice(0, 3).join(', ') + (l.length > 3 ? ' and ' + (l.length - 3) + ' more' : '');
  const added = b.PROJECTS.filter(p => !A[p.id]).map(p => p.title), gone = a.PROJECTS.filter(p => !B[p.id]).map(p => p.title);
  const edited = b.PROJECTS.filter(p => A[p.id] && (J(A[p.id]) !== J(p) || J(a.ASSETS[p.id]) !== J(b.ASSETS[p.id]) || J(a.GALLERY[p.id]) !== J(b.GALLERY[p.id]))).map(p => p.title);
  if (added.length) out.push('Added: ' + name(added));
  if (gone.length) out.push('Removed: ' + name(gone));
  if (edited.length) out.push('Edited: ' + name(edited));
  const order = (l, o) => J(l.filter(p => o[p.id]).map(p => p.id));
  if (order(a.PROJECTS, B) !== order(b.PROJECTS, A)) out.push('Projects reordered');
  if (a.FEATURES && J(a.FEATURES) !== J(b.FEATURES)) out.push('Features changed');
  if (a.TYPE && J(a.TYPE) !== J(b.TYPE)) out.push('Type changed');
  if (J(a.STICKERS || []) !== J(b.STICKERS || [])) out.push('Stickers changed');
  return out;
}

async function store(body, label) {
  const before = readContent();
  remember('Earlier version');
  // a new video hero brings its own still; anything else has one taken from the clip
  for (const p of body.PROJECTS) {
    const a = body.ASSETS[p.id], old = before.ASSETS[p.id];
    if (!a || a.kind !== 'video' || (old && old.file === a.file)) continue;
    const dir = path.join(IMAGES, 'posters'), own = path.join(dir, a.file.replace(/\.[^.]+$/, '') + '.jpg'), dest = path.join(dir, p.id + '.jpg');
    if (own !== dest && fs.existsSync(own)) fs.copyFileSync(own, dest);
    else await poster(path.join(IMAGES, a.file), dest);
  }
  writeContent(body);
  if (body.FEATURES) writeFeatures(body.FEATURES);
  if (body.TYPE) fs.writeFileSync(TYPE, sheet(body.TYPE));
  if (body.STICKERS) writeStickers(body.STICKERS);
  remember(label || describe(before, readContent()).join('. ') || 'Saved');
  for (const script of ['build-pages.mjs', 'make-sketchbook.mjs']) {
    const r = await run('node', [script]);
    if (!r.ok) throw new Error(script + ' failed: ' + r.stderr.trim().split('\n').slice(0, 6).join(' '));
  }
}

// ── publishing ──
async function review() {
  const f = await run('git', ['fetch', 'origin']);
  if (!f.ok) throw new Error('Could not reach GitHub: ' + f.stderr.trim().split('\n').pop());
  const [ahead, behind] = (await run('git', ['rev-list', '--left-right', '--count', 'HEAD...origin/main'])).stdout.trim().split(/\s+/).map(Number);
  const live = (await run('git', ['show', 'origin/main:index.html'])).stdout;
  const pull = re => JSON.parse(live.match(re)[1]);
  const now = readContent(), then = { PROJECTS: pull(RE.projectsCap), ASSETS: pull(RE.assetsCap), GALLERY: pull(RE.galleryCap) };
  const lf = await run('git', ['show', 'origin/main:features.js']), lt = await run('git', ['show', 'origin/main:type.css']);
  const fm = lf.ok && lf.stdout.match(FEATURES_RE), tm = lt.ok && lt.stdout.match(/\/\* STUDIO_TYPE (.*) \*\//);
  then.FEATURES = fm ? JSON.parse(fm[1]) : {}; then.TYPE = tm ? JSON.parse(tm[1]) : {};
  const sm = lf.ok && lf.stdout.match(STICKERS_RE); then.STICKERS = sm ? JSON.parse(sm[1]) : [];
  const status = (await run('git', ['-c', 'core.quotepath=off', 'status', '--porcelain', '-uall'])).stdout.split('\n').filter(Boolean).map(l => l.slice(3));
  const media = status.filter(x => x.startsWith('images/')), other = status.filter(x => !/^(images\/|work\/|editor\/)|^(index|sketchbook)\.html$|^(sitemap\.xml|features\.js|type\.css)$/.test(x));
  const changes = describe(then, now);
  if (media.length) changes.push(media.length + ' new or changed media file' + (media.length > 1 ? 's' : ''));
  if (status.some(x => x.startsWith('editor/'))) changes.push('Studio itself');
  if (other.length) changes.push('Other files: ' + other.join(', '));
  const problems = [], notes = [];
  for (const p of now.PROJECTS) {
    for (const m of [now.ASSETS[p.id], ...(now.GALLERY[p.id] || [])])
      if (!m || !m.file || !fs.existsSync(path.join(IMAGES, m.file))) problems.push(p.title + ': missing file ' + (m && m.file || '(no hero)'));
    if (now.ASSETS[p.id] && now.ASSETS[p.id].kind === 'video' && !fs.existsSync(path.join(IMAGES, 'posters', p.id + '.jpg'))) problems.push(p.title + ': no still for its video');
  }
  for (const s of now.STICKERS || []) if (s.kind !== 'text' && !fs.existsSync(path.join(ROOT, s.src))) problems.push('A sticker on ' + s.page + ' is missing its image');
  for (const x of status) { const q = path.join(ROOT, x); if (fs.existsSync(q) && fs.statSync(q).size > 95 * 1048576) problems.push(x + ' is too big for GitHub (100MB limit)'); }
  const bare = now.PROJECTS.filter(p => !p.desc && !p.caption).map(p => p.title);
  if (bare.length) notes.push(bare.length + ' with no description: ' + bare.join(', '));
  if (behind) notes.push('GitHub has ' + behind + ' newer change' + (behind > 1 ? 's' : '') + '. Studio will combine them with yours first.');
  return { changes, problems, notes, nothing: !status.length && !ahead };
}
async function publish(message) {
  const r = await review();
  if (r.problems.length) throw new Error(r.problems[0]);
  if (r.nothing) throw new Error('There is nothing new to publish');
  const start = (await run('git', ['rev-parse', 'HEAD'])).stdout.trim();
  const back = () => run('git', ['reset', '--mixed', start]);   // undo the commit, keep every file
  await run('git', ['add', '-A']);
  const c = await run('git', ['commit', '-m', message]);
  if (!c.ok && !/nothing to commit/i.test(c.stdout)) { await back(); throw new Error('Could not commit: ' + (c.stderr || c.stdout).trim().split('\n').pop()); }
  const rb = await run('git', ['rebase', 'origin/main']);
  if (!rb.ok) { await run('git', ['rebase', '--abort']); await back(); throw new Error('GitHub has changes to the same parts of the site. Nothing was published and your work is safe: ask Claude to sync it.'); }
  const push = await run('git', ['push', 'origin', 'HEAD:main'], { timeout: 180000 });
  if (!push.ok) throw new Error('GitHub refused: ' + push.stderr.trim().split('\n').slice(-2).join(' ') + '. Your work is safe; try again.');
}

// ── helpers ──────────────────────────────────────────────────────────────
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.mjs': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif',
  '.webp': 'image/webp', '.mp4': 'video/mp4', '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain', '.xml': 'application/xml', '.ico': 'image/x-icon',
};
function send(res, code, body, type = 'text/plain') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}
function json(res, obj, code = 200) { send(res, code, JSON.stringify(obj), 'application/json'); }

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', c => { size += c.length; if (size > 200 * 1024 * 1024) { reject(new Error('body too large')); req.destroy(); } chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    execFile(cmd, args, { cwd: ROOT, maxBuffer: 1024 * 1024 * 64, windowsHide: true, ...opts }, (err, stdout, stderr) => {
      resolve({ ok: !err, code: err ? (err.code ?? 1) : 0, stdout: String(stdout || ''), stderr: String(stderr || '') });
    });
  });
}

// the bridge injected into index.html when the editor frame loads it:
// turns tiles into editable, selectable, draggable things and talks to the app.
const BRIDGE = `
<style id="__studio_css">
  body.studio .card { cursor: pointer; }
  body.studio .card[data-id]{ outline: 2px solid transparent; outline-offset: 3px; transition: outline-color .12s ease; border-radius: var(--r, 10px); }
  body.studio .card[data-id]:hover{ outline-color: var(--accent, #ff4a1d); }
  body.studio .card.studio-sel{ outline-color: var(--accent, #ff4a1d) !important; }
  body.studio .card.studio-drag{ opacity:.4; }
  body.studio .card.studio-over{ outline-color:#1a73e8 !important; outline-style:dashed; }
  body.studio #grid{ }
</style>
<script id="__studio_js">
(function(){
  document.body.classList.add('studio');
  var grid = document.getElementById('grid');
  // project pages: the gallery is a 3-column grid. Drag pieces to reorder,
  // and use the 1 / 2 / 3 buttons on each to set how many columns it spans.
  var gal = document.querySelector('.cs-gal');
  if(gal){
    var pid = location.pathname.split('/').pop().replace(/\\.html$/, '');
    var st = document.createElement('style');
    st.textContent = '.cs-gal .cs-fig{position:relative;cursor:grab;outline:2px solid transparent;outline-offset:3px;transition:outline-color .12s}' +
      '.cs-gal .cs-fig:hover{outline-color:#ff4a1d}.cs-gal .cs-fig.sd{opacity:.35}.cs-gal .cs-fig.so{outline:2px dashed #1a73e8}' +
      '.cs-gal .cs-fig img{cursor:grab!important}' +
      '.studio-span{position:absolute;top:10px;right:10px;display:flex;gap:2px;padding:3px;border-radius:8px;background:rgba(20,20,24,.85);opacity:0;transition:opacity .12s;z-index:5}' +
      '.cs-fig:hover .studio-span{opacity:1}.studio-span button{width:26px;height:24px;border:0;border-radius:5px;background:none;color:#fff;font:600 12px/1 system-ui;cursor:pointer}' +
      '.studio-span button.on{background:#ff4a1d}.studio-span span{color:#aaa;font:11px/24px system-ui;padding:0 5px}';
    document.head.appendChild(st);
    var figs = function(){ return [].slice.call(gal.querySelectorAll('.cs-fig[data-file]')); };
    var spanOf = function(f){ return f.classList.contains('s3') ? 3 : f.classList.contains('s2') ? 2 : 1; };
    var send = function(){
      var spans = {}; figs().forEach(function(f){ spans[f.dataset.file] = spanOf(f); });
      parent.postMessage({ studio:true, type:'gal', id:pid, order:figs().map(function(f){ return f.dataset.file; }), spans:spans }, '*');
    };
    var paint = function(f){ [].forEach.call(f.querySelectorAll('.studio-span button'), function(b){ b.classList.toggle('on', +b.dataset.n === spanOf(f)); }); };
    figs().forEach(function(f){
      f.draggable = true;
      var bar = document.createElement('div'); bar.className = 'studio-span'; bar.innerHTML = '<span>Columns</span>';
      [1,2,3].forEach(function(n){
        var b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.dataset.n = n; b.title = 'Span ' + n + ' column' + (n > 1 ? 's' : '');
        b.addEventListener('click', function(e){ e.preventDefault(); e.stopPropagation(); f.classList.remove('s1','s2','s3'); f.classList.add('s' + n); paint(f); send(); });
        bar.appendChild(b);
      });
      f.appendChild(bar); paint(f);
    });
    gal.addEventListener('click', function(e){ if(!e.target.closest('.studio-span')){ e.preventDefault(); e.stopImmediatePropagation(); } }, true);
    var gd = null;
    gal.addEventListener('dragstart', function(e){ gd = e.target.closest && e.target.closest('.cs-fig'); if(!gd) return; gd.classList.add('sd'); e.dataTransfer.effectAllowed = 'move'; try{ e.dataTransfer.setData('text/plain', gd.dataset.file); }catch(_){} });
    gal.addEventListener('dragover', function(e){
      if(!gd) return; e.preventDefault();
      var o = e.target.closest && e.target.closest('.cs-fig');
      figs().forEach(function(f){ f.classList.remove('so'); });
      if(o && o !== gd) o.classList.add('so');
    });
    gal.addEventListener('drop', function(e){
      if(!gd) return; e.preventDefault();
      var o = e.target.closest && e.target.closest('.cs-fig');
      figs().forEach(function(f){ f.classList.remove('so'); });
      if(o && o !== gd){ var r = o.getBoundingClientRect(); gal.insertBefore(gd, (e.clientX - r.left) / r.width > .5 ? o.nextSibling : o); send(); }
    });
    gal.addEventListener('dragend', function(){ if(gd) gd.classList.remove('sd'); gd = null; figs().forEach(function(f){ f.classList.remove('so'); }); });
  }
  if(!grid) return;
  function ids(){ return [].slice.call(grid.querySelectorAll('.card[data-id]:not([hidden])')).map(function(c){return c.dataset.id;}); }
  // select (capture, so it beats the card's own navigation handler)
  grid.addEventListener('click', function(e){
    var card = e.target.closest && e.target.closest('.card[data-id]');
    if(!card) return;
    e.preventDefault(); e.stopImmediatePropagation();
    grid.querySelectorAll('.card.studio-sel').forEach(function(c){c.classList.remove('studio-sel');});
    card.classList.add('studio-sel');
    parent.postMessage({ studio:true, type:'select', id:card.dataset.id }, '*');
  }, true);
  // drag to reorder
  var dragEl=null;
  grid.addEventListener('dragstart', function(e){
    var card=e.target.closest && e.target.closest('.card[data-id]'); if(!card) return;
    dragEl=card; card.classList.add('studio-drag'); e.dataTransfer.effectAllowed='move';
    try{e.dataTransfer.setData('text/plain',card.dataset.id);}catch(_){}
  });
  grid.addEventListener('dragover', function(e){
    if(!dragEl) return; e.preventDefault(); e.dataTransfer.dropEffect='move';
    var over=e.target.closest && e.target.closest('.card[data-id]');
    grid.querySelectorAll('.card.studio-over').forEach(function(c){c.classList.remove('studio-over');});
    if(over && over!==dragEl) over.classList.add('studio-over');
  });
  grid.addEventListener('drop', function(e){
    if(!dragEl) return; e.preventDefault();
    var over=e.target.closest && e.target.closest('.card[data-id]');
    grid.querySelectorAll('.card.studio-over').forEach(function(c){c.classList.remove('studio-over');});
    if(over && over!==dragEl){
      var r=over.getBoundingClientRect(); var after=(e.clientY-r.top)/r.height>0.5;
      over.parentNode.insertBefore(dragEl, after?over.nextSibling:over);
      parent.postMessage({ studio:true, type:'reorder', order:ids() }, '*');
    }
  });
  grid.addEventListener('dragend', function(){ if(dragEl)dragEl.classList.remove('studio-drag'); dragEl=null; grid.querySelectorAll('.card.studio-over').forEach(function(c){c.classList.remove('studio-over');}); });
  [].slice.call(grid.querySelectorAll('.card[data-id]')).forEach(function(c){ c.setAttribute('draggable','true'); });
  parent.postMessage({ studio:true, type:'ready', order:ids() }, '*');
  function hero(c,src){ var im=c.querySelector('.shot img'), now=im&&im.getAttribute('src').replace(/^\\//,'').split('?')[0];
    if(!im||now===src.replace(/^\\//,'').split('?')[0]) return;
    var v=c.querySelector('.vid'); if(v) v.remove(); im.src=src; }
  // undo and redo: make the whole grid match the app
  addEventListener('message', function(e){
    var d=e.data||{}; if(!d.studio||d.type!=='sync') return;
    var all=[].slice.call(grid.querySelectorAll('.card[data-id]')), marks=all.map(function(c){ var m=document.createComment(''); c.replaceWith(m); return m; });
    var by={}, pos={}; d.tiles.forEach(function(t,i){ by[t.id]=t; pos[t.id]=i; });
    all.sort(function(a,b){ return (pos[a.dataset.id]==null?1e9:pos[a.dataset.id])-(pos[b.dataset.id]==null?1e9:pos[b.dataset.id]); });
    marks.forEach(function(m,i){ var c=all[i], t=by[c.dataset.id]; m.replaceWith(c); c.hidden=!t; if(!t) return;
      c.querySelector('.t').textContent=t.title; c.querySelector('.m').textContent=t.meta; c.style.setProperty('--bg',t.bg); if(t.imgSrc) hero(c,t.imgSrc); });
    dispatchEvent(new Event('resize'));
  });
  // live edits from the app: patch a tile in place so it is truly see-as-you-edit
  addEventListener('message', function(e){
    var d=e.data||{}; if(!d.studio) return;
    if(d.type==='reselect' && d.id){ var el=grid.querySelector('.card[data-id="'+d.id+'"]'); if(el){ el.classList.add('studio-sel'); el.scrollIntoView({block:'center'}); } }
    if(d.type==='patch' && d.id){
      var c=grid.querySelector('.card[data-id="'+d.id+'"]'); if(!c) return;
      if(d.title!=null){ var t=c.querySelector('.t'); if(t) t.textContent=d.title; }
      if(d.meta!=null){ var m=c.querySelector('.m'); if(m) m.textContent=d.meta; }
      if(d.bg!=null){ c.style.setProperty('--bg', d.bg); }
      if(d.imgSrc!=null) hero(c,d.imgSrc);
    }
    if(d.type==='remove' && d.id){
      var r=grid.querySelector('.card[data-id="'+d.id+'"]'); if(r) r.hidden=true;
    }
  });
})();
</script>
`;

// ── request handling ─────────────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  try {
    const u = new URL(req.url, 'http://localhost');
    const p = decodeURIComponent(u.pathname);

    // this can write files and push to GitHub, so only Studio itself may ask:
    // not another machine, and not some other web page open in the browser
    const hosts = ['localhost:' + PORT, '127.0.0.1:' + PORT];
    if (!hosts.includes(req.headers.host)) return send(res, 403, 'forbidden');
    const origin = req.headers.origin;
    if (req.method !== 'GET' && !(origin && hosts.some(h => origin === 'http://' + h))) return send(res, 403, 'forbidden');

    // editor app
    if (p === '/' || p === '/__studio' || p === '/__studio/') {
      return send(res, 200, fs.readFileSync(path.join(__dir, 'app.html')), MIME['.html']);
    }

    // ── API ──
    if (p === '/api/content' && req.method === 'GET') {
      try { return json(res, { ...readContent(), rev: revision() }); }
      catch (e) { return json(res, { error: String(e.message || e) }, 500); }
    }

    if (p === '/api/fonts' && req.method === 'GET') {
      try { return json(res, await googleFonts()); }
      catch (e) { return json(res, { error: String(e.message || e) }, 502); }
    }

    if (p === '/api/save' && req.method === 'POST') {
      const body = JSON.parse((await readBody(req)).toString('utf8'));
      if (body.rev !== revision()) return json(res, { error: 'This tab is out of date: the site was changed somewhere else. Reload Studio, then make your change again.' }, 409);
      try { await store(body); } catch (e) { return json(res, { error: e.message, rev: revision() }, 500); }
      return json(res, { ok: true, rev: revision() });
    }

    if (p === '/api/history' && req.method === 'GET') {
      return json(res, histFiles().map(f => ({ id: parseInt(f), label: readHist(f).label })));
    }
    if (p === '/api/restore' && req.method === 'POST') {
      const { id } = JSON.parse((await readBody(req)).toString('utf8'));
      const f = Number(id) + '.json';
      if (!histFiles().includes(f)) return json(res, { error: 'That version is gone' }, 404);
      try { await store(readHist(f).content, 'Restored the version from ' + new Date(Number(id)).toLocaleString('en-GB')); }
      catch (e) { return json(res, { error: e.message }, 500); }
      return json(res, { ok: true });
    }

    // the file itself is the body
    if (p === '/api/upload' && req.method === 'POST') {
      const id = u.searchParams.get('id') || '', slot = { hero: 'hero', sticker: 's' }[u.searchParams.get('slot')] || 'm';
      const ext = ((/\.([a-z0-9]+)$/i.exec(u.searchParams.get('name') || '') || [])[1] || '').toLowerCase().replace('jpeg', 'jpg');
      if (!/^[a-z0-9-]+$/.test(id)) return json(res, { error: 'bad project' }, 400);
      if (slot === 's' && !['png', 'webp', 'gif'].includes(ext)) return json(res, { error: 'Stickers need a PNG, WebP or GIF, so the background can be clear' }, 400);
      if (!['png', 'jpg', 'webp', 'gif', 'mp4', 'mov', 'webm', 'm4v'].includes(ext)) return json(res, { error: 'Use a PNG, JPG, WebP, GIF, MP4 or MOV' }, 400);
      if (Number(req.headers['content-length']) > 1024 ** 3) return json(res, { error: 'That file is over 1GB' }, 400);
      fs.mkdirSync(HIST, { recursive: true });
      const tmp = path.join(HIST, 'upload-' + Date.now() + '.' + ext);
      try {
        await pipeline(req, fs.createWriteStream(tmp));
        // always a fresh name, so an older version can still be restored
        return json(res, { ok: true, ...await prepare(tmp, ext, path.join(IMAGES, id + '-' + slot + Date.now().toString(36)), slot === 's') });
      } catch (e) { return json(res, { error: e.message }, 500); }
      finally { fs.rmSync(tmp, { force: true }); }
    }

    if (p === '/api/status' && req.method === 'GET') {
      const st = await run('git', ['status', '--porcelain']);
      const last = await run('git', ['log', '-1', '--format=%h %s (%cr)']);
      return json(res, { dirty: st.stdout.trim().length > 0, changes: st.stdout.trim(), lastCommit: last.stdout.trim(), isRepo: st.ok });
    }

    if (p === '/api/review' && req.method === 'GET') {
      try { return json(res, await review()); } catch (e) { return json(res, { error: e.message }, 500); }
    }
    if (p === '/api/publish' && req.method === 'POST') {
      const b = JSON.parse((await readBody(req)).toString('utf8'));
      try { await publish(String(b.message || '').trim().slice(0, 200) || 'Studio edit'); return json(res, { ok: true }); }
      catch (e) { return json(res, { error: e.message }, 500); }
    }

    // ── static site (served from repo root) ──
    let rel = p.replace(/^\/+/, '');
    if (rel === '') rel = 'index.html';
    const file = path.join(ROOT, rel);
    // keep inside the repo
    if (file !== ROOT && !file.startsWith(ROOT + path.sep)) return send(res, 403, 'forbidden');
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      const idx = path.join(file, 'index.html');
      if (fs.existsSync(idx)) return serveFile(idx, u, res);
      return send(res, 404, 'not found: ' + rel);
    }
    return serveFile(file, u, res);
  } catch (e) {
    return send(res, 500, 'server error: ' + (e.message || e));
  }
});

function serveFile(file, u, res) {
  const ext = path.extname(file).toLowerCase();
  const type = MIME[ext] || 'application/octet-stream';
  if (ext === '.html' && u.searchParams.get('edit') === '1') {
    let html = fs.readFileSync(file, 'utf8');
    html = html.includes('</body>') ? html.replace('</body>', BRIDGE + '</body>') : html + BRIDGE;
    return send(res, 200, html, type);
  }
  res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}

server.listen(PORT, '127.0.0.1', () => {
  console.log(`\n  Alex Tait — Studio`);
  console.log(`  Visual editor running at  http://localhost:${PORT}`);
  console.log(`  Editing: ${INDEX}`);
  console.log(`  (Ctrl+C to stop)\n`);
});
