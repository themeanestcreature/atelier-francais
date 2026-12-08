// End-to-end: paste lyrics -> Gemini (mocked) translates + extracts -> items land in tabs.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, 'gem');
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : 'text/javascript' }); r.end(d); } }); }).listen(8767);
const LYR = ["J'ai pas le temps de te parler", "T'es ma go, je kiffe ta vibe", "On se capte demain soir", "Je suis dans le mood ce soir"];
const EXTRACT = { title: 'Ma go', artist: 'Test', lang: 'fr', genre: 'R&B', tom_tat: 'Bài hát về tình yêu.',
  tu_long: [{ fr: 'kiffer', vi: 'thích mê', vd: 'Je kiffe ce café.' }],
  tu_vung: [{ fr: 'capter', vi: 'gặp / hiểu', vd: 'On se capte plus tard.' }],
  cau_truc: [{ mau: "ne bị lược: j'ai pas", vi: 'văn nói bỏ ne', vd: "Je sais pas.", gr: '', bt: { cau: "J'___ pas faim.", dap_an: 'ai' } }],
  nghe: [1, 3], viet: [{ de: 'Raconte une soirée parfaite.', vi: 'Kể một buổi tối hoàn hảo', tu: ['kiffer', 'se capter'] }],
  beaux: [{ fr: 'la vibe', vi: 'không khí, năng lượng', vd: 'Cette ville a une belle vibe.' }],
  salon: [{ fr: "Aujourd'hui j'ai appris « kiffer » !", vi: 'Hôm nay mình học từ kiffer!' }] };
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => localStorage.setItem('af-gemini-key', 'TESTKEY'));
  await p.route('https://generativelanguage.googleapis.com/**', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [{ name: 'models/gemini-3.5-flash-lite', outputTokenLimit: 65536, supportedGenerationMethods: ['generateContent'] }] }) });
    const body = route.request().postData() || '';
    let out;
    if (body.includes('dich')) out = { dich: LYR.map((l, i) => ({ n: i + 1, fr: l, vi: 'VI ' + (i + 1), en: 'EN ' + (i + 1) })) };
    else if (body.includes('tu_long')) out = EXTRACT;
    else out = { ok: true };
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(out) }] } }] }) });
  });
  await p.goto('http://localhost:8767/index.html'); await p.waitForTimeout(1800);
  await p.evaluate(() => show('musique')); await p.waitForTimeout(600);
  await p.fill('#agnt', 'Ma go'); await p.fill('#agnl', LYR.join('\n'));
  await p.locator('[data-act=agnew]').first().click();
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(250); if (await p.evaluate(() => !!(S.mus && Object.values(S.mus).some(a => a && a.length)))) break; }
  await p.waitForTimeout(800);
  const st = await p.evaluate(() => ({ mus: Object.fromEntries(Object.entries(S.mus || {}).map(([k, v]) => [k, (v || []).length])),
    song: (() => { const s = AFM.MS.songs.find(x => x.title === 'Ma go' || /Ma go/.test(x.title || '')); return s && { lines: s.lines.length, tr: (s.an && s.an.tr || []).length, blob: !!s.blob }; })() }));
  console.log('after analyse', JSON.stringify(st));
  await p.screenshot({ path: `${__dirname}/gem-flow-music.png` });
  for (const t of ['grammaire', 'exercices', 'ecoute', 'ecriture', 'salon', 'beaux']) {
    await p.evaluate(t => show(t), t); await p.waitForTimeout(500);
    const shelf = await p.locator('#mushelf').count();
    const bm = t === 'beaux' ? await p.evaluate(() => document.body.innerText.includes('la vibe')) : '';
    console.log(t, 'shelf', shelf, bm);
    if (t === 'grammaire' || t === 'beaux') { await p.evaluate(() => { const d = document.querySelector('#mushelf'); if (d) { d.open = true; d.scrollIntoView(); } }); await p.waitForTimeout(300); const el = p.locator('#mushelf'); if (await el.count()) await el.screenshot({ path: `${__dirname}/gem-flow-${t}.png` }); }
  }
  console.log('errors', JSON.stringify(errs.slice(0, 6)));
  await b.close(); srv.close();
})();
