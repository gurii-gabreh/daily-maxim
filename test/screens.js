const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch(); let fail = 0;
  for (const [name, opt] of [['pc', { viewport: { width: 1280, height: 800 } }], ['iphone', devices['iPhone 13']]]) {
    const ctx = await b.newContext(opt);
    for (const p of ['today', 'list']) {
      const pg = await ctx.newPage(); const errs = [];
      pg.on('pageerror', e => errs.push(e.message));
      await pg.goto('file://' + __dirname + '/out/' + p + '.html');
      const n = await pg.locator('.quote').count();
      const overflow = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      const ok = n === (p === 'today' ? 1 : 30) && !overflow && !errs.length;
      console.log((ok ? 'OK  ' : 'NG  ') + `${name}/${p}: 格言${n}件 横はみ出し=${overflow} エラー=${errs.length}`);
      if (!ok) fail++;
      await pg.screenshot({ path: __dirname + `/out/${name}-${p}.png` });
    }
  }
  await b.close(); process.exit(fail ? 1 : 0);
})();
