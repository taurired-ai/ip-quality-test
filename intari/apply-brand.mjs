// Intari branding for a mirror of a 1ms.dog tool (Ops, 24.12.2026). Run inside the repo: node ~/deploy/tools/apply-brand.mjs
// 1) brand text in the page sources, 2) wordmark + favicons, 3) on the home page (1ms.dog) the mascot instead of the shiba.
import { readFileSync, writeFileSync, readdirSync, existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";


const B = fileURLToPath(new URL("./brand/", import.meta.url));
const read = (f) => readFileSync(f, "utf8"), write = (f, s) => writeFileSync(f, s);
let texts = 0;

// ---- 1. text: "1ms.dog" as a name -> "Intari". Addresses (https://x.1ms.dog, dns.1ms.dog) are left alone.
for (const d of ["src", "src/i18n"]) {
  if (!existsSync(d)) continue;
  for (const f of readdirSync(d)) {
    if (!/\.(mjs|html)$/.test(f)) continue;
    const p = join(d, f); let s = read(p);
    const before = s;
    s = s.replace(/(^|[^.\/:\w-])1ms\.dog/g, (_m, pre) => { texts++; return pre + "Intari"; });
    s = s.replace(/(a_dog:\s*")[^"]*"/, '$1Intari"').replace(/alt="1ms"/g, 'alt="Intari"');
    // on the home page the mascot is not a dog: the phrases that named her (Russian and English)
    for (const [from, to] of [["Погладить пса", "Поздороваться с маскотом"], ["пёс расскажет", "маскот расскажет"], ["Пёс 1ms", "Маскот Intari"], ["пёс из дата-центра", "маскот из дата-центра"], ["скоростей пса", "скоростей маскота"],
      ["Pet the dog", "Say hi to the mascot"], ["the dog will tell", "the mascot will tell"], ["1ms dog", "Intari mascot"], ["data center dog!", "data center mascot!"], ["the dog speeds", "the mascot speeds"]]) s = s.split(from).join(to);
    if (s !== before) write(p, s);
  }
}

// ---- 2. wordmark and favicons
if (existsSync("public/assets")) { copyFileSync(join(B, "logo-dark.svg"), "public/assets/logo-dark.svg"); copyFileSync(join(B, "logo-light.svg"), "public/assets/logo-light.svg"); }
for (const f of ["favicon-32.png", "apple-touch-icon.png"]) if (existsSync("public/" + f)) copyFileSync(join(B, f), "public/" + f);
if (existsSync("public/favicon.svg")) copyFileSync(join(B, "favicon.svg"), "public/favicon.svg");
if (existsSync("public/favicon.ico")) {   // an .ico that holds the PNG (readable by every current browser)
  const png = readFileSync(join(B, "favicon-32.png"));
  const h = Buffer.alloc(6); h.writeUInt16LE(0, 0); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4);
  const dir = Buffer.alloc(16); dir.writeUInt8(32, 0); dir.writeUInt8(32, 1); dir.writeUInt16LE(1, 4); dir.writeUInt16LE(32, 6); dir.writeUInt32LE(png.length, 8); dir.writeUInt32LE(22, 12);
  writeFileSync("public/favicon.ico", Buffer.concat([h, dir, png]));
}

// ---- 3. mascot (only where the running shiba is)
if (existsSync("public/assets/shiba-still.webp") && existsSync("src/app.js") && read("src/app.js").includes('fetch("/assets/shiba-run.svg")')) {
  copyFileSync(join(B, "mascot-still.webp"), "public/assets/mascot-still.webp");
  write("src/page.html", read("src/page.html").replaceAll("/assets/shiba-still.webp", "/assets/mascot-still.webp"));
  write("src/app.js", read("src/app.js").replace('fetch("/assets/shiba-run.svg")', 'fetch("/assets/mascot-still.svg")')   // no such file: the still stays, the rig is skipped
    .replace('img("/assets/shiba-run.svg"), 150, 20, 700, 420, W - P - 220, kit.top, 220', 'img("/assets/mascot-still.webp"), 0, 0, 720, 817, W - P - 200, kit.top, 120, 136'));   // the shared picture: her, where the dog was
  const css = read("src/layout.css");
  if (!css.includes("intari-breathe")) write("src/layout.css", css + `
/* Intari mascot (Ops): she stands and watches. A slow breath on the picture; off for visitors who asked for less motion. */
.dog img { animation: intari-breathe 4.6s ease-in-out infinite; transform-origin: 50% 100%; }
@keyframes intari-breathe { 0%, 100% { transform: scale(1) translateY(0); } 50% { transform: scale(1.014) translateY(-2px); } }
@media (prefers-reduced-motion: reduce) { .dog img { animation: none !important; } }
`);
}
console.log("brand applied: text replacements", texts, "| mascot:", existsSync("public/assets/mascot-still.webp"));
