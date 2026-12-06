// Agentforce cost estimator: pure functions, no DOM, nothing uploaded.
// Prices are Salesforce's published list prices as the approved copy records
// them (content/home.json rate-log). When a source disagrees with Salesforce's
// pricing page, that page wins; RATE_CHECKED_AT is the date the copy was checked.
export const RATE_CHECKED_AT = "2026-12-01";

export const CREDIT_USD = 0.005; // $500 per 100,000 Flex Credits
export const CREDITS_STANDARD = 20;
export const CREDITS_VOICE = 30;
export const PRICE_PER_CONVERSATION = 2; // USD, list
export const PRICE_PER_RESOLUTION = 2; // USD, list
export const EMPLOYEE_ADDON_USD = 150; // Separate unmetered add-on, per employee per month
export const PRICE_PER_USER = 5; // USD per user licence a month

export type CurrencyCode = "USD" | "EUR" | "GBP" | "AUD" | "JPY" | "SEK";
export const BUFFER_PCT = 15;

/** Units of one USD. Approximate, fixed for the estimate; stated on the page. */
export const CURRENCIES: Record<CurrencyCode, { rate: number; label: string; symbol: string; pack: number; conv: number }> = {
  USD: { rate: 1, label: "US dollar", symbol: "$", pack: 500, conv: 2 },
  EUR: { rate: 0.92, label: "Euro", symbol: "€", pack: 500, conv: 2 },
  GBP: { rate: 0.79, label: "British pound", symbol: "£", pack: 500, conv: 2 },
  AUD: { rate: 1.52, label: "Australian dollar", symbol: "A$", pack: 500, conv: 2 },
  JPY: { rate: 155, label: "Japanese yen", symbol: "¥", pack: 500, conv: 2 },
  SEK: { rate: 10.6, label: "Swedish krona", symbol: "kr", pack: 500, conv: 2 },
};


export type ModeId = "flex" | "conversation" | "resolution" | "user";

export const MODES: { id: ModeId; label: string }[] = [
  { id: "flex", label: "Flex Credits" },
  { id: "conversation", label: "Per conversation" },
  { id: "resolution", label: "Per resolution" },
  { id: "user", label: "Per user license" },
];

export const MAX_INPUT = 1_000_000_000;
export const DEFAULTS = {
  conversations: 600,
  actions: 2,
  voice: 0,
  users: 0,
  includedCredits: 0,
  currency: "USD" as CurrencyCode,
  buffer: false,
  discount: 0,
  contractRate: 500,
};

export type Parsed = { value: number; valid: boolean; error: string | null; clampedTo: number | null };

/** "5,000", "1.5M", "20k", "300" → a number. Negative is invalid; huge is clamped, never silent. */
export function parseField(raw: string): Parsed {
  const t = String(raw ?? "").trim();
  if (t === "") return { value: 0, valid: true, error: null, clampedTo: null };
  const m = /^(-?)([\d,]*\.?\d+)\s*([kKmM]?)$/.exec(t);
  const sci = /^\d+(\.\d+)?e\d+$/i.exec(t);
  if (sci) {
    const n = parseFloat(t);
    return n > MAX_INPUT ? { value: MAX_INPUT, valid: true, error: null, clampedTo: MAX_INPUT } : { value: n, valid: true, error: null, clampedTo: null };
  }
  if (!m) return { value: 0, valid: false, error: "Not a number. Type digits like 5,000 or 1.5M.", clampedTo: null };
  if (m[1]) return { value: 0, valid: false, error: "Negative numbers are not valid. Enter zero or more.", clampedTo: null };
  let n = parseFloat(m[2].replace(/,/g, ""));
  if (m[3]) n *= m[3].toLowerCase() === "k" ? 1e3 : 1e6;
  if (n > MAX_INPUT) return { value: MAX_INPUT, valid: true, error: null, clampedTo: MAX_INPUT };
  return { value: n, valid: true, error: null, clampedTo: null };
}

export type ToolInput = {
  conversations: number;
  actions: number;
  voice: number;
  users: number;
  includedCredits: number;
  currency: CurrencyCode;
  buffer: boolean;
  /** 0–100 */
  discount: number;
  /** USD paid per 100,000 Flex Credits; list is 500. */
  contractRate: number;
};

export type ModeRow = {
  id: ModeId;
  monthly: number;
  yearly: number;
  detail: string;
  /** Cost of one unit under this mode, as a visitor compares per conversation and per resolution. */
  unit: string;
  unused: string;
  overage: string;
  /** What one unit costs in this mode, for the unit-cost line. */
  unitCost: string;
  /** How the figure was reached, for the provenance mark. */
  basis: "calculated" | "modelled";
};

export type Estimate = {
  ok: boolean;
  baseCredits: number;
  bufferCredits: number;
  credits: number;
  includedApplied: number;
  billable: number;
  flexUsd: number;
  discountUsd: number;
  modes: ModeRow[];
  cheapest: ModeId | null;
  recommend: { id: ModeId; premise: string } | null;
  currency: CurrencyCode;
};

export function clampDiscount(d: number): number {
  if (!Number.isFinite(d)) return 0;
  return Math.min(100, Math.max(0, d));
}

/** Billable credits = conversations × (actions × 20 + voice × 30) × (1 + buffer%) − included, never below 0. */
export function creditsFor(i: Pick<ToolInput, "conversations" | "actions" | "voice" | "buffer" | "includedCredits">) {
  const base = i.conversations * (i.actions * CREDITS_STANDARD + i.voice * CREDITS_VOICE);
  const withBuffer = i.buffer ? base * (1 + BUFFER_PCT / 100) : base;
  const applied = Math.min(withBuffer, Math.max(0, i.includedCredits));
  return { baseCredits: Math.round(base), bufferCredits: Math.round(withBuffer - base), credits: Math.round(withBuffer), includedApplied: Math.round(applied), billable: Math.round(Math.max(0, withBuffer - applied)) };
}

/** Money already converted to the selected currency, with enough decimals
 *  that the arithmetic line multiplies out to the headline figure. */
function moneyPrec(usd: number, currency: CurrencyCode): string {
  const v = usd * CURRENCIES[currency].rate;
  const sym = CURRENCIES[currency].symbol;
  const s = v === 0 ? "0" : v < 1 ? v.toFixed(4) : (Math.round(v * 100) / 100).toLocaleString("en-US", { maximumFractionDigits: 2 });
  return `${sym}${s}`;
}

export function estimate(i: ToolInput): Estimate {
  const c = creditsFor(i);
  const d = clampDiscount(i.discount) / 100;
  const creditUsd = (Number.isFinite(i.contractRate) ? i.contractRate : 500) / 100000;
  const listFlex = c.billable * creditUsd;
  const flexUsd = listFlex * (1 - d);
  const conv = i.conversations * PRICE_PER_CONVERSATION * (1 - d);
  const resolutions = Math.round(i.conversations * 0.8); // modelled: 4 in 5 conversations end in a resolution
  const res = resolutions * PRICE_PER_RESOLUTION * (1 - d);
  const user = flexUsd + i.users * PRICE_PER_USER;
  const cur = i.currency;
  const spend = (usd: number) => (usd * CURRENCIES[cur].rate);
  const m = (n: number) => Math.round(n * 100) / 100;
  const per = (usd: number, n: number) => (n > 0 ? moneyPrec(usd / n, cur) : moneyPrec(0, cur));
  const unit: Record<ModeId, string> = { flex: `${per(flexUsd, i.conversations)} a conversation`, conversation: `${moneyPrec(PRICE_PER_CONVERSATION * (1 - d), cur)} a conversation`, resolution: `${per(res, resolutions)} a resolution`, user: `${per(user, i.users)} a licensed user` };
  const modes: ModeRow[] = [
    { id: "flex", unit: unit.flex, monthly: m(spend(flexUsd)), yearly: m(spend(flexUsd * 12)), unused: c.billable === 0 ? "All included credits cover this usage" : "Leftover credits expire when the subscription term ends", overage: "Charged at your contracted rate on the next invoice", basis: "calculated", unitCost: `${moneyPrec(creditUsd, cur)} a credit, ${moneyPrec(creditUsd * CREDITS_STANDARD, cur)} an action`, detail: `${fmtInt(c.billable)} billable credits × ${moneyPrec(creditUsd, cur)} per credit` },
    { id: "conversation", unit: unit.conversation, monthly: m(spend(conv)), yearly: m(spend(conv * 12)), unused: "No pool to forecast: each conversation bills as it happens", overage: "Every conversation bills, long or short", basis: "calculated", unitCost: `${moneyPrec(PRICE_PER_CONVERSATION, cur)} a conversation`, detail: `${fmtInt(i.conversations)} conversations × ${moneyPrec(PRICE_PER_CONVERSATION, cur)}` },
    { id: "resolution", unit: unit.resolution, monthly: m(spend(res)), yearly: m(spend(res * 12)), unused: "Bills closed issues only, so unresolved work costs nothing", overage: "A conversation with several resolutions bills several times", basis: "modelled", unitCost: `${moneyPrec(PRICE_PER_RESOLUTION, cur)} a resolution`, detail: `${fmtInt(resolutions)} resolutions (80% of conversations) × ${moneyPrec(PRICE_PER_RESOLUTION, cur)}` },
    { id: "user", unit: unit.user, monthly: m(spend(user)), yearly: m(spend(user * 12)), unused: "Licenses are paid whether or not an employee uses the agent", overage: "Usage still spends Flex Credits", basis: "calculated", unitCost: `${moneyPrec(PRICE_PER_USER, cur)} a user a month, plus usage`, detail: `${fmtInt(i.users)} user licenses × ${moneyPrec(PRICE_PER_USER, cur)} + ${moneyPrec(flexUsd, cur)} Flex Credits` },
  ];
  // Flex Credits and per-conversation pricing cannot be mixed in one org, so
  // the recommendation picks one of the three buying models, never a blend.
  const ranked = [...modes].sort((a, b) => a.monthly - b.monthly);
  // The recommendation ranks only the three modes priced straight from a list
  // rate (calculated basis). Per resolution is modelled: it depends on how many
  // conversations actually resolve, and it is billed in US dollars on closed
  // cases only, so it is shown in the comparison but never recommended.
  const cheapest = (ranked.find((m) => m.basis === "calculated") ?? ranked[0]).id;
  const prem: Record<ModeId, string> = {
    flex: "Conversations stay short and the volume is steady, so paying per action wastes nothing.",
    conversation: "Conversations run long (many actions each), so one flat price per conversation costs less than paying per action.",
    resolution: "Most conversations end in a resolved case, so paying per resolution costs less than paying per conversation.",
    user: "Every licensed employee runs the agent daily, so licenses plus usage beat paying per conversation.",
  };
  return { ok: true, ...c, flexUsd: m(flexUsd), discountUsd: m(listFlex - flexUsd), modes, cheapest, recommend: { id: cheapest, premise: prem[cheapest] }, currency: i.currency };
}

/** The 5 / 10 / 20 / 50 / 100 actions comparison for the current conversation count. */
export function actionsTable(i: ToolInput) {
  return [5, 10, 20, 50, 100].map((a) => ({ actions: a, ...estimate({ ...i, actions: a, voice: 0 }) }));
}

export const INCLUDED_CREDIT_PACKS: { label: string; credits: number; source: string }[] = [
  { label: "Agentforce 1 Edition, 1 million credits included", credits: 1_000_000, source: "Salesforce pricing page, Agentforce 1 Edition" },
  { label: "Flex Credits pack, 100,000 credits", credits: 100_000, source: "Salesforce pricing page, Flex Credits" },
];

export const OFFICIAL_EXAMPLES: { id: string; title: string; conversations: number; actions: number; voice: number; users: number; steps: { label: string; value: string }[] }[] = [
  { id: "order-status", title: "Order status bot", conversations: 600, actions: 2, voice: 0, users: 0, steps: [
    { label: "Requests a day", value: "20" },
    { label: "Days", value: "30" },
    { label: "Standard actions per request", value: "2" },
    { label: "Credits a month", value: "600 × 2 × 20 = 24,000" },
  ] },
  { id: "case-management", title: "Case management", conversations: 6000, actions: 3, voice: 0, users: 100, steps: [
    { label: "Employees", value: "100" },
    { label: "Cases each a day", value: "3" },
    { label: "Days", value: "20 working days" },
    { label: "Standard actions per case", value: "3" },
    { label: "Credits a month", value: "6,000 × 3 × 20 = 360,000" },
  ] },
  { id: "voice-agent", title: "Voice agent", conversations: 300, actions: 0, voice: 4, users: 0, steps: [
    { label: "Calls a day", value: "10" },
    { label: "Days", value: "30" },
    { label: "Voice actions per call", value: "4" },
    { label: "Credits a month", value: "300 × 4 × 30 = 36,000" },
  ] },
];

export const EXCLUDED_ITEMS = [
  { title: "Data 360", body: "Data storage and zero-copy federation bill separately from Agentforce usage." },
  { title: "Implementation", body: "A partner or Salesforce professional services for setup is quoted per project." },
  { title: "Integrations", body: "MCP servers, middlewares and API call volumes are your own or a vendor's cost." },
  { title: "Phone numbers and telephony", body: "A voice agent needs a telephony provider; per-minute charges are not included." },
  { title: "Taxes", body: "Sales tax, VAT and GST are added on Salesforce's invoice, by region." },
];

export function fmtInt(n: number): string {
  return Math.round(n).toLocaleString("en-US");
}

export function money(usd: number, currency: CurrencyCode): string {
  const v = usd * CURRENCIES[currency].rate;
  const sym = CURRENCIES[currency].symbol;
  return `${sym}${v < 1 && v > 0 ? v.toFixed(3) : Math.round(v).toLocaleString("en-US")}`;
}

/** Same format, but the value is already in the currency's own units (no conversion). */
export function moneyShown(v: number, currency: CurrencyCode): string {
  const sym = CURRENCIES[currency].symbol;
  return `${sym}${v < 1 && v > 0 ? v.toFixed(3) : Math.round(v).toLocaleString("en-US")}`;
}

export function csv(e: Estimate, i: ToolInput): string {
  const head = ["Mode", "Monthly", "Yearly", "Basis", "How it is worked out"];
  const body = e.modes.map((r) => [MODES.find((x) => x.id === r.id)?.label, r.monthly, r.yearly, r.basis === "calculated" ? "Calculated" : "Modelled", `"${r.detail.replace(/"/g, "'")}"`]);
  return [head, ...body].map((r) => r.join(",")).join("\n") + `\n,,,,\nInput,,,\nConversations a month,${i.conversations}\nStandard actions per conversation,${i.actions}\nVoice actions per conversation,${i.voice}\nUser licenses,${i.users}\nIncluded credits,${i.includedCredits}\nBuffer,${i.buffer ? "15%" : "off"}\nDiscount,${clampDiscount(i.discount)}%\nContracted rate per 100,000 credits (USD),${i.contractRate}\nCurrency,${i.currency}\nRates checked,${RATE_CHECKED_AT}\n`;
}

/** Same bytes as csv(); the page names it "toCsv". */
export function toCsv(e: Estimate, i: ToolInput): string {
  return csv(e, i);
}

/** Plain lines for "Copy summary". */
export function summaryLines(e: Estimate, i: ToolInput): string[] {
  if (!e.ok) return [];
  const cur = i.currency;
  const out = [
    `Agentforce cost estimate: ${i.conversations.toLocaleString("en-US")} conversations a month, ${i.actions} actions each${i.voice ? `, ${i.voice} voice actions` : ""}`,
  ];
  for (const m of e.modes) out.push(`${modeName(m)}: ${moneyShown(m.monthly, cur)} a month, ${moneyShown(m.yearly, cur)} a year`);
  out.push(e.recommend ? `${e.recommend.premise}` : "", `Credits used: ${fmtInt(e.credits)}; billable after included credits: ${fmtInt(e.billable)}`, `List prices only, before any negotiated discount, tax or add-ons. Checked ${RATE_CHECKED_AT}.`);
  return out.filter(Boolean);
}

function modeName(m: ModeRow): string { return m.id; }
