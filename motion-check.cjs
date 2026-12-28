const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    for (const [width, rate] of [
      [1440, 1],
      [390, 1],
      [1920, 1],
      [768, 4],
      [375, 6],
    ]) {
      const p = await b.newPage({
        viewport: { width, height: 844 },
        hasTouch: width < 850,
        isMobile: width < 850,
      });
      p.on("pageerror", console.error);
      await p.goto("http://127.0.0.1:3100");
      await p.waitForTimeout(1400);
      const c = await p.context().newCDPSession(p);
      await c.send("Emulation.setCPUThrottlingRate", { rate });
      const stats = await p.evaluate(async () => {
        const $ = (s) => document.querySelector(s),
          pin = $(".pin"),
          title = $(".intro"),
          width = pin.offsetWidth;
        const start = performance.now(),
          frames = [];
        pin.click();
        do {
          await new Promise(requestAnimationFrame);
          const r = pin.getBoundingClientRect();
          frames.push([
            performance.now() - start,
            r.width,
            r.x,
            +getComputedStyle(title).opacity,
          ]);
        } while (
          ($("[data-moving]") || frames.length < 3) &&
          frames.length < 200
        );
        const delta = frames.slice(1).map((f, i) => f[0] - frames[i][0]);
        const variation = Math.max(
          ...frames.map((f) => Math.abs(f[1] - width)),
        );
        if (
          variation > 1 ||
          frames.some((f, i) => i && f[3] > frames[i - 1][3]) ||
          frames.at(-1)[3] !== 0
        )
          throw Error("Transizione instabile");
        return {
          first: Math.round(frames.find((f) => f[3] < 1)[0]),
          total: Math.round(frames.at(-1)[0]),
          max: Math.round(Math.max(...delta)),
          variation,
        };
      });
      console.log(width, rate, stats);
      await p.locator("aside button").first().click();
      await p.waitForTimeout(120);
      await p.locator(".controls button").first().click();
      await p.waitForTimeout(850);
      if (await p.locator("[data-moving]").count())
        throw Error("Animazione sospesa");
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
