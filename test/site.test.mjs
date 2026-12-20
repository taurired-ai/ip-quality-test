// The built pages keep the 1ms.dog tool contract (1ms-shell docs/tool-contract.md) and render every row up front.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { LANGS, FINDS, GROUPS } from "../scripts/build.mjs";
import { SOURCES, DNSBL } from "../src/sources.mjs";
import { skipOf } from "../src/worker.js";

const page = slug => readFile(new URL(`../public/${slug ? slug + "/" : ""}index.html`, import.meta.url), "utf8");

test("every language page keeps the shell contract", async () => {
  for (const [lang, slug] of LANGS) {
    const h = await page(slug);
    assert.match(h, new RegExp(`<html lang="${lang}"`), lang);
    assert.match(h, /<head>\r?\n<meta charset="utf-8">\r?\n<script>/, lang + ": charset first, then the pre-paint script");
    assert.match(h, /id="helpBtn"[^>]*aria-haspopup="dialog"/, lang + ": help button");
    assert.match(h, /<div class="scrim" id="help" hidden>/, lang + ": help dialog hidden by default");
    assert.match(h, /class="logo-light" src="\/assets\/logo-light.svg" width="90" height="36"/);
    assert.ok(!/\{\{\w+\}\}/.test(h), lang + ": unfilled placeholder");
    assert.ok(!/"seg":/.test(h), lang + ": no seg service address is built in (it comes from ms-seg at runtime)");
    assert.ok(h.length < 60000, lang + ": page is " + h.length + " bytes");
    assert.equal((h.match(/<script>/g) || []).length, 1, lang + ": the only inline script is the pre-paint one");
  }
});

test("every finding and every source has its row before any answer", async () => {
  const h = await page("");
  // the findings and uses, and the two connection cells (DNS, TCP)
  assert.equal((h.match(/<li class="(fc|uc)" data-f="/g) || []).length, FINDS.length + 2);
  assert.equal((h.match(/<div class="pr wait" data-s="/g) || []).length, SOURCES.length + DNSBL.length);
  assert.deepEqual(GROUPS.flatMap(([, l]) => l.map(([id]) => id)).sort(), [...SOURCES, ...DNSBL].map(x => x.id).sort());
});

test("every language has every string, with the same placeholders", async () => {
  const en = (await import("../src/i18n/en.mjs")).default;
  const vars = s => (s.match(/\{\w+\}/g) || []).sort().filter((x, i, a) => a.indexOf(x) === i).join();
  for (const [lang] of LANGS) {
    const d = (await import(`../src/i18n/${lang}.mjs`)).default;
    for (const k of Object.keys(en)) assert.ok(k in d, `${lang}: ${k}`);
    assert.equal(d.docs.length, en.docs.length, lang + ": help entries");
    for (const k of Object.keys(en)) if (typeof en[k] === "string") assert.equal(vars(d[k]), vars(en[k]), `${lang}: ${k} placeholders`);
  }
});

test("base.css never defines a class this page defines, apart from the components both draw", async () => {
  // A page rule wins over a same-named shared rule only for the properties it lists; every other property leaks in
  // silently (the shared `.st` pill's 9px padding turned this page's 14px status dot into a 32px ellipse on 2026-11-12).
  // The names below are components both files draw and the page means to extend: a shared rule for one of them may add
  // properties on purpose. Any other shared name means one side has to be renamed.
  const SHARED = "app bad btn dot icon-btn m ok pri sm top warn".split(" ");
  const classes = async f => new Set([...(await readFile(new URL("../src/" + f, import.meta.url), "utf8"))
    .replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/\.([a-zA-Z][\w-]*)/g)].map(m => m[1]));
  const [base, style] = [await classes("base.css"), await classes("style.css")];
  assert.deepEqual([...base].filter(c => style.has(c) && !SHARED.includes(c)).sort(), [],
    "a class both files define: rename it on one side");
});

test("base.css is a whole file: every comment opens and closes", async () => {
  // the copy step once dropped the `/*` of the ACCENT-end comment, which turned the `* { box-sizing: border-box }` right
  // after it into text: every padded box in the page then grew by its padding
  const css = await readFile(new URL("../src/base.css", import.meta.url), "utf8");
  const rest = css.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.ok(!rest.includes("*/"), "a comment closes without opening: …" + rest.slice(Math.max(0, rest.indexOf("*/") - 60), rest.indexOf("*/") + 2));
});

test("source ids are unique and every source links somewhere", () => {
  const ids = [...SOURCES, ...DNSBL].map(s => s.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const s of SOURCES) assert.match(s.site("1.2.3.4"), /^https:\/\//, s.id);
});

test("a source that refuses IPv6 is skipped as IPv4-only, never asked by the page on IPv6", () => {
  // SANS ISC is asked by the page itself and its API refuses IPv6: skipped as "browser", the page asked it anyway and
  // showed an error on every IPv6 check (found in the 2026-12-02 review)
  const isc = SOURCES.find(s => s.id === "isc");
  assert.equal(skipOf(isc, "2606:4700:4700::1111", false, {}), "v4");
  assert.equal(skipOf(isc, "3.115.99.91", false, {}), "browser");
  for (const s of SOURCES.filter(s => s.v6 === false && !s.key && s.id !== "lists"))
    assert.equal(skipOf(s, "2606:4700:4700::1111", false, {}), "v4", s.id);
});

test("every host the page asks itself is allowed by connect-src", async () => {
  // the page-side sources (browser: "only" or "retry") are blocked by the CSP's connect-src before CORS matters; a
  // missing host is console noise in every checkup frame (AlienVault OTX was missed on 2026-11-19)
  const headers = await readFile(new URL("../public/_headers", import.meta.url), "utf8");
  const hosts = [
    "api.ipquery.io", "api.ipapi.is", "ipinfo.io", "ipwho.is", "api.ip.sb", "get.geojs.io",
    "rdap.arin.net", "rdap.org", "rdap.apnic.net", "rdap.db.ripe.net", "rdap.lacnic.net", "rdap.afrinic.net",
    "isc.sans.edu", "otx.alienvault.com",
  ];
  for (const host of hosts) assert.match(headers, new RegExp("connect-src[^;]*https://" + host.replace(/\./g, "\\.")), host);
  // the anchors come from the shell's edge injection, so the built CSP must not carry their hosts
  assert.doesNotMatch(headers, /probe\.1ms\.dog|probe\.dog\.1msapp\.com/);
  assert.match(headers, /Content-Security-Policy: [^\n]*script-src 'self'/);
});

test("the network share sits under the network field and the verdict keeps only one follow-up link", async () => {
  const h = await page("");
  const at = s => h.indexOf(s);
  const radar = at('id="radarBox"'), srcs = at('id="srcs"'), uses = at('id="uses"'), cnt = at('id="cnt"');
  assert.ok(at('data-i="r_net"') < radar && radar < at('data-i="r_host"') && radar < srcs,
    "the radar share is a sub-line under the network fact in the address details");
  assert.ok(at('id="ulLink"') < uses && uses < cnt && cnt < srcs, "unlock is in the uses header; checkup is in the connection card");
  assert.ok(at('id="whoLink"') < at('id="facts"') && at('id="ckLink"') > cnt, "who link stays under the verdict; checkup moved into the connection header");
  assert.match(h, /<div class="fgroup"><div class="fg-h"><span>[^<]+<\/span><button class="rp-btn" id="rpBtn"/, "the report entry rides in the first group header");
  assert.ok(!/data-i="h_finds"/.test(h), "the redundant findings heading is gone");
  assert.ok(!/class="pms"/.test(h), "source query times are a tooltip detail, not a table column");
});

test("the exits handoff link exists and stays hidden until there are two exits", async () => {
  for (const [lang, slug] of LANGS) {
    const h = await page(slug);
    assert.match(h, /id="exBatch"[^>]*hidden>/, lang + ": hidden by default");
    assert.match(h, /data-i="ex_batch"/, lang + ": label from the strings");
    assert.match(h, /href="[^"]*batch\/"/, lang + ": links to the batch page of the same language");
  }
});
