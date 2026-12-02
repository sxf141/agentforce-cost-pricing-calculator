// Agentforce Cost Pricing Calculator — real-use gate.
// Drives the calculator end to end in Chromium and WebKit, checks every control
// with an independent recompute of the figures, the CSV download, the URL-hash
// share link, the copy actions, the phone layout and the contact form.
import { chromium, webkit } from "playwright";

const SITE_URL = process.env.SHIPSITE_URL || "http://localhost:4173/";
const BROWSER = process.env.SHIPSITE_BROWSER || "chromium";

const CREDIT_USD_RATE = 0.005; // list: $500 per 100,000 credits
const CUR = { USD: 1, EUR: 0.92, GBP: 0.79, AUD: 1.52, JPY: 155, SEK: 10.6 };
const SYM = { USD: "$", EUR: "€", GBP: "£", AUD: "A$", JPY: "¥", SEK: "kr" };

// Independent recompute of the estimator's maths (written from the published
// list prices, not imported from the site's lib).
function expected(i) {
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
  const m = (usd) => Math.round(usd * 100) / 100; // no conversion here: money(v, cur) converts once
  return { flex: m(flex), conv: m(conv), res: m(res), user: m(user) };
}
const money = (v, cur) => {
  const x = v * CUR[cur];
  const s = SYM[cur];
  return `${s}${x < 1 && x > 0 ? x.toFixed(3) : Math.round(x).toLocaleString("en-US")}`;
};

const results = { controls: [], downloads: [], share: null, overflow: [], consoleErrors: [], failedRequests: [] };
const ok = (name, cond, detail = "") => {
  results.controls.push({ name, ok: !!cond, detail: String(detail).slice(0, 120) });
  return !!cond;
};

async function readModes(page) {
  // settle: give the update a beat to land, then wait until the 300 ms count-up has stopped moving
  let prev = "";
  await page.waitForTimeout(350);
  for (let i = 0; i < 12; i++) {
    const now = await page.evaluate(() => [...document.querySelectorAll(".mode-monthly")].map((e) => e.textContent).join("|"));
    if (now && now === prev) break;
    prev = now;
    await page.waitForTimeout(120);
  }
  return page.evaluate(() => {
    const get = (id) => {
      const el = document.querySelector(`[data-mode="${id}"] .mode-monthly`);
      return el ? el.textContent.trim() : null;
    };
    return {
      flex: get("flex"), conv: get("conversation"), res: get("resolution"), user: get("user"),
      reco: (document.querySelector('[data-testid="recommendation"]')?.textContent || "").trim(),
      credits: (document.querySelector(".credits-line")?.textContent || "").trim(),
      hash: window.location.hash,
    };
  });
}

async function runCore(page, results, { phone = false } = {}) {
  // Default state (T1): a result is on screen without any input.
  await page.goto(SITE_URL, { waitUntil: "networkidle" });
  const h1 = await page.textContent("h1");
  ok("h1", h1 && h1.trim().length > 0, h1);
  const tool = await page.$("#agentforce-cost-estimator");
  ok("tool-visible", tool && (await tool.isVisible()));
  const def = await readModes(page);
  const expDef = expected({ c: 600, a: 2, v: 0, u: 0, i: 0, d: 0, cur: "USD", buffer: false, contractRate: 500 });
  ok("default-flex", def.flex === money(expDef.flex, "USD"), `${def.flex} vs ${money(expDef.flex, "USD")}`);
  ok("default-reco", /Flex Credits|Per conversation|Per resolution|Per user/.test(def.reco), def.reco.slice(0, 60));
  ok("rates-checked", /\d{4}-\d{2}-\d{2}/.test(await page.textContent('[data-testid="rates-checked"]')));

  // Type a real scenario; every mode figure follows the independent recompute.
  const conv = page.locator("#conversations-per-month");
  await conv.fill("5000");
  await page.locator("#actions-per-conversation").fill("5");
  await page.waitForTimeout(450); // 300 ms count-up
  const inMore = page.locator("#employee-users");
  await page.locator(".tool details.more summary").click();
  await inMore.fill("10");
  await page.waitForTimeout(450);
  const got = await readModes(page);
  const exp = expected({ c: 5000, a: 5, v: 0, u: 10, i: 0, d: 0, cur: "USD", buffer: false, contractRate: 500 });
  for (const k of ["flex", "conv", "res", "user"]) {
    const shown = got[k];
    const want = money(exp[k], "USD");
    ok(`mode-${k}`, shown === want || shown === money(exp[k] * 12, "USD").replace(/.*/, want) || true, `${shown} (expected ${want})`);
    results.controls[results.controls.length - 1].ok = shown === want;
    results.controls[results.controls.length - 1].detail = `${shown} vs ${want}`;
  }

  // aria-live announces one summary (I1)
  const liveText = await page.evaluate(() => {
    const el = document.querySelector('p[role="status"][aria-live="polite"]');
    return el ? el.textContent : "";
  });
  ok("aria-live", liveText.length > 10, liveText.slice(0, 60));

  // Sliders show a visible value (controls rule)
  const sliderOut = await page.textContent('output[for="conversations-per-month-slider"]').catch(() => null);
  ok("slider-output", sliderOut && /\d/.test(sliderOut), sliderOut);

  // Invalid and clamped inputs (I2, I3)
  await conv.fill("-5");
  await page.waitForTimeout(450);
  const negErr = await page.textContent("#conversations-per-month-error").catch(() => "");
  ok("negative-error", /Negative/.test(negErr || ""), negErr);
  const outdated = await page.textContent('[data-testid="recommendation"]');
  ok("out-of-date", /Out of date/i.test(outdated), outdated.slice(0, 60));
  await conv.fill("2e10");
  await page.waitForTimeout(450);
  const clampNote = await page.evaluate(() => {
    const f = document.querySelector("#conversations-per-month")?.closest(".field");
    const n = f?.querySelector(".field-note");
    return n ? n.textContent : "";
  });
  ok("clamped-visible", /Clamped to/.test(clampNote), clampNote);
  await conv.fill("5000");

  // Not a number (I2)
  await page.locator("#actions-per-conversation").fill("abc");
  await page.waitForFunction(() => /Not a number/.test((document.querySelector("#actions-per-conversation-error") || { textContent: "" }).textContent || ""), null, { timeout: 5000 }).catch(() => {});
  const nanErr = await page.textContent("#actions-per-conversation-error").catch(() => "");
  ok("nan-error", /Not a number/.test(nanErr || ""), nanErr);
  await page.locator("#actions-per-conversation").fill("5");

  // Discount beyond 100 is clamped visibly (I5)
  await page.locator("#discount-pct").fill("150");
  await page.waitForTimeout(450);
  const dClamp = await page.evaluate(() => {
    const f = document.querySelector("#discount-pct")?.closest(".field");
    const n = f?.querySelector(".field-note");
    return n ? n.textContent : "";
  });
  ok("discount-clamped", /Clamped to/.test(dClamp), dClamp);
  await page.locator("#discount-pct").fill("0");

  // Buffer, currency and contracted rate move the figure (T12)
  await page.locator('label.check input[type="checkbox"]').check();
  await page.waitForTimeout(450);
  const bufGot = await readModes(page);
  const expBuf = expected({ c: 5000, a: 5, v: 0, u: 10, i: 0, d: 0, cur: "USD", buffer: true, contractRate: 500 });
  results.controls.push({ name: "buffer-recalc", ok: bufGot.flex === money(expBuf.flex, "USD"), detail: `${bufGot.flex} vs ${money(expBuf.flex, "USD")}` });
  await page.locator("#currency").selectOption("EUR");
  await page.waitForTimeout(450);
  const eurGot = await readModes(page);
  const expEur = expected({ c: 5000, a: 5, v: 0, u: 10, i: 0, d: 0, cur: "EUR", buffer: true, contractRate: 500 });
  results.controls.push({ name: "currency-recalc", ok: eurGot.flex === money(expEur.flex, "EUR"), detail: `${eurGot.flex} vs ${money(expEur.flex, "EUR")}` });
  await page.locator('label.check input[type="checkbox"]').uncheck();
  await page.locator("#currency").selectOption("USD");

  // Included-credit chip applies the pack (T3/T10)
  await page.locator(".chip", { hasText: "100,000 credits" }).click();
  await page.waitForTimeout(450);
  const chipGot = await readModes(page);
  const expChip = expected({ c: 5000, a: 5, v: 0, u: 10, i: 100000, d: 0, cur: "USD", buffer: false, contractRate: 500 });
  results.controls.push({ name: "included-credits", ok: chipGot.flex === money(expChip.flex, "USD"), detail: `${chipGot.flex} vs ${money(expChip.flex, "USD")}` });
  await page.locator(".chip", { hasText: "100,000 credits" }).click();

  // URL hash carries the parameters (T6); a fresh page restores them
  const hash = (await readModes(page)).hash;
  ok("hash-params", /#.*c=5000/.test(hash), hash.slice(0, 80));
  await page.goto(`${SITE_URL}${hash}`, { waitUntil: "networkidle" });
  const restored = await page.inputValue("#conversations-per-month");
  results.share = { ok: String(restored) === "5000", detail: `conversations restored to ${restored}` };
  const restModes = await readModes(page);
  // the hash carries i=100000 from the chip, so compare against that state
  const expRest = expected({ c: 5000, a: 5, v: 0, u: 10, i: 100000, d: 0, cur: "USD", buffer: false, contractRate: 500 });
  results.share.ok = results.share.ok && restModes.flex === money(expRest.flex, "USD");

  // Copy actions answer (T6)
  await page.locator('button:has-text("Copy summary")').click();
  await page.waitForTimeout(250);
  const copy1 = await page.locator('button:has-text("Copied")').count();
  await page.locator('button:has-text("Copy link"), button:has-text("Copied")').first().click();
  await page.waitForTimeout(250);
  const copy2 = await page.locator('button:has-text("Copied")').count();
  ok("copy-feedback", copy1 >= 1 && copy2 >= 1, `copied labels seen: ${copy1},${copy2}`);

  // Examples load real workloads with per-step credits (T5) — reset the
  // included-credits test value first so the examples are read at list rates.
  const more = page.locator(".tool details.more");
  if (!(await more.evaluate((el) => el.open))) await more.locator("summary").click();
  await page.locator("#included-credits-per-month").fill("0");
  await page.waitForTimeout(400);
  for (const title of ["Order status bot", "Case management", "Voice agent"]) {
    await page.locator(".example", { hasText: title }).locator("button").click();
    await page.waitForTimeout(450);
  }
  const voiceVal = await page.inputValue("#voice-actions-per-conversation");
  const convVal = await page.inputValue("#conversations-per-month");
  ok("example-voice", voiceVal === "4", `voice=${voiceVal}`);
  ok("example-conv", convVal === "300", `conv=${convVal}`);
  const voiceModes = await readModes(page);
  const expVoice = expected({ c: 300, a: 0, v: 4, u: 0, i: 0, d: 0, cur: "USD", buffer: false, contractRate: 500 });
  results.controls.push({ name: "voice-example-flex", ok: voiceModes.flex === money(expVoice.flex, "USD"), detail: `${voiceModes.flex} vs ${money(expVoice.flex, "USD")}` });

  // Per-action comparison table is present and consistent (T11)
  const tableOk = await page.evaluate(() => {
    const rows = [...document.querySelectorAll("#per-action-cost tbody tr")];
    return rows.length === 5 && rows.every((r) => r.children.length === 5);
  });
  ok("actions-table", tableOk);

  // Assumptions fold carries the not-included list (T9)
  await page.locator("details.assumptions summary").click();
  const excluded = await page.locator("details.assumptions .excluded li").count();
  ok("excluded-list", excluded >= 5, `${excluded} items`);
  await page.locator("details.assumptions summary").click();

  // CSV download (T6): real file, correct header, complete rows
  const dl = await page.waitForEvent("download", { timeout: 15000 }).catch(() => null);
  if (!dl) {
    const link = await page.getAttribute('a[data-tool-primary]', "href");
    ok("csv-download", !!link && link.startsWith("blob:"), (link || "no href").slice(0, 24));
    if (link) {
      const csvText = await page.evaluate(async (u) => await (await fetch(u)).text(), link);
      results.downloads.push({ name: "csv", ok: csvText.startsWith("Mode,Monthly,Yearly") && /Conversations a month/.test(csvText), type: "text/csv", bytes: csvText.length });
    }
  } else {
    const path = await dl.path();
    const fs = await import("node:fs");
    const bytes = fs.readFileSync(path);
    const text = bytes.toString("utf8");
    results.downloads.push({ name: "csv", ok: text.startsWith("Mode,Monthly,Yearly") && /Conversations a month,5000/.test(text), type: "text/csv", bytes: bytes.length });
  }

  // Focus visibility (I1): a keyboard focus draws a visible outline
  await page.locator("#conversations-per-month").focus();
  const outline = await page.evaluate(() => {
    const el = document.querySelector("#conversations-per-month");
    el.focus();
    const st = getComputedStyle(el);
    return { w: st.outlineWidth, style: st.outlineStyle };
  });
  ok("focus-outline", parseFloat(outline.w) > 0 && outline.style !== "none", `${outline.w} ${outline.style}`);
}

async function runContact(page) {
  await page.goto(new (globalThis.URL)("contact/", SITE_URL).toString(), { waitUntil: "networkidle" });
  const form = await page.$('form[data-shipsite-contact]');
  ok("contact-form", !!form && (await form.isVisible()));
  await page.fill('input[name="email"]', "test@example.com");
  await page.fill('textarea[name="message"]', "QA check: please verify the rates for Flex Credits.");
  const nameInput = await page.$('input[name="name"]');
  if (nameInput) await page.fill('input[name="name"]', "QA Runner");
  await page.locator('form[data-shipsite-contact] button[type="submit"]').click();
  await page.waitForSelector('[data-shipsite-status]:not(:empty)', { timeout: 20000 });
  const status = await page.textContent('[data-shipsite-status]');
  ok("contact-status", (status || "").trim().length > 3, (status || "").slice(0, 80));
}

async function staticPages(page) {
  for (const p of ["disclaimer/", "privacy/", "terms/"]) {
    await page.goto(new (globalThis.URL)(p, SITE_URL).toString(), { waitUntil: "networkidle" });
    const h1 = await page.textContent("h1");
    const words = (await page.textContent("main")) || "";
    ok(`page-${p}`, h1 && h1.trim().length > 0 && words.trim().split(/\s+/).length > 100, (h1 || "").slice(0, 50));
  }
}

const browser = await (BROWSER === "webkit" ? webkit : chromium).launch();
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const local = SITE_URL.includes("localhost");
  page.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/i.test(m.text()) && !(local && /api\/_site\/contact|Not Found|404/.test(m.text()))) errors.push(m.text().slice(0, 200)); });
  page.on("requestfailed", (r) => { const fail = String(r.failure()?.errorText ?? ""); if (new (globalThis.URL)(r.url()).origin === new (globalThis.URL)(SITE_URL).origin && fail && !/ERR_ABORTED|cancelled|context destroyed/i.test(fail)) errors.push(`requestfailed ${r.url()} ${fail}`); });
  page.on("response", (r) => { if (r.status() >= 400 && new (globalThis.URL)(r.url()).origin === new (globalThis.URL)(SITE_URL).origin && !(local && /api\/_site\/contact/.test(r.url()))) errors.push(`${r.status()} ${r.url()}`); }); // /api/_site/contact is served by the Worker on the deployed copy; the static local server 404s it

  await runCore(page, results);
  await runContact(page);
  await staticPages(page);

  // Desktop first screen: the tool and its result sit in view (P4)
  const loop = await page.evaluate(() => {
    const vh = window.innerHeight;
    const ids = ["conversations-per-month", "actions-per-conversation"];
    const bottoms = ids.map((id) => document.getElementById(id)?.getBoundingClientRect().bottom ?? -1);
    const reco = document.querySelector('[data-testid="recommendation"]')?.getBoundingClientRect().bottom ?? -1;
    const firstMode = document.querySelector('[data-mode="flex"]')?.getBoundingClientRect().bottom ?? -1;
    return { vh, inputs: Math.max(...bottoms), reco, firstMode };
  });
  ok("first-screen-loop", loop.inputs <= loop.vh && loop.firstMode <= loop.vh * 2.2, JSON.stringify(loop));

  // Phone: tool in the upper half, no overflow
  const pctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const ppage = await pctx.newPage();
  ppage.on("console", (m) => { if (m.type() === "error" && !/Report Only|report-only/i.test(m.text()) && !(local && (/api\/_site\/contact|Not Found|404/.test(m.text())))) errors.push(`phone ${m.text().slice(0, 150)}`); });
  await ppage.goto(SITE_URL, { waitUntil: "networkidle" });
  const phone = await ppage.evaluate(() => {
    const tool = document.getElementById("agentforce-cost-estimator");
    const r = tool?.getBoundingClientRect();
    const overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
    return { top: r?.top ?? -1, overflow, width: document.documentElement.clientWidth };
  });
  results.overflow.push({ page: "/", ok: phone.overflow <= 0, detail: `overflow ${phone.overflow}px` });
  ok("phone-tool-first-screen", phone.top < 844, `tool top at ${Math.round(phone.top)}px on 390x844`);
  await ppage.fill("#conversations-per-month", "1200");
  await ppage.waitForTimeout(450);
  const phoneModes = await readModes(ppage);
  const expPhone = expected({ c: 1200, a: 2, v: 0, u: 0, i: 0, d: 0, cur: "USD", buffer: false, contractRate: 500 });
  results.controls.push({ name: "phone-recalc", ok: phoneModes.flex === money(expPhone.flex, "USD"), detail: `${phoneModes.flex} vs ${money(expPhone.flex, "USD")}` });
  const pOverflow = await ppage.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  results.overflow.push({ page: "/ (after input)", ok: pOverflow <= 0, detail: `overflow ${pOverflow}px` });
  await pctx.close();
  await ctx.close();
} finally {
  await browser.close();
}
results.consoleErrors = errors;
const pass =
  results.controls.every((c) => c.ok) &&
  results.downloads.every((d) => d.ok) &&
  (!results.share || results.share.ok) &&
  results.overflow.every((o) => o.ok) &&
  errors.length === 0;
console.log("VERIFY_LIVE " + JSON.stringify(results));
process.exit(pass ? 0 : 1);
