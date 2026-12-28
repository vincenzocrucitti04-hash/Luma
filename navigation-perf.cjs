const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ args: ["--no-sandbox", "--enable-unsafe-swiftshader"] });
  try {
    const page = await browser.newPage();
    page.setDefaultTimeout(5000);
    await page.goto("http://127.0.0.1:3100");
    await page.waitForFunction(() => document.querySelector(".land img")?.naturalWidth > 0);
    await page.waitForTimeout(1100);
    await page.evaluate(() => window.original = document.querySelector(".land img"));
    for (const width of [1440,390]) {
      await page.setViewportSize({width,height:844});
      await page.getByText("Esplora l’archivio").click();
      if(width===390) await page.getByLabel("Menu",{exact:true}).click();
      const link = page.locator(width===390?"dialog nav button":"header nav button").first();
      await link.evaluate(el=>el.addEventListener("click",()=>window.start=performance.now(),{once:true}));
      await link.click();
      const result = await page.evaluate(()=>new Promise(resolve=>{
        function check(){
          const image=document.querySelector(".land img");
          if(image?.offsetWidth && image.naturalWidth>0 && Number(getComputedStyle(image.closest(".map")).opacity)>=.99){
            resolve({ms:Math.round(performance.now()-window.start), reused:image===window.original});
          }else requestAnimationFrame(check);
        }
        requestAnimationFrame(check);
      }));
      console.log(width,result);
      if (!result.reused) throw Error("Rilievo ricreato");
      await page.locator(".pin").filter({hasText:"Milano"}).click();
      await page.locator(".focused").waitFor();
      if(width===390) await page.getByLabel("Menu",{exact:true}).click();
      await link.click();
      await page.locator(".hero:not(.focused)").waitFor();
      if (!await page.evaluate(()=>document.querySelector(".land img")===window.original)) throw Error("Reset con nuovo rilievo");
    }
  } finally { await browser.close(); }
})();
