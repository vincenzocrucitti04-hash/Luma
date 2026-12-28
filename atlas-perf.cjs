const { chromium } = require("playwright");
(async () => {
  const b = await chromium.launch({
    args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
  });
  try {
    for (const width of [1440, 390]) {
      const p = await b.newPage({
        viewport: { width, height: 844 },
        hasTouch: width === 390,
        isMobile: width === 390,
      });
      p.on("pageerror", console.error);
      await p.goto("http://127.0.0.1:3100");
      await p.waitForTimeout(1700);
      console.log(
        width,
        await p.evaluate(async () => {
          const $ = (s) => document.querySelector(s),
            wait = (t) => new Promise((r) => setTimeout(r, t));
          const [plus, minus, reset] =
            document.querySelectorAll(".controls button");
          const map = $(".land"),
            result = {};
          async function measure(label, action) {
            const gaps = [];
            let last = performance.now(),
              start = last,
              frame;
            function tick() {
              let now = performance.now();
              gaps.push(now - last);
              last = now;
              frame = requestAnimationFrame(tick);
            }
            frame = requestAnimationFrame(tick);
            await action();
            await new Promise((r) =>
              requestAnimationFrame(() => requestAnimationFrame(r)),
            );
            while (map.closest("[data-moving]"))
              await new Promise(requestAnimationFrame);
            const elapsed = Math.round(performance.now() - start);
            await wait(100);
            cancelAnimationFrame(frame);
            result[label] = [
              elapsed,
              Math.round(Math.max(...gaps)),
              gaps.filter((x) => x > 34).length,
            ];
          }
          await measure("hover", async () => {
            for (let i = 0; i < 35; i++) {
              map.dispatchEvent(
                new PointerEvent("pointermove", {
                  clientX: innerWidth * (0.5 + i / 100),
                  clientY: 300 + i * 5,
                }),
              );
              await wait(16);
            }
            await wait(320);
          });
          await measure("+", () => plus.click());
          await measure("-", () => minus.click());
          await measure("rapid", async () => {
            for (let i = 0; i < 5; i++) {
              plus.click();
              await wait(80);
            }
          });
          await measure("reset", () => reset.click());
          await measure("city", () => $(".pin").click());
          await measure("city+", () => plus.click());
          await measure("close", () => $("aside button").click());
          for (const name of ["Menu", "Cerca"]) {
            await measure(name, async () => {
              $('[aria-label="' + name + '"]').click();
              await wait(550);
              $("dialog").dispatchEvent(new Event("cancel"));
              await wait(100);
            });
          }
          return result;
        }),
      );
      await p.emulateMedia({ reducedMotion: "reduce" });
      const plus = p.getByLabel("Avvicina"),
        minus = p.getByLabel("Allontana");
      for (const control of [plus, minus]) {
        for (let i = 0; i < 5; i++) {
          if (width === 390) await control.tap();
          else await control.click();
        }
        if (!(await control.isDisabled())) throw Error("Limite zoom");
        if (
          await p
            .locator(".hero")
            .evaluate((el) => el.hasAttribute("data-moving"))
        )
          throw Error("Movimento ridotto");
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
