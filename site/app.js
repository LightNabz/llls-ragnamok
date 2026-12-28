(() => {
  const $ = s => document.querySelector(s);
  const sidebar = $('#sidebar'), scrim = $('#scrim');
  const toggle = open => { sidebar.classList.toggle('open', open); scrim.classList.toggle('show', open); };
  $('#menuBtn').addEventListener('click', () => toggle(true));
  scrim.addEventListener('click', () => toggle(false));

  // click-to-reveal flags
  const flip = el => el.classList.toggle('revealed');
  document.addEventListener('click', e => { const f = e.target.closest('.flag'); if (f) flip(f); });
  document.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList?.contains('flag')) { e.preventDefault(); flip(e.target); }
  });

  // category chips (only rendered when some writeup has a category)
  document.querySelectorAll('.chip').forEach(chip => chip.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
    const cat = chip.dataset.cat;
    document.querySelectorAll('.navitem').forEach(n => { n.hidden = cat !== 'all' && n.dataset.cat !== cat; });
  }));

  // full-text search over search.json
  let index = null;
  const box = $('#search'), results = $('#results'), tree = $('#navtree');
  const load = () => index || (index = fetch('/search.json').then(r => r.json()));
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  box.addEventListener('focus', load);
  box.addEventListener('input', async () => {
    const q = box.value.trim().toLowerCase();
    if (!q) { results.hidden = true; tree.hidden = false; return; }
    const docs = await load();
    const hits = docs.map(d => {
      const t = d.t.toLowerCase(), x = d.x.toLowerCase();
      const pos = x.indexOf(q);
      const score = (t.includes(q) ? 100 : 0) + (pos >= 0 ? 10 + x.split(q).length - 1 : 0);
      return { d, pos, score };
    }).filter(h => h.score).sort((a, b) => b.score - a.score).slice(0, 8);
    tree.hidden = true; results.hidden = false;
    results.innerHTML = hits.length ? hits.map(({ d, pos }) => {
      let snip = '';
      if (pos >= 0) {
        const s = Math.max(0, pos - 40), part = d.x.slice(s, pos + q.length + 60);
        snip = esc(part).replace(new RegExp(esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'ig'), m => `<mark>${m}</mark>`);
        snip = (s ? '…' : '') + snip + '…';
      }
      return `<a class="result" href="${d.u}">${esc(d.t)}<small>${esc(d.c)}${snip ? ' · ' + snip : ''}</small></a>`;
    }).join('') : '<p class="result">no matches</p>';
  });
})();