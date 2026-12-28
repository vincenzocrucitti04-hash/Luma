const { chromium } = require("playwright"),
  sharp = require("sharp"),
  assert = require("node:assert/strict");
const photos = require("./app/catalog.json");
(async () => {
  assert.equal(new Set(photos.map((p) => p.id)).size, photos.length);
  assert.equal(new Set(photos.map((p) => p.hash)).size, photos.length);
  for (const p of photos)
    for (const [key, size] of [
      ["thumbnail", 400],
      ["preview", 900],
      ["src", 2400],
    ]) {
      const meta = await sharp("public" + p[key]).metadata();
      assert.equal(
        Math.max(meta.width, meta.height),
        Math.min(size, Math.max(p.width, p.height)),
      );
      assert(!meta.exif);
    }
  const b = await chromium.launch({ args: ["--no-sandbox"] });
  try {
    for (const width of [1440, 390]) {
      const page = await b.newPage({
        viewport: { width, height: 844 },
        hasTouch: width === 390,
        isMobile: width === 390,
      });
      page.setDefaultTimeout(4500);
      await page.goto("http://127.0.0.1:3100");
      await page.waitForTimeout(1100);
      const snap = async (name) =>
        sharp(await page.screenshot())
          .resize(width > 500 ? 780 : 300)
          .png()
          .toFile("/tmp/" + name + width + ".png");
      await snap("map");
      await page.locator(".pin").filter({ hasText: "Taormina" }).click();
      await page.waitForTimeout(900);
      await snap("group");
      assert.equal(await page.locator(".proofs button").count(), 14);
      await page.locator(".proofs button").nth(1).click();
      await page.locator(".sheet .print img").evaluate((el) => el.decode());
      await page.waitForTimeout(450);
      await snap("sheet");
      const photo = page.locator(".sheet .print img");
      const before = await photo.boundingBox();
      await photo.click();
      assert.deepEqual(await photo.boundingBox(), before);
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Escape");
      await page.locator(".contact > button:last-child").click();
      assert.equal(
        await page.locator(".photos button").count(),
        photos.filter((p) => p.place === "Taormina").length,
      );
      await page.getByText("Azzera").click();
      await page.waitForTimeout(750);
      assert.equal(await page.locator(".photos button").count(), photos.length);
      await snap("gallery");
      const checkRows = async () => {
        const count = width > 850 ? 3 : 2;
        const boxes = await page
          .locator(".photos button")
          .evaluateAll((items) =>
            items.map((item) => item.getBoundingClientRect().toJSON()),
          );
        for (const [i, box] of boxes.entries()) {
          if (i % count) {
            assert.equal(box.top, boxes[i - 1].top);
            assert(box.left > boxes[i - 1].right);
          } else if (i) {
            assert(box.top > boxes[i - 1].bottom);
          }
        }
      };
      const numbers = await page.locator(".photo-number").allTextContents();
      assert.deepEqual(
        numbers.map(Number),
        photos.map((_, i) => i + 1),
      );
      await page.locator(".photos img").evaluateAll((images) =>
        Promise.all(
          images.map((img) => {
            img.loading = "eager";
            return img.decode();
          }),
        ),
      );
      await checkRows();
      await page.getByLabel("Luoghi", { exact: true }).selectOption("Calabria");
      const calabria = photos.filter((p) => p.place === "Calabria");
      assert.deepEqual(
        await page.locator(".photo-number").allTextContents(),
        calabria.map((_, i) => String(i + 1).padStart(3, "0")),
      );
      assert.equal(await page.locator(".photos button").count(), calabria.length);
      await checkRows();
      await page.getByText("Azzera").click();
      for (const name of ["Micheletto", "Tropea", "Lipari", "Maradona"]) {
        await page.locator("#query").fill(name);
        assert.equal(
          await page.locator(".photos button").count(),
          name === "Lipari" ? 3 : 1,
        );
      }
      await page.getByLabel("Elenco", { exact: true }).click();
      assert.equal(
        await page.locator(".photo-number").first().innerText(),
        "001",
      );
      await page.close();
    }
  } finally {
    await b.close();
  }
})();
