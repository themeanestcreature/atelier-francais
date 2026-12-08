// Visual QA: 8 themes x (desktop 1280, mobile 390). Run via Playwright MCP browser_run_code_unsafe(filename).
async (page) => {
  const themes = ["vanilla-rose","mint-chocolate","sage-garden","lavender-mist","cherry-planner","buttercup-sky","espresso-night","pine-winter"];
  const vps = { desktop: { width: 1280, height: 900 }, mobile: { width: 390, height: 844 } };
  const report = [];
  for (const [vpName, vp] of Object.entries(vps)) {
    await page.setViewportSize(vp);
    for (const t of themes) {
      await page.goto(`http://127.0.0.1:5173/?theme=${t}`);
      await page.waitForLoadState("networkidle");
      await page.evaluate(() => document.fonts.ready);
      const issues = await page.evaluate(() => {
        const out = [];
        const de = document.documentElement;
        if (de.scrollWidth > de.clientWidth + 1) out.push(`h-overflow ${de.scrollWidth}>${de.clientWidth}`);
        document.querySelectorAll("img").forEach((i) => { if (!i.complete || i.naturalWidth === 0) out.push("broken img " + i.src); });
        const textRects = [];
        const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
        while (w.nextNode()) {
          const n = w.currentNode; if (!n.textContent.trim()) continue;
          if (n.parentElement.closest(".sr-only,[aria-hidden=true]")) continue;
          const r = document.createRange(); r.selectNodeContents(n);
          for (const rect of r.getClientRects()) if (rect.width > 1) textRects.push({ rect, txt: n.textContent.trim().slice(0, 30) });
        }
        document.querySelectorAll("img.sticker, .divider img, .footer__lace").forEach((d) => {
          const a = d.getBoundingClientRect();
          for (const { rect: b, txt } of textRects) {
            const ix = Math.min(a.right, b.right) - Math.max(a.left, b.left);
            const iy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
            if (ix > 2 && iy > 2) out.push(`overlap ${d.src.split("/").pop()} × "${txt}"`);
          }
        });
        document.querySelectorAll("h1,h2,h3,p,a,span,label,button").forEach((e) => {
          if (e.closest(".sr-only")) return;
          if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== "visible" && e.clientWidth > 0) out.push("clipped text: " + e.textContent.trim().slice(0, 30));
        });
        return out;
      });
      await page.screenshot({ path: `qa/${vpName}-${t}.png`, fullPage: true });
      report.push(`${vpName} ${t}: ${issues.length ? issues.join(" | ") : "OK"}`);
    }
  }
  return report.join("\n");
}
