// Builds the docs site: every <ctf>/writeups/*.md becomes a page in dist/.
// Run: node build.mjs
import fs from 'node:fs/promises';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js';

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');
const REPO = 'https://github.com/LightNabz/llls-ragnamok';
const SKIP = new Set(['node_modules', 'dist', 'site', 'assets']);

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const slugify = s => s.toLowerCase().replace(/<[^>]+>/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const marked = new Marked(
  markedHighlight({
    langPrefix: 'hljs language-',
    highlight: (code, lang) =>
      lang && hljs.getLanguage(lang) ? hljs.highlight(code, { language: lang }).value : esc(code),
  }),
);

// Blur flags: wrap flag{...} / idk{...} found in text (never inside tags).
const FLAG_RE = /\b((?:flag|idk)\{[^}<\n]+\})/g;
const blurFlags = html =>
  html.split(/(<[^>]+>)/).map(p => (p.startsWith('<') ? p : p.replace(FLAG_RE, '<span class="flag" tabindex="0" role="button" title="click to reveal">$1</span>'))).join('');

// Relative src="images/x.png" -> /assets/<ctf>/images/x.png
const fixAssets = (html, ctf) =>
  html.replace(/src="(?![a-z]+:|\/|#)([^"]+)"/gi, (_, p) => `src="/assets/${encodeURIComponent(ctf)}/${path.posix.normalize(p)}"`);

const addHeadingIds = html =>
  html.replace(/<h([2-4])>(.*?)<\/h\1>/g, (_, l, inner) => `<h${l} id="${slugify(inner)}">${inner}</h${l}>`);

async function exists(p) { try { await fs.access(p); return true; } catch { return false; } }

async function collect() {
  const ctfs = [];
  for (const e of await fs.readdir(ROOT, { withFileTypes: true })) {
    if (!e.isDirectory() || e.name.startsWith('.') || SKIP.has(e.name)) continue;
    const dir = path.join(ROOT, e.name, 'writeups');
    if (!(await exists(dir))) continue;
    const files = (await fs.readdir(dir)).filter(f => f.endsWith('.md')).sort();
    const docs = [];
    for (const f of files) {
      const { data: fm, content } = matter(await fs.readFile(path.join(dir, f), 'utf8'));
      let body = marked.parse(content);
      let title = fm.title;
      const h1 = body.match(/<h1[^>]*>(.*?)<\/h1>/s);
      if (h1) { title ||= h1[1].replace(/<[^>]+>/g, ''); body = body.replace(h1[0], ''); }
      const slug = slugify(f.replace(/\.md$/, ''));
      title ||= f.replace(/\.md$/, '');
      body = blurFlags(addHeadingIds(fixAssets(body, e.name)));
      docs.push({
        ctf: e.name, slug, title,
        category: String(fm.category || 'unsorted').toLowerCase(),
        url: `/${slugify(e.name)}/${slug}`,
        src: `${e.name}/writeups/${f}`,
        body,
        text: body.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ').replace(/\s+/g, ' ').trim(),
      });
    }
    if (docs.length) ctfs.push({ name: e.name, dir, docs });
  }
  return ctfs.sort((a, b) => a.name.localeCompare(b.name));
}

function sidebar(ctfs, activeUrl) {
  const cats = [...new Set(ctfs.flatMap(c => c.docs.map(d => d.category)))].filter(c => c !== 'unsorted');
  const chips = cats.length
    ? `<div class="chips">${['all', ...cats, 'unsorted'].map((c, i) => `<button class="chip" aria-pressed="${i === 0}" data-cat="${c}">${c}</button>`).join('')}</div>`
    : '';
  const groups = ctfs.map(c => `
    <div class="navgroup"><h4>${esc(c.name)}</h4>
    ${c.docs.map(d => `<a class="navitem${d.url === activeUrl ? ' active' : ''}" href="${d.url}" data-cat="${esc(d.category)}"><span class="swatch sw-${esc(d.category)}"></span>${esc(d.title)}</a>`).join('')}
    </div>`).join('');
  return `
  <nav class="sidebar" id="sidebar">
    <a class="brand" href="/"><div class="kicker"><span class="dot"></span> writeup log</div><h1>LLLS <em>Ragnamok</em></h1></a>
    <input class="search" id="search" type="search" placeholder="search writeups…" autocomplete="off">
    <div id="results" class="results" hidden></div>
    <div id="navtree">${chips}${groups}</div>
  </nav>`;
}

function shell(ctfs, activeUrl, title, inner) {
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="icon" type="image/png" href="/img/tung-chan.png">
<link rel="stylesheet" href="/style.css">
</head><body>
<div class="scrim" id="scrim"></div>
<div class="shell">
${sidebar(ctfs, activeUrl)}
<main>
  <div class="topbar"><button class="menu-btn" id="menuBtn" aria-label="open menu">☰</button><span class="tt">${esc(title)}</span></div>
  <div class="page">${inner}</div>
</main>
</div>
<script src="/app.js"></script>
</body></html>`;
}

function docPage(ctfs, all, d) {
  const i = all.indexOf(d), prev = all[i - 1], next = all[i + 1];
  const tag = d.category !== 'unsorted' ? `<span class="cat">${esc(d.category)}</span>` : '<span class="cat unsorted">unsorted</span>';
  return shell(ctfs, d.url, `${d.title} · LLLS Ragnamok`, `
    <p class="crumb"><a href="/">docs</a> / ${esc(d.ctf)}</p>
    <div class="meta-row">${tag}<a class="src" href="${REPO}/blob/main/${d.src.split('/').map(encodeURIComponent).join('/')}" target="_blank" rel="noopener">view source on GitHub</a></div>
    <article class="prose"><h2 class="doc-title">${esc(d.title)}</h2>${d.body}</article>
    <div class="pager">
      ${prev ? `<a href="${prev.url}"><span class="dir">← previous</span>${esc(prev.title)}</a>` : '<span></span>'}
      ${next ? `<a class="next" href="${next.url}"><span class="dir">next →</span>${esc(next.title)}</a>` : ''}
    </div>`);
}

function landing(ctfs, all) {
  return shell(ctfs, '/', 'LLLS Ragnamok', `
    <p class="crumb">overview</p>
    <h2 class="doc-title">LLLS Ragnamok</h2>
    <p class="lead">Larp Larp Larp Sahur. Writeups from the CTFs we play. Pick one from the sidebar, or search across all of them.</p>
    <div class="mascots">
      <img src="/img/tung-chan.png" alt="Tung-chan" height="200">
      <img src="/img/mok.png" alt="Mok" height="200">
    </div>
    <div class="stats"><div class="stat"><b>${all.length}</b><span>writeups</span></div><div class="stat"><b>${ctfs.length}</b><span>CTFs</span></div></div>
    ${ctfs.map(c => `<h3 class="ctf-h">${esc(c.name)}</h3><ul class="ctf-list">${c.docs.map(d => `<li><a href="${d.url}">${esc(d.title)}</a></li>`).join('')}</ul>`).join('')}
    <a class="cta" href="${REPO}" target="_blank" rel="noopener">view the repo on GitHub</a>`);
}

async function main() {
  await fs.rm(DIST, { recursive: true, force: true });
  await fs.mkdir(DIST, { recursive: true });
  const ctfs = await collect();
  const all = ctfs.flatMap(c => c.docs);

  await fs.writeFile(path.join(DIST, 'index.html'), landing(ctfs, all));
  for (const d of all) {
    const out = path.join(DIST, ...d.url.split('/').filter(Boolean));
    await fs.mkdir(out, { recursive: true });
    await fs.writeFile(path.join(out, 'index.html'), docPage(ctfs, all, d));
  }
  // search index
  await fs.writeFile(path.join(DIST, 'search.json'),
    JSON.stringify(all.map(d => ({ t: d.title, c: d.ctf, u: d.url, x: d.text }))));
  // site assets
  for (const f of ['style.css', 'app.js']) await fs.copyFile(path.join(ROOT, 'site', f), path.join(DIST, f));
  // team images (favicon + landing page)
  await fs.cp(path.join(ROOT, 'assets', 'images'), path.join(DIST, 'img'), { recursive: true });
  // writeup assets (images etc.): everything in writeups/ that isn't .md
  for (const c of ctfs) {
    await fs.cp(c.dir, path.join(DIST, 'assets', c.name), {
      recursive: true, filter: s => !s.endsWith('.md'),
    });
  }
  console.log(`built ${all.length} writeups from ${ctfs.length} CTFs -> dist/`);
}
main();