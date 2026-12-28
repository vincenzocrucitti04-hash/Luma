const sharp = require("sharp");

async function generateMapSizes() {
  for (const width of [400, 700, 1000, 1400]) {
    await sharp("public/italia.webp")
      .resize(width)
      .webp({ quality: 84 })
      .toFile(`public/italia-${width}.webp`);
  }
}

module.exports = generateMapSizes;
if (require.main === module) generateMapSizes();
