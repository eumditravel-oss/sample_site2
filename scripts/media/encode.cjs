// Run independently of the regular build. Commit the generated files with the originals.
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");
const dir = path.resolve(__dirname, "../../client/public");
const output = path.join(dir, "images");
fs.mkdirSync(output, { recursive: true });
async function encode() {
  const files = fs
    .readdirSync(dir)
    .filter(name => /^(field|seonjin)-\d+\.jpg$/.test(name))
    .sort();
  // Keep the original 192 px icon for bookmarks. Small tabs can request a lighter version.
  await sharp(path.join(dir, "favicon.png"))
    .resize(48, 48)
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(path.join(dir, "favicon-48.png"));
  const manifest = {};
  for (const file of files) {
    const image = sharp(path.join(dir, file));
    const { width, height } = await image.metadata();
    const widths = [...new Set([480, 680, 800, 1120, width].filter(x => x <= width))];
    manifest[file] = { width, height, widths };
    // Match the centred cover crop on narrow screens without downloading the sides.
    const portrait = Math.min(720, Math.round(height * 0.67));
    await image
      .clone()
      .resize(portrait, Math.round(portrait / 0.67), { fit: "cover", position: "centre" })
      .webp({ quality: 73, effort: 5 })
      .toFile(path.join(output, file.replace(/\.jpg$/, "-portrait.webp")));
    // Keep the WebP source above for older browsers. Preload only the supported AVIF on mobile.
    await image
      .clone()
      .resize(portrait, Math.round(portrait / 0.67), { fit: "cover", position: "centre" })
      .avif({ quality: 48, effort: 5 })
      .toFile(path.join(output, file.replace(/\.jpg$/, "-portrait.avif")));
    for (const w of widths) {
      if (w >= 1120) {
        await image
          .clone()
          .resize({ width: w, withoutEnlargement: true })
          .avif({ quality: 54, effort: 5 })
          .toFile(path.join(output, file.replace(/\.jpg$/, "-" + w + ".avif")));
      }
      const dest = path.join(output, file.replace(/\.jpg$/, "-" + w + ".webp"));
      const result = await image
        .clone()
        .resize({ width: w, withoutEnlargement: true })
        .webp({ quality: w === 680 ? 73 : w <= 800 ? 75 : 74, effort: 5 })
        .toFile(dest);
      console.log(file, w, result.size);
    }
  }
  fs.writeFileSync(
    path.resolve(__dirname, "../../client/src/lib/image-sizes.json"),
    JSON.stringify(manifest, null, 2) + "\n"
  );
}
encode().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
