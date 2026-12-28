const sharp = require("sharp"),
  W = 2000,
  H = 2440,
  N = W * H;
async function build() {
  let paths = "";
  for (let f of require("/tmp/regions.json").features) {
    for (let poly of f.geometry.type === "Polygon"
      ? [f.geometry.coordinates]
      : f.geometry.coordinates)
      paths +=
        '<path d="M' +
        poly[0]
          .map(
            ([x, y]) =>
              ((x - 6) * 150).toFixed(1) + "," + ((47.5 - y) * 200).toFixed(1),
          )
          .join("L") +
        'Z"/>';
  }
  let mask = await sharp(
    Buffer.from(
      '<svg width="2000" height="2440" xmlns="http://www.w3.org/2000/svg"><g fill="white" stroke="#958871" stroke-width="2">' +
        paths +
        "</g></svg>",
    ),
  )
    .ensureAlpha()
    .raw()
    .toBuffer();
  let tiles = {};
  for (let x = 132; x <= 141; x++)
    for (let y = 89; y <= 101; y++)
      tiles[x + "_" + y] = await sharp("/tmp/dem/" + x + "/" + y + ".png")
        .removeAlpha()
        .raw()
        .toBuffer();
  let z = new Float32Array(N),
    rgb = Buffer.alloc(N * 4),
    d = Buffer.alloc(N);
  for (let i = 0; i < N; i++) {
    let a = Math.floor(((186 + (i % W) / 150) * 65536) / 360),
      b = Math.floor(
        32768 *
          (1 -
            Math.asinh(
              Math.tan(((47.5 - Math.floor(i / W) / 200) * Math.PI) / 180),
            ) /
              Math.PI),
      ),
      t = tiles[(a >> 8) + "_" + (b >> 8)],
      j = ((a % 256) + (b % 256) * 256) * 3;
    z[i] = Math.max(0, t[j] * 256 + t[j + 1] - 32768);
    d[i] = Math.min(255, z[i] / 16);
  }
  for (let i = W + 1; i < N - W - 1; i++) {
    let k = i * 4;
    if (!mask[k + 3]) continue;
    let s = 0;
    for (let r of [1, 3, 7, 14])
      s += (z[i + r * (W + 1)] - z[i - r * (W + 1)]) / r;
    let q =
      211 +
      Math.random() * 21 +
      49 * Math.tanh(s / 570) -
      Math.min(27, z[i] / 75) -
      (255 - mask[k]) * 0.52;
    rgb[k] = Math.min(255, q + 8);
    rgb[k + 1] = Math.min(255, q + 2);
    rgb[k + 2] = Math.min(255, q - 11);
    rgb[k + 3] = mask[k + 3];
  }
  await sharp(rgb, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 94 })
    .toFile("public/italia.webp");
  await require("./scripts/map-sizes.cjs")();
  await sharp(d, { raw: { width: W, height: H, channels: 1 } })
    .resize(600)
    .png()
    .toFile("public/height.png");
}
build();
