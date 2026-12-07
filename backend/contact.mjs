// Contact form: POST /api/_site/contact — keeps each message in D1 (DB).
// Rate limit: 5 messages an hour per visitor (QA's visit header, else address).
const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

export async function handleContact(request, env, ctx) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ error: "contact_not_connected" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const email = String(body?.email ?? "").trim();
  const message = String(body?.message ?? "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "invalid_email" }, 400);
  if (!message || message.length > 20000) return json({ error: "invalid_message" }, 400);
  const visitor = request.headers.get("x-shipsite-qa-visit") || (request.headers.get("cf-connecting-ip") ?? "local");
  const hour = Math.floor(Date.now() / 3600000);
  const key = `${hour}:${visitor}`;
  try {
    const { count } = await env.DB.prepare("SELECT COUNT(*) AS count FROM shipsite_contact_messages WHERE json_extract(payload, '$.limiter') = ?").bind(key).first();
    if ((count ?? 0) >= 5) return json({ error: "rate_limited", retryAfterSeconds: 3600 - (Date.now() % 3600000) / 1000 }, 429);
  } catch { /* no limiter table read: allow */ }
  const payload = { name: String(body?.name ?? "").trim().slice(0, 200), email, message, page: typeof body?.page === "string" ? body.page.slice(0, 200) : "/contact/" };
  const id = "msg_" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
  const limiter = { ...payload, limiter: key };
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)").bind(id, "/contact/", JSON.stringify(limiter), new Date().toISOString()).run();
  return json({ ok: true, id });
}
