const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
  await p.evaluate(() => show('reglages')); await p.waitForTimeout(300);
  await p.click('button[data-act=stt][data-t=st]'); await p.waitForTimeout(300);
  await p.locator('.sslot').first().click(); await p.waitForTimeout(500);
  const r = await p.evaluate(async () => {
    const imgs = [...document.querySelectorAll('#picker img')].filter(i => /^data:|lib\/st\/ac-/.test(i.getAttribute('src')));
    imgs.forEach(i => i.loading = 'eager');
    await new Promise(r => setTimeout(r, 1500));
    return { total: document.querySelectorAll('#picker img').length, ac: imgs.length, broken: imgs.filter(i => !i.complete || !i.naturalWidth).map(i => i.src.slice(0, 40)).slice(0, 5), clip: [...document.querySelectorAll('.clip-st')].map(i => i.naturalWidth > 0) };
  });
  await p.locator('#picker').screenshot({ path: '/home/user/qa/art-sticker-picker.png' });
  console.log(JSON.stringify(r), errs); await b.close();
})();
