// Rebuild the sample catalog graphics with Node and sharp.
// These fixtures use only geometric primitives. No source images are needed.
const sharp = require("sharp");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const palettes = [
  ["#f0dbc0", "#e7a17d", "#a45f56", "#572b42"],
  ["#e6eedc", "#a9cabb", "#4e8986", "#244c54"],
  ["#f3dbcd", "#e5adc2", "#aa7c9c", "#5b416d"],
  ["#e8e4fa", "#c2b3e0", "#8173ab", "#3b3966"],
  ["#efe7ca", "#d6bc82", "#ab7954", "#623f38"],
  ["#e2eaf7", "#a6c5de", "#678db5", "#294e72"],
];

function svg(width, height, shapes) {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 600 600" preserveAspectRatio="xMidYMid slice">${shapes}</svg>`);
}

function landscape(w, h, i) {
  const [sky, far, near, foreground] = palettes[i % palettes.length];
  const x = 222 + ((i * 43) % 152);
  const offset = 34 * Math.sin(i);
  return svg(w, h, `
    <rect width="600" height="600" fill="${sky}"/>
    <circle cx="${x}" cy="${168 + offset}" r="69" fill="#fffae6"/>
    <path d="M0 280 Q 165 ${140 + offset} 315 260 T 600 259 V600H0Z" fill="${far}"/>
    <path d="M0 395 Q 120 406 293 ${313 + offset} T 600 305 V600H0Z" fill="${near}"/>
    <path d="M0 390 Q 125 ${302 - offset} 320 416 T 600 421 V600H0Z" fill="${foreground}"/>
    <g fill="none" stroke="#fff9e6" stroke-width="1.5" opacity=".48">
      ${Array.from({length: 9}, (_, j) => `<path d="M0 ${410+j*12} q 110 -75 302 15 t 300 -5"/>`).join("")}
    </g>`);
}

function orbit(size, solid, color = "#ac753c") {
  return svg(size, size, `
    ${solid ? '<rect width="600" height="600" fill="#f7f4ef"/>' : ""}
    <g fill="none" stroke="${color}" stroke-width="26" transform="rotate(-28 300 300)">
      <circle cx="300" cy="300" r="144"/>
      <ellipse cx="300" cy="300" rx="231" ry="66"/>
    </g>
    <circle cx="300" cy="300" r="30" fill="${color}"/>`);
}

async function write(file, data) {
  const target = path.join(root, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  await sharp(data).toFile(target);
}

async function main() {
  const files = new Set();
  for (const folder of ["app", "src"]) {
    const parent = path.join(root, folder);
    for (const file of fs.readdirSync(parent, {recursive: true}).sort()) {
      if (!/\.tsx?$/.test(file)) continue;
      const code = fs.readFileSync(path.join(parent, file), "utf8");
      for (const [, target] of code.matchAll(/require\("(?:\.\.\/)+(assets\/[\w./-]+\.(?:jpg|png|webp))"\)/g)) {
        files.add(target);
      }
    }
  }
  for (const file of files) {
    const i = [...path.basename(file)].reduce((n, c) => n * 31 % 1009 + c.charCodeAt(0), 0);
    if (file.endsWith("/hamiliya-symbol.png")) {
      await write(file, orbit(512, false));
    } else if (file.includes("/practices-illustration-")) {
      await write(file, orbit(640, false, "#e0c18c"));
    } else if (file.includes("/wallpapers/")) {
      const w = file.includes("/thumb/") ? 270 : 1080;
      await write(file, landscape(w, w * 16 / 9, i));
    } else if (file.includes("/symbol-")) {
      const c = palettes[i % palettes.length][3];
      const petals = 3 + i % 6;
      const lines = Array.from({length: petals}, (_, j) =>
        `<ellipse cx="300" cy="300" rx="206" ry="80" transform="rotate(${180*j/petals} 300 300)"/>`);
      await write(file, svg(512, 512, `<g fill="none" stroke="${c}" stroke-width="6">${lines.join("")}</g>`));
    } else {
      const portrait = /book-|portrait.jpg|wear/.test(file);
      await write(file, landscape(640, portrait ? 960 : 512, i));
    }
  }
  for (const [file, size] of [
    ["assets/icon.png", 1024], ["assets/favicon.png", 64],
    ["public/icons/apple-touch-icon-v001.png", 180],
    ["public/icons/hamiliya-192-v001.png", 192],
    ["public/icons/hamiliya-512-v001.png", 512],
  ]) await write(file, orbit(size, true));
  for (const file of ["assets/splash-icon.png", "assets/android-icon-foreground.png",
    "assets/android-icon-monochrome.png", "public/launch-symbol.png"]) {
    await write(file, orbit(512, false));
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
