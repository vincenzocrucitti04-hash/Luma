const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    for (const width of [1440, 390]) {
      const page = await browser.newPage({
        viewport: { width, height: 844 },
        hasTouch: width === 390,
      });
      page.setDefaultTimeout(3000);
      await page.goto("http://127.0.0.1:3100");
      await page.waitForTimeout(1250);
      const input = page.locator("dialog input");
      await page.getByLabel("Cerca", { exact: true }).click();
      await page.keyboard.type("Roma");
      if ((await input.inputValue()) !== "Roma") throw Error("Input");
      await page.waitForTimeout(220);
      await require("sharp")(
        await page.screenshot({ clip: { x: 0, y: 0, width, height: 180 } }),
      )
        .resize(Math.min(width, 800))
        .png()
        .toFile("/tmp/search" + width + ".png");
      await page.keyboard.press("Escape");
      await page.keyboard.press("Control+k");
      await input.waitFor();
      await page.getByLabel("Chiudi ricerca").click();
      await page.waitForTimeout(180);
      await page.getByLabel("Cerca", { exact: true }).click();
      await page.mouse.click(100, 400);
      await input.waitFor({ state: "hidden" });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.keyboard.press("Control+k");
      await input.fill("Italia");
      await page.keyboard.press("Enter");
      await page.locator("#query").waitFor();
      console.log(width, await page.locator("#query").inputValue());
    }
  } finally {
    await browser.close();
  }
})();
