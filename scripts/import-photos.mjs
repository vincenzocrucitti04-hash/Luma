import sharp from "sharp";
import { createHash } from "node:crypto";
import { readFile, readdir, mkdir, writeFile, rename } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const file = "app/catalog.json";
const catalog = JSON.parse(await readFile(file, "utf8"));
const hashes = new Map(catalog.map((p) => [p.hash, p]));
let serial = Math.max(
  0,
  ...catalog.map((p) => Number(p.id.split("-")[1]) || 0),
);
const names = (await readdir("photos"))
  .filter((n) => /\.(jpe?g|webp|png)$/i.test(n))
  .sort((a, b) => a.localeCompare(b, "it", { numeric: true }));
let added = 0,
  generated = 0;
for (const name of names) {
  const data = await readFile(path.join("photos", name));
  const hash = createHash("sha256").update(data).digest("hex");
  let p = hashes.get(hash);
  if (!p) {
    const id = "luma-" + String(++serial).padStart(4, "0");
    p = {
      id,
      title: "Fotografia " + serial,
      place: "",
      region: "",
      year: null,
      theme: "",
      provisional: true,
      hash,
    };
    catalog.push(p);
    hashes.set(hash, p);
    added++;
  }
  const slug =
    p.place
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "da-catalogare";
  const base = "/fotografie/" + slug + "/" + p.id;
  if (!/^luma-\d+$/.test(p.id)) throw Error(p.id);
  const meta = await sharp(data).metadata();
  p.width = meta.autoOrient?.width ?? meta.width;
  p.height = meta.autoOrient?.height ?? meta.height;
  for (const [key, suffix, size, quality] of [
    ["thumbnail", "-thumb", 400, 79],
    ["preview", "-preview", 900, 84],
    ["src", "", 2400, 90],
  ]) {
    p[key] ??= base + suffix + ".webp";
    const dest = "public" + p[key];
    if (!/^public\/fotografie\/[a-z0-9-]+\/[a-z0-9-]+\.webp$/.test(dest))
      throw Error(dest);
    if (existsSync(dest)) continue;
    await mkdir(path.dirname(dest), { recursive: true });
    await sharp(data)
      .rotate()
      .resize(size, size, { fit: "inside", withoutEnlargement: true })
      .webp({ quality })
      .toFile(dest + ".tmp");
    await rename(dest + ".tmp", dest);
    generated++;
  }
  console.log(name, p.id);
}
await writeFile(file + ".tmp", JSON.stringify(catalog, null, 2) + "\n");
await rename(file + ".tmp", file);
console.log({ added, generated, total: catalog.length });
