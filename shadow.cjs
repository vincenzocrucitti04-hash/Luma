// Bake the three shadow layers once instead of filtering WebGL frames.
const sharp = require("sharp");
async function shadow() {
  const layers = [];
  for (const [left, top, blur, opacity] of [
    [48, 76, 56, 37],
    [16, 24, 16, 56],
    [4, 8, 0, 255],
  ]) {
    let mask = sharp("public/italia.webp").extractChannel("alpha");
    if (blur) mask = mask.blur(blur);
    const alpha = await mask.raw().toBuffer();
    const rgba = Buffer.alloc(alpha.length * 4);
    for (let i = 0; i < alpha.length; i++) {
      rgba[4 * i] = blur ? 78 : 173;
      rgba[4 * i + 1] = blur ? 57 : 159;
      rgba[4 * i + 2] = blur ? 30 : 133;
      rgba[4 * i + 3] = (alpha[i] * opacity) / 255;
    }
    layers.push({
      input: rgba,
      raw: { width: 2000, height: 2440, channels: 4 },
      left: 100 + left,
      top: 100 + top,
    });
  }
  const image = await sharp({
    create: { width: 2200, height: 2640, channels: 4, background: "#0000" },
  })
    .composite(layers)
    .png()
    .toBuffer();
  await sharp(image).resize(880).webp().toFile("public/shadow.webp");
}
shadow();
