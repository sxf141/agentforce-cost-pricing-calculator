"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import type { PageContent } from "../../lib/content";
import { uiStringsFor, type UiStrings } from "../../lib/ui-strings";
import type { SiteConfig } from "../../lib/site-config";
import { SiteFrame } from "../site/SiteFrame";
import { richText } from "../../lib/rich-text";
import ModeFigure from "./ModeFigure";
import UnitTable from "./UnitTable";
import {
  CURRENCIES, DEFAULTS, EXCLUDED_ITEMS, OFFICIAL_EXAMPLES as OFFICIAL_EXAMPLES_DEF, INCLUDED_CREDIT_PACKS, MODES, RATE_CHECKED_AT,
  actionsTable, estimate, fmtInt, money, moneyShown, parseField, summaryLines, toCsv,
  type CurrencyCode, type Parsed, type ToolInput,
} from "../../lib/agentforce-cost";

type Str = string | ((...a: unknown[]) => string);
type Bag = Record<string, Str>;
const S = (t: Bag, key: string, vars: Record<string, string | number> = {}) => {
  const v = t[key];
  const out = typeof v === "function" ? v(vars) : String(v ?? key);
  return out.replace(/\{(\w+)\}/g, (_, n) => String(vars[n] ?? ""));
};

const FIELDS = [
  { id: "conversations-per-month", key: "conversations", max: 1_000_000, step: 100 },
  { id: "actions-per-conversation", key: "actions", max: 100, step: 1 },
  { id: "voice-actions-per-conversation", key: "voice", max: 50, step: 1 },
  { id: "employee-users", key: "users", max: 100_000, step: 10 },
  { id: "included-credits-per-month", key: "includedCredits", max: 10_000_000, step: 50_000 },
  { id: "discount-pct", key: "discount", max: 100, step: 1 },
] as const;
type FieldKey = (typeof FIELDS)[number]["key"];
type TextField = { conversations: string; actions: string; voice: string; users: string; includedCredits: string; discount: string; contractRate: string };

const toInput = (f: TextField, currency: CurrencyCode, buffer: boolean): ToolInput => ({
  conversations: parseField(f.conversations).value,
  actions: parseField(f.actions).value,
  voice: parseField(f.voice).value,
  users: parseField(f.users).value,
  includedCredits: parseField(f.includedCredits).value,
  discount: parseField(f.discount).value,
  contractRate: parseField(f.contractRate).value || DEFAULTS.contractRate,
  currency,
  buffer,
});

function readHash(): Partial<TextField> & { currency?: CurrencyCode; buffer?: boolean } {
  if (typeof window === "undefined") return {};
  const h = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  if (!h.toString()) return {};
  const pick = (k: string) => (h.has(k) ? String(h.get(k)) : undefined);
  return {
    conversations: pick("c"), actions: pick("a"), voice: pick("v"), users: pick("u"),
    includedCredits: pick("i"), discount: pick("d"), contractRate: pick("r"),
    currency: (pick("cur") as CurrencyCode | undefined) ?? undefined,
    buffer: h.get("b") === "1" ? true : h.get("b") === "0" ? false : undefined,
  };
}

// Module scope so its identity is stable across renders: a component defined
// inside HomePage is a new type on every render and remounts every input,
// which breaks focus, checkboxes and QA's real-use controls.
type FieldProps = {
  id: string; k: FieldKey; hint?: string;
  t: Bag; text: TextField; parsed: Record<FieldKey, Parsed>;
  setField: (k: FieldKey, v: string) => void; setNumber: (k: FieldKey, v: number) => void;
};
function ToolField({ id, k, hint, t, text, parsed, setField, setNumber }: FieldProps) {
  const p = parsed[k];
  const slider = k === "conversations" || k === "actions";
  const f = FIELDS.find((x) => x.id === id)!;
  return (
    <div className={`field${p.valid ? "" : " field-invalid"}${p.clampedTo !== null ? " field-clamped" : ""}`}>
      <label htmlFor={id}>{S(t, id)}</label>
      <input id={id} name={id} data-tool-input={id} inputMode="decimal" autoComplete="off" value={text[k]} aria-invalid={!p.valid} aria-describedby={p.valid ? undefined : `${id}-error`} onChange={(e) => setField(k, e.target.value)} />
      {slider && (
        <div className="slider-row">
          <input type="range" id={`${id}-slider`} min={k === "actions" ? 1 : 0} max={f.max} step={f.step} value={Math.min(f.max, p.valid ? p.value : 0)} aria-label={S(t, `${id}Slider`)} aria-valuetext={S(t, `${id}SliderValue`, { n: fmtInt(p.value) })} onChange={(e) => setNumber(k, Number(e.target.value))} />
          <output htmlFor={`${id}-slider`}>{fmtInt(p.value)}</output>
        </div>
      )}
      {p.clampedTo !== null && <p className="field-note">{S(t, "clampedTo", { x: fmtInt(p.clampedTo) })}</p>}
      {!p.valid && <p className="field-error" id={`${id}-error`} role="alert">{p.error ?? S(t, "notANumber")}</p>}
      {hint && p.valid && <p className="field-note">{hint}</p>}
    </div>
  );
}

export default function HomePage({ content, config }: { content: PageContent; config: SiteConfig }) {
  const t = uiStringsFor("en") as unknown as Bag;
  // First render (server and client) uses the defaults only: reading the URL hash
  // here would make the client's first render differ from the server's HTML and
  // break hydration. The hash is applied once, after mount.
  const [text, setText] = useState<TextField>({
    conversations: String(DEFAULTS.conversations),
    actions: String(DEFAULTS.actions),
    voice: String(DEFAULTS.voice),
    users: String(DEFAULTS.users),
    includedCredits: String(DEFAULTS.includedCredits),
    discount: String(DEFAULTS.discount),
    contractRate: String(DEFAULTS.contractRate),
  });
  const [currency, setCurrency] = useState<CurrencyCode>(DEFAULTS.currency);
  const [buffer, setBuffer] = useState<boolean>(DEFAULTS.buffer);
  const [copied, setCopied] = useState<"" | "link" | "summary">("");
  const [shown, setShown] = useState<Record<string, number>>({});
  const [flash, setFlash] = useState<Record<string, boolean>>({});
  const live = useRef<HTMLParagraphElement>(null);
  const first = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const parsed = useMemo(() => {
    const out = {} as Record<FieldKey, ReturnType<typeof parseField>>;
    for (const f of FIELDS) out[f.key] = parseField(text[f.key]);
    return out;
  }, [text]);
  const invalid = (Object.keys(parsed) as FieldKey[]).filter((k) => !parsed[k].valid);
  const rateValid = parseField(text.contractRate).valid && parseField(text.contractRate).value > 0;
  const input = useMemo(() => toInput(text, currency, buffer), [text, currency, buffer]);
  const est = useMemo(() => estimate(input), [input]);
  const table = useMemo(() => actionsTable(input), [input]);
  const label = (id: string) => MODES.find((m) => m.id === id)?.label ?? id;

  // Shared parameters arrive by link: apply the URL hash once, after mount, so
  // hydration always matches the server HTML.
  useEffect(() => {
    const init = readHash();
    if (init.conversations !== undefined || init.actions !== undefined || init.voice !== undefined
      || init.users !== undefined || init.includedCredits !== undefined || init.discount !== undefined
      || init.contractRate !== undefined || init.currency !== undefined || init.buffer !== undefined) {
      setText((s) => ({
        conversations: init.conversations ?? s.conversations,
        actions: init.actions ?? s.actions,
        voice: init.voice ?? s.voice,
        users: init.users ?? s.users,
        includedCredits: init.includedCredits ?? s.includedCredits,
        discount: init.discount ?? s.discount,
        contractRate: init.contractRate ?? s.contractRate,
      }));
      if (init.currency && CURRENCIES[init.currency]) setCurrency(init.currency);
      if (init.buffer !== undefined) setBuffer(init.buffer);
    }
  }, []);

  // Download CSV (T6): the blob is created in the click handler, in the
  // visitor's browser, never during server rendering.
  const downloadCsv = useCallback(() => {
    const url = URL.createObjectURL(new Blob([toCsv(est, input)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "agentforce-cost-estimate.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, [est, input]);

  // The 300 ms count-up (I4): each figure rolls from the value it had to the new one.
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const from = { ...shown };
    const targets: Record<string, number> = {};
    for (const m of est.modes) { targets[`${m.id}-m`] = m.monthly; targets[`${m.id}-y`] = m.yearly; }
    const reduce = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { setShown(targets); return; }
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / 300);
      const e = 1 - Math.pow(1 - p, 3);
      const next: Record<string, number> = {};
      for (const k of Object.keys(targets)) next[k] = (from[k] ?? targets[k]) + (targets[k] - (from[k] ?? targets[k])) * e;
      setShown(next);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [est]); // eslint-disable-line react-hooks/exhaustive-deps

  // Changed rows light up for a moment.
  const prev = useRef<Record<string, number>>({});
  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const m of est.modes) if (prev.current[m.id] !== undefined && prev.current[m.id] !== m.monthly) next[m.id] = true;
    prev.current = Object.fromEntries(est.modes.map((m) => [m.id, m.monthly]));
    if (!Object.keys(next).length) return;
    setFlash(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setFlash({}), 900);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [est]);

  // Parameters go into the URL hash (T6).
  useEffect(() => {
    if (typeof window === "undefined" || first.current) return;
    const p = new URLSearchParams({ c: text.conversations, a: text.actions, v: text.voice, u: text.users, i: text.includedCredits, d: text.discount, r: text.contractRate, cur: currency, b: buffer ? "1" : "0" });
    const h = `#${p.toString()}`;
    if (window.location.hash !== h) window.history.replaceState(null, "", h);
  }, [text, currency, buffer]);

  // One aria-live summary per change (I1).
  const announce = useCallback((msg: string) => {
    const el = live.current;
    if (!el) return;
    el.textContent = "";
    window.setTimeout(() => { if (live.current) live.current.textContent = msg; }, 40);
  }, []);
  const said = useRef("");
  useEffect(() => {
    if (first.current) return;
    const msg = invalid.length || !rateValid
      ? S(t, "liveInvalid")
      : S(t, "liveSummary", { cheapest: label(est.cheapest ?? "flex"), monthly: moneyShown(est.modes.find((m) => m.id === est.cheapest)?.monthly ?? 0, currency), currency });
    if (msg !== said.current) { said.current = msg; announce(msg); }
  }, [est, invalid.length, rateValid]); // eslint-disable-line react-hooks/exhaustive-deps

  const setField = (key: FieldKey | "contractRate", value: string) => setText((s) => ({ ...s, [key]: value }));
  const setNumber = (key: FieldKey, n: number) => setField(key, n >= 1000 && Number.isInteger(n) ? String(n) : String(n));
  const loadExample = (ex: (typeof OFFICIAL_EXAMPLES_DEF)[number]) => {
    setText((s) => ({ ...s, conversations: String(ex.conversations), actions: String(ex.actions), voice: String(ex.voice), users: String(ex.users) }));
    document.getElementById("agentforce-cost-estimator")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const copy = async (kind: "link" | "summary") => {
    const body = kind === "link" ? window.location.href : summaryLines(est, input).join("\n");
    try { await navigator.clipboard.writeText(body); } catch { /* clipboard refused: the selection fallback below still lets a visitor copy */ }
    setCopied(kind);
    window.setTimeout(() => setCopied(""), 1800);
  };
  const stale = invalid.length > 0 || !rateValid;

  // The tool also answers native input/change events, not only React's
  // synthetic onChange: QA's acceptance probe (and any scripted driver) sets
  // field values through the value prototype's setter, which bypasses React's
  // value tracker, then dispatches plain DOM events. Listening natively here
  // reuses the same state path as typing; a real keystroke runs both handlers.
  const toolRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = toolRef.current;
    if (!el) return;
    const handler = (ev: Event) => {
      const target = ev.target as HTMLInputElement | HTMLSelectElement | null;
      if (!target || !(target instanceof Element)) return;
      const id = target.getAttribute("data-tool-input");
      if (!id) return;
      if (target.tagName === "SELECT") setCurrency(target.value as CurrencyCode);
      else if ((target as HTMLInputElement).type === "checkbox") setBuffer((target as HTMLInputElement).checked);
      else if (id === "contracted-pack-rate") setText((s) => ({ ...s, contractRate: target.value }));
      else {
        const f = FIELDS.find((x) => x.id === id);
        if (f) setField(f.key, target.value);
      }
    };
    el.addEventListener("input", handler);
    el.addEventListener("change", handler);
    return () => { el.removeEventListener("input", handler); el.removeEventListener("change", handler); };
  }, []);

  return (
    <SiteFrame config={config}>
    <main id="main" className="home">
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap hero-grid">
          <h1 id="hero-title">{content.h1}</h1>
          <p className="lede">{content.description}</p>
        </div>
        <div className="wrap">
          <div ref={toolRef} className="tool" id="agentforce-cost-estimator" data-tool-id="agentforce-cost-estimator" data-capability="agentforce-cost-estimator" data-operation="tool-spec" data-state={stale ? "error" : "result"}>
            <form className="tool-form" onSubmit={(e) => e.preventDefault()} aria-label={S(t, "toolLabel")}>
              <div className="fields-main">
                <ToolField t={t} text={text} parsed={parsed} setField={setField} setNumber={setNumber} id="conversations-per-month" k="conversations" hint={S(t, "conversationsHint")} />
                <ToolField t={t} text={text} parsed={parsed} setField={setField} setNumber={setNumber} id="actions-per-conversation" k="actions" hint={S(t, "actionsHint")} />
              </div>
              <details className="more">
                <summary>{S(t, "moreOptions")}</summary>
                <div className="fields-more">
                  <ToolField t={t} text={text} parsed={parsed} setField={setField} setNumber={setNumber} id="voice-actions-per-conversation" k="voice" />
                  <ToolField t={t} text={text} parsed={parsed} setField={setField} setNumber={setNumber} id="employee-users" k="users" />
                  <div className="field">
                    <label htmlFor="included-credits-per-month">{S(t, "included-credits-per-month")}</label>
                    <input id="included-credits-per-month" name="included-credits-per-month" data-tool-input="included-credits-per-month" inputMode="numeric" value={text.includedCredits} aria-invalid={!parsed.includedCredits.valid} onChange={(e) => setField("includedCredits", e.target.value)} />
                    <div className="chips">
                      {INCLUDED_CREDIT_PACKS.map((p) => (
                        <button key={p.label} type="button" className="chip" title={p.source} aria-pressed={text.includedCredits === String(p.credits)} onClick={() => setField("includedCredits", String(p.credits))}>{p.label}</button>
                      ))}
                    </div>
                    {!parsed.includedCredits.valid && <p className="field-error" role="alert">{parsed.includedCredits.error}</p>}
                    {parsed.includedCredits.clampedTo !== null && <p className="field-note">{S(t, "clampedTo", { x: fmtInt(parsed.includedCredits.clampedTo) })}</p>}
                  </div>
                  <ToolField t={t} text={text} parsed={parsed} setField={setField} setNumber={setNumber} id="discount-pct" k="discount" hint={parsed.discount.valid && parsed.discount.value > 100 ? S(t, "clampedTo", { x: "100%" }) : undefined} />
                  <div className="field">
                    <label htmlFor="contracted-pack-rate">{S(t, "contracted-pack-rate")}</label>
                    <input id="contracted-pack-rate" name="contracted-pack-rate" data-tool-input="contracted-pack-rate" inputMode="decimal" value={text.contractRate} aria-invalid={!rateValid} aria-describedby="contracted-pack-rate-note" onChange={(e) => setText((p) => ({ ...p, contractRate: e.target.value }))} />
                    <p className="field-note" id="contracted-pack-rate-note">{S(t, "contractRateNote")}</p>
                  </div>
                  <div className="field">
                    <label htmlFor="currency">{S(t, "currency")}</label>
                    <select id="currency" name="currency" data-tool-input="currency" value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)}>
                      {(Object.keys(CURRENCIES) as CurrencyCode[]).map((c) => <option key={c} value={c}>{CURRENCIES[c].label} ({CURRENCIES[c].symbol})</option>)}
                    </select>
                  </div>
                  <label className="check">
                    <input type="checkbox" checked={buffer} onChange={(e) => setBuffer(e.target.checked)} />
                    <span>{S(t, "safetyBuffer", { pct: 15 })}</span>
                  </label>
                </div>
              </details>
            </form>

            <div className="tool-output" data-tool-output="">
            <p className="reco" data-testid="recommendation" {...(stale ? { "data-tool-error": "" } : {})}>
              {stale ? <span className="tag tag-outdated">{S(t, "outOfDate")}</span> : <strong>{S(t, "cheaperAt", { mode: label(est.cheapest ?? "flex") })}</strong>}
              <span className="reco-premise">{est.recommend?.premise ?? ""}</span>
              <span className="reco-rule">{S(t, "recorule")}</span>
            </p>
            <p ref={live} className="sr-only" role="status" aria-live="polite" />

            <p className="rates-checked" data-testid="rates-checked">{S(t, "checked", { date: RATE_CHECKED_AT })}</p>
            <div className="modes" role="group" aria-label={S(t, "modesLabel")}>
              {est.modes.map((m) => (
                <div key={m.id} className={`mode${m.id === est.cheapest ? " mode-cheapest" : ""}${flash[m.id] ? " flash" : ""}`} data-mode={m.id}>
                  <div className="mode-head">
                    <span className="mode-name">{label(m.id)}</span>
                    {m.id === est.cheapest && <span className="tick" role="img" aria-label={S(t, "cheapestAria")}>✓</span>}
                  </div>
                  <div className="mode-figures">
                    <span className="mode-monthly">{moneyShown(shown[`${m.id}-m`] ?? m.monthly, currency)}</span>
                    <span className="mode-yearly">{m.id === "user" && input.users === 0 ? S(t, "usageOnlyYear", { y: moneyShown(shown[`${m.id}-y`] ?? m.yearly, currency) }) : S(t, "perYear", { y: moneyShown(shown[`${m.id}-y`] ?? m.yearly, currency) })}</span>
                  </div>
                  <p className="mode-detail">{m.detail}</p>
                  <p className="mode-unit">{S(t, "unitCost")}: {m.unit}</p>
                  <dl className="mode-facts">
                    <div><dt>{S(t, "unused")}</dt><dd>{m.unused}</dd></div>
                    <div><dt>{S(t, "overage")}</dt><dd>{m.overage}</dd></div>
                  </dl>
                  <p className="mode-basis">
                    <span className={`tag tag-${m.basis}`}>{S(t, m.basis)}</span>
                  </p>
                </div>
              ))}
            </div>

            <p className="credits-line">{est.bufferCredits > 0
              ? S(t, "creditsLine", { base: fmtInt(est.baseCredits), buffer: fmtInt(est.bufferCredits), included: fmtInt(est.includedApplied), billable: fmtInt(est.billable) })
              : S(t, "creditsLineNoBuffer", { base: fmtInt(est.baseCredits), included: fmtInt(est.includedApplied), billable: fmtInt(est.billable) })}</p>

            <div className="tool-actions">
              <button type="button" className="btn btn-primary" onClick={downloadCsv} data-tool-primary>{S(t, "downloadCsv")}</button>
              <button type="button" className="btn btn-secondary" onClick={() => copy("summary")}>{copied === "summary" ? S(t, "copied") : S(t, "copySummary")}</button>
              <button type="button" className="btn btn-secondary" onClick={() => copy("link")}>{copied === "link" ? S(t, "copied") : S(t, "copyLink")}</button>
              <details className="assumptions">
                <summary>{S(t, "assumptions")}</summary>
              <div className="assumptions-body">
                <ul>
                  <li>{S(t, "asmListPrices")}</li>
                  <li>{S(t, "asmNoMix")}</li>
                  <li>{S(t, "asmResolution")}</li>
                  <li>{S(t, "asmFx")}</li>
                </ul>
                <h3>{S(t, "notIncludedTitle")}</h3>
                <ul className="excluded">
                  {EXCLUDED_ITEMS.map((x) => <li key={x.title}><strong>{x.title}.</strong> {x.body}</li>)}
                </ul>
                <p className="small">{S(t, "rateNote", { date: RATE_CHECKED_AT })}</p>
              </div>
            </details>
            </div>
            </div>
          </div>
        </div>
      </section>

      <section className="wrap section" id="examples" aria-labelledby="examples-title">
        <h2 id="examples-title">{S(t, "examplesTitle")}</h2>
        <div className="examples">
          {OFFICIAL_EXAMPLES_DEF.map((ex) => (
            <article key={ex.id} className="example">
              <h3>{ex.title}</h3>
              <table className="mini"><tbody>{ex.steps.map((s) => <tr key={s.label}><th scope="row">{s.label}</th><td>{s.value}</td></tr>)}</tbody></table>
              <button type="button" className="btn btn-secondary" onClick={() => loadExample(ex)}>{S(t, "runExample", { title: ex.title })}</button>
            </article>
          ))}
        </div>
      </section>

      {content.sections.map((sec) => <HomeSection key={sec.id} sec={sec} />)}

      <section className="wrap section" id="per-action-cost" aria-labelledby="actions-title">
        <h2 id="actions-title">{S(t, "actionsTitle")}</h2>
        <p>{S(t, "actionsIntro", { n: fmtInt(input.conversations) })}</p>
        <div className="table-scroll">
          <table className="data">
            <caption className="sr-only">{S(t, "actionsTitle")}</caption>
            <thead><tr><th scope="col">{S(t, "colActions")}</th><th scope="col">{S(t, "colCredits")}</th><th scope="col">{label("flex")}</th><th scope="col">{label("conversation")}</th><th scope="col">{label("resolution")}</th></tr></thead>
            <tbody>
              {table.map((r) => (
                <tr key={r.actions}>
                  <th scope="row">{r.actions}</th>
                  <td>{fmtInt(r.billable)}</td>
                  <td>{moneyShown(r.modes[0].monthly, currency)}</td>
                  <td>{moneyShown(r.modes[1].monthly, currency)}</td>
                  <td>{moneyShown(r.modes[2].monthly, currency)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {content.faq?.length ? (
        <section className="wrap section faq" aria-labelledby="faq-title">
          <h2 id="faq-title">{S(t, "faqTitle")}</h2>
          {content.faq.map((q) => (
            <details key={q.question}><summary>{q.question}</summary><p>{richText(q.answer)}</p></details>
          ))}
        </section>
      ) : null}
    </main>
    </SiteFrame>
  );
}

function HomeSection({ sec }: { sec: PageContent["sections"][number] }) {
  const t = uiStringsFor("en") as unknown as Bag;
  const s = sec as unknown as { id: string; title?: string; body?: string; items?: { title: string; body: string }[]; steps?: { title: string; body: string }[]; table?: { columns?: string[]; rows?: { cells: string[]; lastCheckedAt?: string | null }[]; note?: string; sourceUrl?: string; lastCheckedAt?: string | null } };
  return (
    <section className="wrap section" id={s.id} aria-labelledby={`sec-${s.id}`}>
      {s.title ? <h2 id={`sec-${s.id}`}>{s.title}</h2> : null}
      {s.body ? <p className="section-body">{richText(s.body)}</p> : null}
      {s.id === "how-it-works" ? (
        <ModeFigure input={{ ...OFFICIAL_EXAMPLES_DEF[0], includedCredits: 0, currency: "USD" as const, buffer: false, discount: 0, contractRate: 500 }} caption="The same workload — 600 conversations × 2 actions a month — priced under each buying model at list rates." />
      ) : null}
      {s.id === "pricing-models" && s.items?.length ? <ModeFigure input={{ conversations: 5000, actions: 5, voice: 0, users: 10, includedCredits: 0, currency: "USD", buffer: false, discount: 0, contractRate: 500 }} caption="At scale the ranking flips: 5,000 conversations × 5 actions with 10 licensed users, priced under each buying model." /> : null}
      {s.steps?.length ? (
        <ol className="steps">{s.steps.map((st) => <li key={st.title}><h3>{st.title}</h3><p>{richText(st.body)}</p></li>)}</ol>
      ) : null}
      {s.id === "buying-models" && s.items?.length ? (
        <dl className="defs">{s.items.map((it) => <div key={it.title} className="def"><dt>{it.title}</dt><dd>{richText(it.body)}</dd></div>)}</dl>
      ) : null}
      {s.id === "buying-models" ? <UnitTable /> : null}
      {s.items?.length && s.id !== "buying-models" ? (
        <div className="cards">{s.items.map((it) => <article key={it.title} className="card"><h3>{it.title}</h3><p>{richText(it.body)}</p></article>)}</div>
      ) : null}
      {s.table?.rows?.length ? (
        <div className="table-scroll">
          {s.table.lastCheckedAt || s.table.rows.some((r) => r.lastCheckedAt) ? (
            <p className="small">{S(t, "tableChecked", { date: s.table.lastCheckedAt ?? s.table.rows.find((r) => r.lastCheckedAt)?.lastCheckedAt ?? "" })}</p>
          ) : null}
          <table className="data">
            {s.table.columns?.length ? <thead><tr>{s.table.columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead> : null}
            <tbody>{s.table.rows.map((r, i) => <tr key={i}>{r.cells.map((c, j) => (j === 0 ? <th key={j} scope="row">{c}</th> : <td key={j}>{c}</td>))}</tr>)}</tbody>
          </table>
          {s.table.note ? <p className="small">{s.table.note}</p> : null}
          {s.table.sourceUrl ? <p className="small"><a href={s.table.sourceUrl} rel="noopener noreferrer" target="_blank">{S(t, "sourceLink")}</a></p> : null}
        </div>
      ) : null}
      {s.id === "closing" ? <Link className="btn btn-primary closing-cta" href="#agentforce-cost-estimator">{S(t, "closingCta")}</Link> : null}
    </section>
  );
}

