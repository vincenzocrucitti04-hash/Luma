const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    const p = await browser.newPage();
    p.on("pageerror", console.log);
    await p.goto("http://localhost:3000");
    for (let [width, height] of [
      [1440, 900],
      [375, 800],
      [768, 1024],
      [1024, 768],
      [1920, 1080],
      [390, 844],
    ]) {
      await p.setViewportSize({ width, height });
      await p.waitForTimeout(width === 1440 ? 2000 : 450);
      if (
        await p.evaluate(
          () => document.documentElement.scrollWidth > innerWidth,
        )
      )
        throw Error("Overflow " + width);
      await p.keyboard.press("Control+k");
      await p.locator("dialog input").waitFor({ timeout: 2000 });
      if (
        !(await p
          .locator("dialog input")
          .evaluate((el) => el === document.activeElement))
      )
        throw Error("Focus");
      await p.keyboard.press("Escape");
      await p.getByLabel("Menu", { exact: true }).click();
      await p.locator("dialog nav").waitFor();
      await p.keyboard.press("Escape");
      await require("sharp")(await p.screenshot())
        .resize(width > 500 ? 900 : 320)
        .png()
        .toFile("/tmp/" + width + ".png");
    }
    p.setDefaultTimeout(4000);
    await p.locator(".pin").first().click();
    await p.getByLabel("Chiudi",{exact:true}).click();
    await p.getByText("Esplora l’archivio").click();
    await p.getByText("Gestisci").click();
    await p.locator("input[type=file]").setInputFiles("public/height.png");
    for (const [k, v] of Object.entries({
      place: "Roma",
      theme: "Test",
      year: "2020",
    }))
      await p.locator("input[name=" + k + "]").fill(v);
    await p.getByText("Salva").click();
    await p.waitForTimeout(500);
    await p.reload();
    await p.getByLabel("Cerca", { exact: true }).click();
    await p.locator("dialog input").fill("Rom");
    await p.getByRole("button", { name: "Roma", exact: true }).click();
    await p.locator(".photos button").waitFor();
    await p.locator("header button").first().click();
    await p.getByText("Esplora l’archivio").click();
    await p.locator(".photos button").first().click();
    await p.locator(".sheet summary").click();
    await p.getByText("Preferite").click();
    await p.waitForTimeout(300);
    await p.keyboard.press("Escape");
    await p.getByLabel("Menu").click();
    await p.locator("dialog nav button").nth(2).click();
    await p.getByText("(1)").waitFor();
  } finally {
    await browser.close();
  }
})();
