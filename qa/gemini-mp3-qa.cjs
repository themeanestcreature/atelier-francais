// QA: model discovery (GET models?key=), no thinkingConfig, 404 recovery + full error text,
// MP3 upload plays immediately, one-request transcribe+translate+extract lands in S.mus / localStorage.
// Usage: node qa/gemini-mp3-qa.cjs path/to/song.mp3   (serves app/ on :8771, Gemini is mocked)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app'), MP3 = process.argv[2];
const types = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8771);
const MODELS = ['gemini-2.0-flash-001', 'gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-3-flash-preview', 'gemini-3.5-flash-lite', 'gemini-2.5-flash-preview-tts', 'gemini-2.5-pro', 'gemini-2.5-flash-image']
  .map(n => ({ name: 'models/' + n, outputTokenLimit: 65536, supportedGenerationMethods: ['generateContent', 'countTokens'] }))
  .concat([{ name: 'models/text-embedding-004', supportedGenerationMethods: ['embedContent'] }]);
const ALL = { lang: 'fr', title: 'Ma go', artist: 'Test', genre: 'R&B', tom_tat: 'Bài hát về tình yêu.',
  lines: [["J'ai pas le temps", 'Tôi không có thời gian', "I don't have time"], ["T'es ma go, je kiffe ta vibe", 'Em là bồ anh', "You're my girl"], ['On se capte demain soir', 'Mai tối gặp nhé', "See you tomorrow night"], ['Je suis dans le mood', 'Anh đang có hứng', "I'm in the mood"]].map((x, i) => ({ t: i * 1.5, text: x[0], fr: x[0], vi: x[1], en: x[2] })),
  tu_long: [{ fr: 'kiffer', vi: 'thích mê', vd: 'Je kiffe ce café.' }], tu_vung: [{ fr: 'capter', vi: 'gặp', vd: 'On se capte plus tard.' }],
  cau_truc: [{ mau: "j'ai pas", vi: 'bỏ ne', vd: 'Je sais pas.', gr: '', bt: { cau: "J'___ pas faim.", dap_an: 'ai' } }], nghe: [1, 3],
  viet: [{ de: 'Raconte une soirée.', vi: 'Kể một buổi tối', tu: ['kiffer'] }], beaux: [{ fr: 'la vibe', vi: 'không khí', vd: 'Belle vibe.' }], salon: [{ fr: "J'ai appris « kiffer » !", vi: 'Học từ kiffer' }] };
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = [], calls = []; let mode = 'ok';
  p.on('pageerror', e => errs.push(e.message));
  await p.route('https://generativelanguage.googleapis.com/**', async route => {
    const u = route.request().url(), body = route.request().postData() || '';
    calls.push({ m: route.request().method(), u: u.replace(/key=[^&]+/, 'key=***'), thinking: /thinking/i.test(body), audio: /"inlineData":\{"mimeType":"audio\/mp3"/.test(body), b64: (body.match(/"data":"([A-Za-z0-9+/=]{20})/) || [])[1] || '' });
    if (route.request().method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: MODELS }) });
    if (mode === "404" || (mode === "404one" && /gemini-3.5-flash-lite/.test(u))) return route.fulfill({ status: 404, contentType: 'application/json', body: JSON.stringify({ error: { code: 404, message: 'models/gemini-3.5-flash-lite is not found for API version v1beta, or is not supported for generateContent.', status: 'NOT_FOUND' } }) });
    const out = /inlineData/.test(body) ? ALL : 'oui';
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: typeof out === 'string' ? out : JSON.stringify(out) }] } }] }) });
  });
  for (const [w, h] of [[1280, 900], [390, 844]]) {
    await p.setViewportSize({ width: w, height: h });
    await p.goto('http://localhost:8771/index.html'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1500);
    // 1. key modal: save -> list models -> newest Flash picked -> test call
    await p.evaluate(() => gemModal(true)); await p.fill('#gemk', 'AIzaTESTKEY123456'); await p.click('[data-act=gemsave]');
    await p.waitForFunction(() => /✓|⚠/.test((document.getElementById('gemmsg') || {}).textContent || ''), null, { timeout: 8000 });
    const m1 = await p.evaluate(() => ({ msg: document.getElementById('gemmsg').textContent, model: localStorage.getItem('af-gemini-model'), opts: [...document.querySelectorAll('#gemmod option')].map(o => o.value) }));
    console.log(w, 'MODAL', JSON.stringify(m1));
    await p.screenshot({ path: `${__dirname}/gem-models-${w}.png` });
    // 2. 404 -> error with the full message shown
    mode = '404'; await p.click('[data-act=gemtest]');
    await p.waitForFunction(() => /⚠/.test((document.getElementById('gemmsg') || {}).textContent || ''), null, { timeout: 8000 });
    console.log(w, '404 MSG', JSON.stringify(await p.evaluate(() => document.getElementById('gemmsg').textContent)));
    await p.screenshot({ path: `${__dirname}/gem-404-${w}.png` });
    // 2b. only the newest model 404s -> falls back to the next listed Flash model
    mode = '404one'; await p.click('[data-act=gemtest]');
    await p.waitForFunction(() => /✓|⚠/.test((document.getElementById('gemmsg') || {}).textContent || ''), null, { timeout: 8000 });
    console.log(w, 'FALLBACK', JSON.stringify(await p.evaluate(() => [document.getElementById('gemmsg').textContent, localStorage.getItem('af-gemini-model')])));
    mode = 'ok'; await p.evaluate(() => localStorage.setItem('af-gemini-model', 'gemini-3.5-flash-lite'));
    await p.evaluate(() => gemModal(false));
    // 3. upload MP3 -> plays at once -> one-request analysis
    await p.evaluate(() => show('musique')); await p.waitForTimeout(500);
    await p.setInputFiles('#mfile', MP3); await p.waitForTimeout(1500);
    const play = await p.evaluate(() => { const a = document.getElementById('mp'); return { src: a.src.slice(0, 5), paused: a.paused, t: +a.currentTime.toFixed(2), bar: a.classList.contains('bar'), visible: a.getBoundingClientRect().width > 0 }; });
    console.log(w, 'PLAY', JSON.stringify(play));
    for (let i = 0; i < 40; i++) { await p.waitForTimeout(250); if (await p.evaluate(() => !!(S.mus && S.mus.b && S.mus.b.length))) break; }
    await p.waitForTimeout(1000);
    const st = await p.evaluate(() => { const s = AFM.MS.songs[0]; const ls = JSON.parse(localStorage.getItem('af2') || '{}');
      return { title: s.title, lines: s.lines.length, tr: (s.an && s.an.tr || []).length, vi0: s.an && s.an.tr[0].vi, put: s.an && s.an.put, err: s.anErr || '', mus: Object.fromEntries(Object.entries(S.mus || {}).map(([k, v]) => [k, v.length])), lsMus: Object.fromEntries(Object.entries(ls.mus || {}).map(([k, v]) => [k, v.length])), mzc: (ls.mzc || []).length }; });
    console.log(w, 'ANALYSE', JSON.stringify(st));
    await p.screenshot({ path: `${__dirname}/gem-mp3-${w}.png` });
    for (const t of ['grammaire', 'exercices', 'ecoute', 'ecriture', 'salon', 'beaux']) { await p.evaluate(t => show(t), t); await p.waitForTimeout(350); console.log(w, t, 'shelf', await p.locator('#mushelf').count(), await p.evaluate(() => document.getElementById('mp').paused ? 'paused' : 'playing')); }
  }
  console.log('CALLS', JSON.stringify(calls.map(c => [c.m, c.u.replace('https://generativelanguage.googleapis.com/v1beta/', ''), c.thinking ? 'THINKING!' : '', c.audio ? 'audio/mp3 b64:' + c.b64.slice(0, 8) : ''].filter(Boolean))));
  console.log('ERRORS', JSON.stringify(errs.slice(0, 6)));
  await b.close(); srv.close();
})();
