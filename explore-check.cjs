const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  try {
    for (const width of [1440, 390]) {
      const p = await b.newPage({
        viewport: { width, height: 844 },
        hasTouch: width < 850,
        isMobile: width < 850,
      });
      p.setDefaultTimeout(4000);
      p.on("pageerror", console.error);
      await p.goto("http://127.0.0.1:3100");
      await p.waitForTimeout(1000);
      assert.equal(await p.locator(".pin").count(), 6);
      await p.locator("[data-place=Calabria]").click();
      await p.waitForTimeout(900);
      await p
        .getByRole("button", { name: "Spiaggia di Micheletto", exact: true })
        .click();
      assert.equal(await p.locator(".proofs button").count(), 1);
      await p.locator(".proofs button").click();
      await p
        .locator(".sheet h2")
        .getByText("Trasparenze mediterranee")
        .waitFor({ timeout: 500 })
        .catch(async () =>
          assert.match(await p.locator(".sheet h2").innerText(), /Trasparenze/),
        );
      await p.keyboard.press("Escape");
      await p.keyboard.press("Escape");
      await p.waitForTimeout(900);
      await p.getByLabel("Avvicina").click();
      await p.waitForTimeout(400);
      const land = p.locator(".land");
      const start = await land.boundingBox();
      await p.mouse.move(width * 0.58, 291);
      await p.mouse.down();
      await p.mouse.move(width * 0.58 + 40, 305, { steps: 5 });
      await p.mouse.up();
      await p.waitForTimeout(260);
      assert((await land.boundingBox()).x > start.x + 20);
      await p.mouse.wheel(0, -120);
      await p.waitForTimeout(450);
      assert((await land.boundingBox()).width > start.width);
      await p.getByLabel("Mostra tutta la mappa").click();
      await p.waitForTimeout(800);
      if (width === 390) {
        const c = await p.context().newCDPSession(p);
        const pinch = (type, dx) =>
          c.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: dx
              ? [
                  { x: 196 - dx, y: 350, id: 1 },
                  { x: 196 + dx, y: 350, id: 2 },
                ]
              : [],
          });
        await pinch("touchStart", 25);
        for (let dx = 28; dx <= 55; dx += 3) await pinch("touchMove", dx);
        await pinch("touchEnd", 0);
        await p.locator('[data-zoomed="true"]').waitFor();
      }
      await p.getByText("Esplora l’archivio").click();
      await p.locator(".photos button").first().click();
      await p.locator(".sheet summary").click();
      await p.getByText("Preferite", { exact: true }).click();
      await p.keyboard.press("Escape");
      assert.equal(await p.locator("select").count(), 3);
      console.log(width, "OK");
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
