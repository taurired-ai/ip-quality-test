// Intari branding for a mirror of a 1ms.dog tool (Ops, 24.12.2026). Run inside the repo: node ~/deploy/tools/apply-brand.mjs
// 1) brand text in the page sources, 2) wordmark + favicons, 3) on the home page (1ms.dog) the mascot instead of the shiba.
import { readFileSync, writeFileSync, readdirSync, existsSync, copyFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";


const B = fileURLToPath(new URL("./brand/", import.meta.url));
const read = (f) => readFileSync(f, "utf8"), write = (f, s) => writeFileSync(f, s);
const MIRROR = { who: "https://who.intari.net", ipqs: "https://ip.intari.net", egress: "https://egress.intari.net", ipv6: "https://ipv6.intari.net", dns: "https://dns.intari.net", unlock: "https://unlock.intari.net", speed: "https://speed.intari.net", lag: "https://lag.intari.net", asn: "https://asn.intari.net", check: "https://check.intari.net", cdn: "https://cdn.intari.net", cost: "https://cost.intari.net", m2c: "https://m2c.intari.net", ls: "https://ls.intari.net", ping: "https://globalping.intari.net", reach: "https://reach.intari.net", trace: "https://trace.intari.net", down: "https://down.intari.net" };
const MIRROR_REPOS = new Set(["https-latency-test-cli", "dns-test-cli", "vps2cloud", "1ms.dog", "asn-lookup", "egresslens", "ip-quality-test", "who-are-you", "lightsail-cost-saver", "me2cloud", "reach-check", "global-ping", "net-diagnosis", "ipv6-test", "unlock-check", "route-trace", "speed-test", "down-check", "dns-test", "cdn-radar", "dns-records", "connection-checkup", "cloud-cost-planner"]);
const PASS = process.argv[2] || "all";          // "sources" before the build, "output" after it, "all" for both
const want = phase => PASS === "all" || PASS === phase;
const TOOL_HOSTS = { who: "who.intari.net", ipqs: "ip.intari.net", egress: "egress.intari.net", ipv6: "ipv6.intari.net", dns: "dns.intari.net", unlock: "unlock.intari.net", home: "ping.intari.net", speed: "speed.intari.net", lag: "lag.intari.net" };
const CHECK = "https://check.intari.net";
const isCheckupDir = existsSync("src/tools.mjs");
let texts = 0;

// ---- 1. text: "1ms.dog" as a name -> "Intari". Addresses (https://x.1ms.dog, dns.1ms.dog) are left alone.
for (const d of (want("sources") ? ["src", "src/i18n", "scripts"] : [])) {
  if (!existsSync(d)) continue;
  for (const f of readdirSync(d)) {
    if (!/\.(mjs|js|html)$/.test(f)) continue;
    const p = join(d, f); let s = read(p);
    const before = s;
    for (const [from, to] of [["ссылку на 1ms.dog", "ссылку на VRR Net Tools"], ["short link on 1ms.dog", "short link on VRR Net Tools"]]) s = s.split(from).join(to);   // reads better with the full name
    // a build checks some files for their "vendored from …" provenance comment: that line stays as it is
    s = s.replace(/^(\/\/[^\n]*1ms\.dog[^\n]*)(\n?)|(^|[^.\/:\w-])1ms\.dog/g, (m, keep, nl, pre) => { if (keep !== undefined) return keep + (nl || ""); texts++; return pre + "VRR"; });
    s = s.replace(/https?:\/\/([a-z0-9-]+\.)?1ms\.dog(?!\/assets\/)/g, (m, sub) => {   // who. / ipqs. / dns. … -> our copies
      const key = sub ? sub.replace(/\.$/, "") : ""; const ours = key ? MIRROR[key] : "https://ping.intari.net";
      return ours ? ours.replace(/^https:/, m.startsWith("http:") ? "http:" : "https:") : m;
    });
    // the source is our fork of the author's repository (same name, our account)
    s = s.replace(/https?:\/\/github\.com\/yt1988\/(?!1ms\.dog\b)([A-Za-z0-9._-]+)/g, (_m, repo) => MIRROR_REPOS.has(repo) ? "https://github.com/taurired-ai/" + repo : _m)
      .replace(/https?:\/\/github\.com\/yt1988\/1ms\.dog\b/g, "https://github.com/taurired-ai/1ms.dog");
    s = s.replace(/(["'`])yt1988\/([A-Za-z0-9._-]+)\1/g, (_m, q, repo) => MIRROR_REPOS.has(repo) ? q + "taurired-ai/" + repo + q : _m);   // "owner/repo" as a bare value
    s = s.replace(/(a_dog:\s*")[^"]*"/, '$1VRR"');
    s = s.replace(/(a_logo:\s*")1ms(?:\.dog)?"/g, '$1VRR"');   // the wordmark's accessible name, in every language
    // on the home page the mascot is not a dog: the phrases that named her (Russian and English)
    for (const [from, to] of [["Погладить пса", "Поздороваться с маскотом"], ["пёс расскажет", "маскот расскажет"], ["Пёс 1ms", "Маскот VRR"], ["пёс из дата-центра", "маскот из дата-центра"], ["скоростей пса", "скоростей маскота"],
      ["Pet the dog", "Say hi to the mascot"], ["the dog will tell", "the mascot will tell"], ["so the dog can tell", "so the mascot can tell"], ["the dog to tell", "the mascot to tell"], ["1ms dog", "VRR mascot"], ["data center dog!", "data center mascot!"], ["the dog speeds", "the mascot speeds"]]) s = s.split(from).join(to);
    if (s !== before) write(p, s);
  }
}

if (want("output")) {
if (existsSync("public/_headers")) {
  let h = read("public/_headers");
  const isCheckup = /name = "connection-checkup"/.test(existsSync("wrangler.toml") ? read("wrangler.toml") : "");
  if (!isCheckup) {
    h = h.replace(/frame-ancestors 'none'/g, "frame-ancestors " + CHECK);
    h = h.replace(/^(\s+)X-Frame-Options: (?:DENY|SAMEORIGIN)\n/gm, "");
  }
  write("public/_headers", h);
}
for (const p of ["public/index.html", ...readdirSync("public").filter(f => f !== "index.html" && existsSync(join("public", f, "index.html"))).map(f => join("public", f, "index.html"))]) {
  if (!existsSync(p)) continue;
  let s = read(p);
  if (isCheckupDir) {
    let add = "";
    for (const [id, host] of Object.entries(TOOL_HOSTS)) if (!new RegExp('<meta name="' + id + '"').test(s)) add += '<meta name="' + id + '" content="https://' + host + '">\n';
    if (add) s = s.replace("</head>", add + "</head>");
  } else if (!/<meta name="check"/.test(s)) s = s.replace("</head>", '<meta name="check" content="' + CHECK + '">\n</head>');
  // c) the brand in what the build writes itself
  s = s.replace(/(<title>[^<]*)1ms\.dog/g, "$1VRR").replace('property="og:site_name" content="1ms.dog"', 'property="og:site_name" content="VRR"');
  write(p, s);
}
}
if (want("sources")) {
// ---- 1b. Self-host integration (the author's "1ms-shell" is not here; its two jobs are done by these copies).
// a) Every tool may be framed by the connection checkup only. X-Frame-Options cannot say "except that origin", so it goes.
// b) Each framed tool reads the checkup's address from <meta name="check">: the page announces ours.
if (existsSync("src/app.js")) {
  const p = "src/app.js"; let s = read(p);
  s = s.replace(/: DEV \|\| MOCK \? DEFAULT_ORIGINS\[id\] \|\| "" : ""/g, ': DEFAULT_ORIGINS[id] || ""');
  write(p, s);
}
// e) sources that name the author's checkup or frame policy, so a rebuild keeps ours
for (const p of ["scripts/dev.mjs", "src/frame.mjs"]) if (existsSync(p)) write(p, read(p).replaceAll("https://check.1ms.dog", CHECK).replaceAll("https://*.1ms.dog", "https://*.intari.net"));

}
// ---- 1c. Mascot texts (the ping site only): a still mascot stands where the author's shiba ran, so the dog, ball and
// "fetching" phrases are replaced per language and key with the wording in mascot-texts.mjs (same placeholders).
try {
  const T = (await import("./mascot-texts.mjs")).default;
  if (existsSync("src/i18n/en.mjs") && /mood_sniff/.test(read("src/i18n/en.mjs"))) {
    for (const [lang, M] of Object.entries(T)) {
      const p = "src/i18n/" + lang + ".mjs"; if (!existsSync(p)) continue;
      let s = read(p); const before = s;
      for (const [k, v] of Object.entries(M)) {
        if (k.startsWith("faq_")) continue;
        const key = k === "share_other" ? "share_text_other" : k === "share_one" ? "share_text_one" : k;
        const esc = v.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
        s = s.replace(new RegExp('\\b' + key + ':\\s*"((?:[^"\\\\]|\\\\.)*)"'), key + ': "' + esc + '"');
      }
      const tz = s.match(/\btier_zoom:\s*"([^"]*)"/), tn = s.match(/\btier_nap:\s*"([^"]*)"/);
      if (tz && tn) s = s.replace(/\["([^"]*)", "((?:[^"\\\\]|\\\\.)*)"\]/g, (all, q, ans) => {
        if (!ans.includes(tz[1]) || !ans.includes(tn[1])) return all;
        let start = -1;
        for (let i = 0; i < ans.length - 1; i++) if (/[.!?。！？]/.test(ans[i]) && /[^\s.!?。！？]/.test(ans.slice(i + 1).trim()[0] || " ")) start = i + 1;
        // the answer names the grades inline, with the old "lost" and "legendary" names: those follow the new ones
        const tz0 = before.match(/\btier_zoom:\s*"([^"]*)"/), tn0 = before.match(/\btier_nap:\s*"([^"]*)"/);
        const lost0 = (before.match(/\btier_lost:\s*"([^"]*)"/) || [])[1], leg0 = (before.match(/\btier_legend:\s*"([^"]*)"/) || [])[1];
        let kept = start > 0 ? ans.slice(0, start).trimEnd() : ans;
        for (const [o, n] of [[lost0, M.tier_lost], [leg0, M.tier_legend]]) if (o) kept = kept.split(o).join(n);
        const gap = /[。！？]$/.test(kept) ? "" : " ";
        return '["' + M.faq_q + '", "' + kept + gap + M.faq_legend + '"]';
      });
      if (s !== before) { write(p, s); texts++; }
    }
    console.log("mascot texts: replaced in " + Object.keys(T).length + " languages");
  }
} catch (e) { console.log("mascot texts: skipped: " + e.message); }
// ---- 2. wordmark and favicons
if (want("output")) {
if (existsSync("public/assets")) { copyFileSync(join(B, "logo-dark.svg"), "public/assets/logo-dark.svg"); copyFileSync(join(B, "logo-light.svg"), "public/assets/logo-light.svg"); }
for (const f of ["favicon-32.png", "apple-touch-icon.png"]) if (existsSync("public/" + f)) copyFileSync(join(B, f), "public/" + f);
if (existsSync("public/favicon.svg")) copyFileSync(join(B, "favicon.svg"), "public/favicon.svg");
if (existsSync("public/favicon.ico")) {   // an .ico that holds the PNG (readable by every current browser)
  const png = readFileSync(join(B, "favicon-32.png"));
  const h = Buffer.alloc(6); h.writeUInt16LE(0, 0); h.writeUInt16LE(1, 2); h.writeUInt16LE(1, 4);
  const dir = Buffer.alloc(16); dir.writeUInt8(32, 0); dir.writeUInt8(32, 1); dir.writeUInt16LE(1, 4); dir.writeUInt16LE(32, 6); dir.writeUInt32LE(png.length, 8); dir.writeUInt32LE(22, 12);
  writeFileSync("public/favicon.ico", Buffer.concat([h, dir, png]));
}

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
