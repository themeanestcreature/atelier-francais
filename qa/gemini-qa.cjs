// QA for app/index.html (Gemini version). Serves qa/gem on :8766, mocks Gemini.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, 'gem');
const srv = http.createServer((q, r) => { const f = path.join(root, decodeURIComponent(q.url.split('?')[0]) === '/' ? 'index.html' : decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); } }); }).listen(8766);
(async () => {
  const b = await chromium.launch(); const out = [];
  for (const vp of [{ n: 'desktop', w: 1280, h: 900 }, { n: 'mobile', w: 390, h: 844 }]) {
    const p = await b.newPage({ viewport: { width: vp.w, height: vp.h } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    let gemCalls = 0;
    await p.route('https://generativelanguage.googleapis.com/**', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ models: [{ name: 'models/gemini-3.5-flash-lite', outputTokenLimit: 65536, supportedGenerationMethods: ['generateContent'] }] }) });
      gemCalls++; const body = JSON.parse(route.request().postData() || '{}');
      const key = route.request().headers()['x-goog-api-key'];
      const txt = JSON.stringify(body).includes('application/json') ? '{"dich":[{"n":1,"fr":"Bonjour","vi":"Xin chào","en":"Hello"}]}' : 'Bonjour ! (mock ' + key + ')';
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ candidates: [{ content: { parts: [{ text: txt }] } }] }) });
    });
    await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(1800);
    const tabs = await p.evaluate(() => [...document.querySelectorAll('[data-v],[data-tab],nav *')].map(x => (x.dataset.v||x.dataset.tab||'')+x.textContent.trim()).join('|'));
    out.push(`${vp.n} has decouvrir/ressources/album: ${/decouvrir|ressources/.test(tabs)}`);
    out.push(`${vp.n} album section: ${await p.locator('#album').count()}`);
    // Gemini modal
    await p.locator('[data-act=gem]').first().click(); await p.waitForTimeout(300);
    out.push(`${vp.n} modal visible: ${await p.locator('#gemm').isVisible()}`);
    await p.screenshot({ path: `${__dirname}/gem-${vp.n}-modal.png` });
    await p.fill('#gemk', 'TESTKEY123'); await p.locator('[data-act=gemsave]').click(); await p.waitForTimeout(300);
    out.push(`${vp.n} stored key: ${await p.evaluate(() => localStorage.getItem('af-gemini-key'))}`);
    await p.keyboard.press('Escape'); await p.evaluate(() => window.gemModal && gemModal(false));
    // Gemini text call
    const r = await p.evaluate(async () => (await CL.sample('Dis bonjour')).text);
    const j = await p.evaluate(async () => JSON.stringify(await CL.sample.json('json please')));
    out.push(`${vp.n} sample: ${r} | json: ${j} | calls=${gemCalls}`);
    // Music view
    await p.evaluate(() => show('musique')); await p.waitForTimeout(600);
    out.push(`${vp.n} music: folderBtn=${await p.locator('[data-act=mdir]').count()} newSong=${await p.locator('[data-act=agnew]').count()}`);
    await p.screenshot({ path: `${__dirname}/gem-${vp.n}-music.png` });
    // Shelf with mock data
    await p.evaluate(() => { S.mus = { g: [{ sid: 'x', src: 'Test song', fr: "J'ai pas le temps", vi: 'Tôi không có thời gian', note: 'ne bị lược' }], l: [], w: [], s: [], b: [] }; show('grammaire'); });
    await p.waitForTimeout(600);
    out.push(`${vp.n} shelf in grammaire: ${await p.locator('#mushelf').count()}`);
    await p.screenshot({ path: `${__dirname}/gem-${vp.n}-grammaire.png` });
    out.push(`${vp.n} overflow: ${await p.evaluate(() => document.documentElement.scrollWidth > innerWidth)} errors=${JSON.stringify(errs.slice(0, 6))}`);
    await p.close();
  }
  console.log(out.join('\n')); await b.close(); srv.close();
})();
