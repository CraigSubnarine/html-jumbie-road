// Screenshots of the story box, a folk tale and the fight's tap-to-read bubbles at phone, sideways and desktop sizes (playtest-output/look-*.png).
// For eyeballing layout changes: node tools/shots.js  (same setup as tools/playtest.js)
const path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch { return require('playwright-core'); } })();
const { serve } = require('./server');
const out = path.resolve(__dirname, '..', 'playtest-output');
const SIZES = {
  phone: { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  sideways: { viewport: { width: 812, height: 375 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  desktop: { viewport: { width: 1280, height: 800 } },
};

(async () => {
  const server = await serve(path.resolve(__dirname, '..'));
  const browser = await chromium.launch();
  try {
    for (const [name, opts] of Object.entries(SIZES)) {
      const ctx = await browser.newContext(opts);
      await ctx.addInitScript(() => { window.jrSpeed = 0.05; localStorage.setItem('jr-hints', '["drag"]'); });
      const page = await ctx.newPage();
      page.on('pageerror', e => console.log('PAGE ERROR', e.message));
      await page.goto(`${server.url}/index.html`);
      await page.waitForFunction(() => !!window.jr);
      const tap = sel => (opts.hasTouch ? page.locator(sel).first().tap() : page.locator(sel).first().click());
      const shot = async f => { await page.waitForTimeout(250); await page.screenshot({ path: path.join(out, `look-${name}-${f}.png`) }); };
      await tap('#main [data-action=new]');
      await page.waitForFunction(() => jr.state === 'talk');
      await tap('#talk'); // the whole first line
      await shot('0-story');
      await tap('#talkSkip');
      await page.waitForTimeout(3000); // the act card fades
      await page.evaluate(() => { jr.run.event = 'silkCotton'; render(); }); // a folk tale where someone talks
      await shot('0-event');
      await page.evaluate(() => { jr.run.event = null; jr.run.charms.push('saltPouch'); render(); }); // a second charm to tap
      await tap('.node.can');
      await page.waitForFunction(() => jr.C && !jr.busy && jr.C.phase === 'player');
      await page.waitForTimeout(400);
      await shot('1-fight');
      await tap('.foes .unit:not(.dead)');
      await shot('2-jumbie');
      const i = await page.evaluate(() => { const k = jr.C.hand.findIndex(c => c.id === 'salt'); return k >= 0 ? k : 0; });
      await tap(`#hand [data-hand="${i}"]`);
      await shot('3-card');
      await tap('[data-charm="saltPouch"]');
      await shot('4-charm');
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
})();
