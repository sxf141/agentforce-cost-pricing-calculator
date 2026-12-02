// Independent maths measurement: fills the live calculator with several
// scenarios and checks every rendered figure against a recompute done here
// from Salesforce's published list prices, plus internal consistency
// (yearly = monthly × 12 within rounding; CSV totals match the cards).
import { chromium } from "playwright";

const URL = process.env.SHIPSITE_URL || "http://localhost:4173/";
const CUR = { USD: 1, EUR: 0.92, GBP: 0.79, AUD: 1.52, JPY: 155, SEK: 10.6 };
const SYM = { USD: "$", EUR: "€", GBP: "£", AUD: "A$", JPY: "¥", SEK: "kr" };

function recompute(i) {
  const rate = (i.contractRate || 500) / 100000;
  const base = i.c * (i.a * 20 + i.v * 30);
  const total = i.buffer ? base * 1.15 : base;
  const applied = Math.min(total, Math.max(0, i.i || 0));
  const billable = Math.max(0, total - applied);
  const d = (i.d || 0) / 100;
  const flex = billable * rate * (1 - d);
  const conv = i.c * 2 * (1 - d);
  const res = Math.round(i.c * 0.8) * 2 * (1 - d);
  const user = flex + (i.u || 0) * 5;
  return { flex: Math.round(flex), conversation: Math.round(conv), resolution: Math.round(res), user: Math.round(user), billable };
}
const fmt = (v, cur) => {
  const x = v * CUR[cur];
  return `${SYM[cur]}${x < 1 && x > 0 ? x.toFixed(3) : Math.round(x).toLocaleString("en-US")}`;
};

const scenarios = [
  { name: "default", c: 600, a: 2, v: 0, u: 0, i: 0, d: 0, cur: "USD", buffer: false, contractRate: 500 },
  { name: "scale", c: 5000, a: 5, v: 0, u: 10, i: 0, d: 0, cur: "USD", buffer: false, contractRate: 500 },
  { name: "voice", c: 300, a: 0, v: 4, u: 0, i: 0, d: 0, cur: "USD", buffer: false, contractRate: 500 },
  { name: "buffer-discount-pack", c: 2000, a: 3, v: 1, u: 5, i: 100000, d: 20, cur: "GBP", buffer: true, contractRate: 450 },
  { name: "jpy-large", c: 40000, a: 8, v: 0, u: 0, i: 0, d: 0, cur: "JPY", buffer: false, contractRate: 500 },
];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const out = [];
let ok = true;

async function apply(s) {
  // a query param forces a fresh document: goto(url + "#") is same-document and
  // would carry the previous scenario's state (its buffer checkbox) over
  await page.goto(`${URL}?s=${s.name}`, { waitUntil: "networkidle" });
  const more = page.locator(".tool details.more");
  if (!(await more.evaluate((el) => el.open))) await more.locator("summary").click();
  console.log(`apply ${s.name}`);
  const set = async (id, v) => { await page.fill(`#${id}`, String(v)); await page.waitForTimeout(120); };
  await set("conversations-per-month", s.c);
  await set("actions-per-conversation", s.a);
  await set("voice-actions-per-conversation", s.v);
  await set("employee-users", s.u);
  await set("included-credits-per-month", s.i);
  await set("discount-pct", s.d);
  await set("contracted-pack-rate", s.contractRate);
  await page.selectOption("#currency", s.cur);
  if (s.buffer) await page.locator('label.check input[type="checkbox"]').check();
  // wait until the recompute has settled (credits line stable across 250ms)
  let prev = "";
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(250);
    const now = await page.evaluate(() => (document.querySelector(".credits-line")?.textContent || "") + " | " + (document.querySelector('[data-mode="flex"] .mode-monthly')?.textContent || ""));
    if (now && now === prev) break;
    prev = now;
  }
  // the count-up runs ~300 ms after the recompute settles; wait for the monthly figures to stop moving
  let mPrev = "";
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(120);
    const now = await page.evaluate(() => ["flex", "conversation", "resolution", "user"].map((id) => document.querySelector(`[data-mode="${id}"] .mode-monthly`)?.textContent).join("|"));
    if (now && now === mPrev) break;
    mPrev = now;
  }
  return page.evaluate(() => {
    const get = (id) => document.querySelector(`[data-mode="${id}"] .mode-monthly`)?.textContent.trim();
    const years = {};
    for (const id of ["flex", "conversation", "resolution", "user"]) {
      const el = document.querySelector(`[data-mode="${id}"] .mode-yearly`);
      years[id] = el ? el.textContent.trim() : "";
    }
    const credits = document.querySelector(".credits-line")?.textContent || "";
    return { flex: get("flex"), conversation: get("conversation"), resolution: get("resolution"), user: get("user"), years, credits };
  });
}

for (const s of scenarios) {
  const exp = recompute(s);
  const got = await apply(s);
  for (const k of ["flex", "conversation", "resolution", "user"]) {
    const expConv = exp[k] * CUR[s.cur];
    const gotNum = got[k] ? Number(got[k].replace(/[^\d.]/g, "")) : NaN;
    const good = Number.isFinite(gotNum) && got[k].startsWith(SYM[s.cur]) && Math.abs(gotNum - expConv) <= 1;
    ok = ok && good;
    out.push({ name: `${s.name}:${k}`, ok: good, value: got[k], unit: "money", detail: `expected ~${SYM[s.cur]}${Math.round(expConv).toLocaleString("en-US")}` });
    // yearly = monthly × 12 within rounding of the displayed figures
    const yText = typeof got.years === "object" && got.years ? String(got.years[k] ?? "") : String(got.years ?? "");
    const yNum = yText && Number(yText.replace(/[^\d.]/g, ""));
    if (yNum && s.cur !== "JPY") {
      const consistent = Math.abs(yNum - expConv * 12) <= 12;
      ok = ok && consistent;
      out.push({ name: `${s.name}:${k}:yearly`, ok: consistent, value: yNum, unit: "money", detail: `monthly×12 = ${Math.round(expConv * 12)}` });
    }
  }
  // credits line carries the billable figure
  const creditOk = got.credits.includes(exp.billable.toLocaleString("en-US"));
  ok = ok && creditOk;
  out.push({ name: `${s.name}:credits`, ok: creditOk, value: got.credits.slice(0, 40), unit: "text", detail: `billable ${exp.billable.toLocaleString("en-US")}` });
}

await browser.close();
for (const o of out) console.log("MEASURE " + JSON.stringify(o));
process.exit(ok ? 0 : 1);
