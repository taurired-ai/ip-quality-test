// Cloudflare Radar's network-level human/bot share: parsing, keying, the ASN hand-off and what a shared link keeps.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SOURCES, radarShare } from "../src/sources.mjs";
import { skipOf } from "../src/worker.js";
import { pack } from "../src/share.mjs";

test("Radar's bot-class summary gives a rounded human share and its complement", () => {
  assert.deepEqual(radarShare({ success: true, result: { summary_0: { human: "57.5", bot: "42.5" } } }), { human: 58, bot: 42 });
  assert.deepEqual(radarShare({ success: true, result: { summary_0: { LIKELY_HUMAN: "80.2", LIKELY_AUTOMATED: "19.8" } } }), { human: 80, bot: 20 });
  // one side alone is enough to know the other
  assert.deepEqual(radarShare({ success: true, result: { summary_0: { human: "70" } } }), { human: 70, bot: 30 });
  assert.equal(radarShare({ success: true, result: { summary_0: {} } }), null);
  assert.equal(radarShare({ success: false, result: {} }), null);
});

test("Cloudflare Radar is an optional keyed source for both IP versions", () => {
  const radar = SOURCES.find(s => s.id === "radar");
  assert.ok(radar);
  assert.equal(skipOf(radar, "8.8.8.8", true, {}), "key");
  assert.equal(skipOf(radar, "8.8.8.8", true, { RADAR_TOKEN: "t" }), null);
  assert.equal(skipOf(radar, "2606:4700:4700::1111", true, { RADAR_TOKEN: "t" }), null);
  assert.match(radar.site("8.8.8.8"), /^https:\/\/radar\.cloudflare\.com\/ip\/8\.8\.8\.8$/);
});

test("the Radar source queries with the reported ASN and labels the answer as AS-level", async () => {
  const radar = SOURCES.find(s => s.id === "radar");
  let asked = null;
  const out = await radar.run("8.8.8.8", {
    env: { RADAR_TOKEN: "t" },
    asnP: Promise.resolve(13335),
    radarBot: async (env, asn) => { asked = [env.RADAR_TOKEN, asn]; return { human: 58, bot: 42 }; },
  });
  assert.deepEqual(asked, ["t", 13335]);
  assert.deepEqual(out, { human: 58, bot: 42, extra: [["x_radar_asn", "AS13335"], ["x_radar_note", ""]] });
  await assert.rejects(() => radar.run("8.8.8.8", {
    env: { RADAR_TOKEN: "t" }, asnP: Promise.resolve(null), radarBot: async () => ({ human: 1, bot: 99 }),
  }), /no asn/);
});

test("a shared link keeps the ratio without the ASN or the extra note", () => {
  const P = pack({
    at: "2026-12-20T00:00:00Z", v: 4, ip: "8.8.8.8",
    res: [{ id: "radar", data: { human: 58, bot: 42, extra: [["x_radar_asn", "AS13335"], ["x_radar_note", ""]] } }],
  });
  assert.deepEqual(P.s.radar, { human: 58, bot: 42 });
  assert.ok(!JSON.stringify(P).includes("13335"));
});
