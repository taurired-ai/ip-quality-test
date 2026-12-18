import { test } from "node:test";
import assert from "node:assert/strict";
import zh from "../src/i18n/zh-CN.mjs";
import { assess } from "../src/score.mjs";
import { verdictOf, verdictText } from "../src/verdict.mjs";

const t = (k, v) => {
  let s = zh[k];
  assert.ok(typeof s === "string", "missing string " + k);
  if (v) for (const x in v) s = s.split("{" + x + "}").join(v[x]);
  return s;
};
const r = (id, data) => ({ id, data });
const bl = () => Array.from({ length: 8 }, (_, i) => ({ id: "b" + i, name: "B" + i, listed: false }));

test("the verdict names the largest deduction and the first affected use", () => {
  const a = assess([
    r("ipapi", { cc: "US", type: "hosting", proxy: false, mobile: false }),
    r("ipquery", { cc: "US", type: "hosting", proxy: false, vpn: false, tor: false, risk: 0 }),
    r("tor", { tor: false }),
  ], bl());
  const text = verdictText(a, t, true);
  assert.equal(text, "主要问题：机房（扣 20 分）。流媒体：机房 IP 经常被封，或者只能看到部分片库。");
  // the card uses the first half alone
  assert.equal(verdictOf(a, t).issue, "主要问题：机房（扣 20 分）。");
});

test("the verdict follows the uses when the /24 is the only evidence of a data centre", () => {
  const a = assess([
    r("ipapi", { cc: "US", city: "Los Angeles", asn: 2914, proxy: false, mobile: false }),
    r("ipquery", { cc: "US", asn: 2914, proxy: false, vpn: false, tor: false, risk: 0 }),
    r("tor", { tor: false }),
  ], bl(), { kind: "hosting", named: 254, of: 256 });
  const text = verdictText(a, t, true);
  assert.match(text, /^主要问题：服务器 \/24（扣 10 分）。流媒体：所在 \/24 的反向名称像服务器/);
});

test("a result with no deductions keeps the grade's own sentence", () => {
  const a = assess([
    r("ipapi", { cc: "DE", type: "residential", proxy: false }),
    r("ipquery", { cc: "DE", proxy: false, vpn: false, tor: false, risk: 0 }),
    r("tor", { tor: false }),
  ], bl());
  assert.deepEqual(a.parts, []);
  assert.equal(verdictText(a, t, true), zh.d_A);
  assert.equal(verdictOf(a, t).issue, "");
});
