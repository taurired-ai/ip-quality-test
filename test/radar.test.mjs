// Cloudflare Radar's network-level human/bot share: parsing, ASN lookup and what a shared link keeps.
import { test } from "node:test";
import assert from "node:assert/strict";
import { radarShare, firstAsn } from "../src/sources.mjs";
import { pack } from "../src/share.mjs";

test("Radar's bot-class summary gives a rounded human share and its complement", () => {
  assert.deepEqual(radarShare({ success: true, result: { summary_0: { human: "57.5", bot: "42.5" } } }), { human: 58, bot: 42 });
  assert.deepEqual(radarShare({ success: true, result: { summary_0: { LIKELY_HUMAN: "80.2", LIKELY_AUTOMATED: "19.8" } } }), { human: 80, bot: 20 });
  // one side alone is enough to know the other
  assert.deepEqual(radarShare({ success: true, result: { summary_0: { human: "70" } } }), { human: 70, bot: 30 });
  assert.equal(radarShare({ success: true, result: { summary_0: {} } }), null);
  assert.equal(radarShare({ success: false, result: {} }), null);
});

test("the first ASN comes from the first answered source that has one", () => {
  assert.equal(firstAsn([{ ok: false, d: { asn: 1 } }, { ok: true, d: { cc: "US" } }, { ok: true, d: { asn: 13335 } }, { ok: true, d: { asn: 15169 } }]), 13335);
  assert.equal(firstAsn([{ ok: true, d: {} }]), null);
});

test("a shared link carries the ratio only with the address facts, never the ASN", () => {
  const base = { at: "2026-12-20T00:00:00Z", v: 4, ip: "8.8.8.8", res: [], radar: { asn: 13335, human: 58, bot: 42 } };
  const P = pack({ ...base, details: true });
  assert.deepEqual(P.r, { h: 58, b: 42 });
  assert.ok(!JSON.stringify(P).includes("13335"));
  // without details the network facts are hidden, so the share stays out too
  assert.equal(pack(base).r, undefined);
  assert.equal(pack({ ...base, radar: undefined }).r, undefined);
});
