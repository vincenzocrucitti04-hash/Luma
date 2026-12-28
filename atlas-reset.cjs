const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox"] });
  try {
    for (const width of [1440, 390]) {
      const touch = width === 390;
      const page = await browser.newPage({
        viewport: { width, height: 844 }, hasTouch: touch, isMobile: touch,
      });
      page.setDefaultTimeout(4000);
      await page.goto("http://127.0.0.1:3100");
      const pin = page.locator(".pin").filter({ hasText: "Milano" });
      const choose = () => touch ? pin.tap() : pin.click();
      const settled = () => page.locator(".hero:not([data-moving]):not(.focused)").waitFor();
      await choose();
      await page.locator(".focused:not([data-moving])").waitFor();
      await choose();
      await settled();
      await choose();
      await page.getByLabel("Avvicina").click();
      for (const label of ["Cerca", "Menu"]) {
        await page.getByLabel(label, { exact: true }).click();
        await page.keyboard.press("Escape");
        await page.locator(".focused").waitFor();
      }
      await page.keyboard.press("Escape");
      await settled();
      if (!(await page.getByLabel("Allontana").isDisabled())) throw Error("Zoom");
      await choose();
      await page.keyboard.press("Escape");
      await settled();
      console.log(width, "OK");
      await page.close();
    }
  } finally { await browser.close(); }
})();
