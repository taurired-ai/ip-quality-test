// The one-sentence verdict, shared by the page and the share card. Pure: the page passes its translator, the tests
// pass the language file. With deductions, name the largest one and what it means for the first use that is not good;
// with none, keep the grade's own sentence. The share card draws verdictOf(...).issue alone, so a long language still
// fits its three lines.
export const USE_ORDER = ["stream", "ai", "captcha", "account", "mail"];

export function verdictOf(r, t) {
  const parts = r.parts || [];
  if (!parts.length) return { issue: "", use: "" };
  const top = parts.reduce((a, b) => (b.pts > a.pts ? b : a), parts[0]);
  const issue = t("v_issue", { what: t("pp_" + top.k.slice(2)), n: top.pts });
  const us = USE_ORDER.map(k => ({ k, ...(r.uses || {})[k] })).filter(x => x.lv !== "good" && x.why);
  const pick = us.find(x => x.lv === "bad") || us.find(x => x.lv === "warn");
  return { issue, use: pick ? t("v_use", { use: t("fl_" + pick.k), why: t(pick.why) }) : "" };
}

export function verdictText(r, t, cjk = false) {
  const v = verdictOf(r, t);
  if (!v.issue) return t("d_" + r.grade);
  return v.issue + (v.use ? (cjk ? "" : " ") + v.use : "");
}
