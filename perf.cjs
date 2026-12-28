const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
    p.on("pageerror", console.error);
    await p.goto("http://127.0.0.1:3100");
    await p.waitForTimeout(2500);
    for (const name of process.env.QUICK ? [] : ["Milano", "Napoli", "Bolzano"]) {
      await p.evaluate(() => {
        window.framesMs = [];
        let last = performance.now();
        const run = window.measure = Symbol();
        requestAnimationFrame(function tick(t) {
          if (window.measure !== run) return;
          framesMs.push(t - last);
          last = t;
          requestAnimationFrame(tick);
        });
      });
      await p.locator(".pin").filter({hasText:name}).first().click({ timeout: 5000 });
      await p.waitForTimeout(1050);
      await p.getByLabel("Chiudi",{exact:true}).click();
      await p.waitForTimeout(1050);
      console.log(
        name,
        await p.evaluate(() => {
          window.measure = false;
          const f = framesMs.slice(1).sort((a, b) => a - b);
          return [
            f.length,
            Math.round(f[f.length - 1]),
            f.filter((v) => v > 33).length,
          ];
        }),
      );
    }
    for(const width of [1440,390]) {
      await p.setViewportSize({width,height:844});
      await p.locator(".pin").filter({hasText:"Milano"}).first().click();
      await p.waitForTimeout(1000);
      const marker=await p.locator(".chosen").boundingBox();
      if(Math.abs(marker.x+marker.width/2-width/2)>2) throw Error("Marker fuori centro");
      await require("sharp")(await p.screenshot()).resize(width>500?650:260).png().toFile("/tmp/zoom"+width+".png");
      await p.getByLabel("Chiudi",{exact:true}).click();
      await p.waitForTimeout(1000);
    }
  } finally {
    await b.close();
  }
})();
