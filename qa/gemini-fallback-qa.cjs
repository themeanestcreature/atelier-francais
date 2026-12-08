// QA: 503/429 on the selected model -> same request retried on the next Flash model; indicator + dropdown follow.
// Usage: node qa/gemini-fallback-qa.cjs   (serves app/ on :8773, Gemini is mocked)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..', 'app');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.jpg': 'image/jpeg', '.png': 'image/png' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const f = path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); r.end(d); } }); }).listen(8773);
const IDS = ['gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-2.5-flash-lite', 'gemini-2.5-flash'];
const MODELS = IDS.map(n => ({ name: 'models/' + n, outputTokenLimit: 65536, supportedGenerationMethods: ['generateContent'] }));
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  let busy = {}; const posts = [];
  await p.route('https://generativelanguage.googleapis.com/**', async route => {
    const u = route.request().url();
    if (route.request().method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: MODELS }) });
    const id = (u.match(/models\/([^:]+):/) || [])[1]; posts.push(id);
    const st = busy[id];
    if (st) return route.fulfill({ status: st, contentType: 'application/json', body: JSON.stringify({ error: { code: st, message: st === 503 ? 'The model is overloaded. Please try again later.' : 'Resource has been exhausted (e.g. check quota).', status: st === 503 ? 'UNAVAILABLE' : 'RESOURCE_EXHAUSTED' } }) });
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: 'oui from ' + id }] } }] }) });
  });
  await p.goto('http://localhost:8773/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(1200);
  await p.evaluate(() => gemModal(true)); await p.fill('#gemk', 'AIzaTESTKEY123456'); await p.click('[data-act=gemsave]');
  await p.waitForFunction(() => /✓|⚠/.test(document.getElementById('gemmsg').textContent), null, { timeout: 8000 });
  const ind = () => p.evaluate(() => ({ model: localStorage.getItem('af-gemini-model'), label: (document.querySelector('.gembtn .gemind') || {}).textContent, title: document.querySelector('.gembtn').title, sel: (document.getElementById('gemmod') || {}).value }));
  console.log('START', JSON.stringify(await ind()));
  const run = async (name, set) => { busy = set; posts.length = 0;
    const r = await p.evaluate(async () => { try { return { ok: await afGem.fetch('Reply oui', {}, false) } } catch (e) { return { err: askErr(e) } } });
    console.log(name, JSON.stringify(r), 'POSTS', posts.join(' > '), JSON.stringify(await ind())); };
  await run('503-first', { 'gemini-3.5-flash-lite': 503 });
  await p.evaluate(() => localStorage.setItem('af-gemini-model', 'gemini-3.5-flash-lite'));
  await run('429-two', { 'gemini-3.5-flash-lite': 429, 'gemini-3-flash-preview': 429 });
  await p.evaluate(() => localStorage.setItem('af-gemini-model', 'gemini-3.5-flash-lite'));
  await run('all-busy', Object.fromEntries(IDS.map((x, i) => [x, i % 2 ? 429 : 503])));
  // modal "Test connection" path: indicator + dropdown + message follow the fallback
  busy = { 'gemini-3.5-flash-lite': 503 }; await p.click('[data-act=gemtest]');
  await p.waitForFunction(() => /✓|⚠/.test(document.getElementById('gemmsg').textContent), null, { timeout: 8000 }); await p.waitForTimeout(300);
  console.log('MODAL', JSON.stringify(await p.evaluate(() => document.getElementById('gemmsg').textContent)), JSON.stringify(await ind()));
  await p.screenshot({ path: `${__dirname}/gem-fallback-1280.png` });
  await p.evaluate(() => gemModal(false)); await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(300);
  console.log('390 label shown:', await p.evaluate(() => getComputedStyle(document.querySelector('.gembtn .gemind')).display));
  console.log('ERRORS', JSON.stringify(errs));
  await b.close(); srv.close();
})();
