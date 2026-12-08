const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const out = [];
  for (const vp of [{ n: 'desktop', w: 1280, h: 900 }, { n: 'mobile', w: 390, h: 844 }]) {
    const p = await b.newPage({ viewport: { width: vp.w, height: vp.h } });
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
    await (async()=>{await p.evaluate(()=>show('reglages'));await p.waitForTimeout(300);await p.click('button[data-act=stt][data-t=mau]')})();
    await p.waitForTimeout(500);
    const n = await p.locator('.thc').count();
    await p.screenshot({ path: `/home/user/qa/art-${vp.n}-mau.png`, fullPage: false });
    for (const id of await p.evaluate(() => Object.keys(AF_THEMES))) {
      await p.locator(`.thc[data-id="${id}"]`).click(); await p.waitForTimeout(150);
      const st = await p.evaluate(() => ({ bg: getComputedStyle(document.documentElement).getPropertyValue('--bg').trim(), mode: document.documentElement.dataset.theme, ov: document.documentElement.scrollWidth > innerWidth }));
      out.push(`${vp.n} ${id} ${JSON.stringify(st)}`);
      if (vp.n === 'desktop' && ['atelier-rose', 'espresso-night', 'sage-garden'].includes(id)) {
        await p.evaluate(() => show('verbes')); await p.waitForTimeout(400);
        await p.screenshot({ path: `/home/user/qa/art-${vp.n}-${id}.png` });
        await (async()=>{await p.evaluate(()=>show('reglages'));await p.waitForTimeout(300);await p.click('button[data-act=stt][data-t=mau]')})(); await p.waitForTimeout(300);
      }
    }
    const before = await p.evaluate(() => document.documentElement.dataset.theme);
    await p.click('#themeBtn'); await p.waitForTimeout(200);
    const after = await p.evaluate(() => [document.documentElement.dataset.theme, afThemeId()]);
    out.push(`${vp.n} cards=${n} toggle ${before} -> ${after} errors=${JSON.stringify(errs.slice(0, 5))}`);
    await p.close();
  }
  console.log(out.join('\n')); await b.close();
})();
