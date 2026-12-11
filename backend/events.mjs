// Visitor events: POST /api/_site/events — the page's measurement kit reports
// each key event here at the moment it happens (page_view, task_start,
// task_complete, export…), and each one is kept as one row in D1 (DB), table
// shipsite_events. Mirrors backend/contact.mjs: same shape, same header care.
const json = (body, status) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });
// The same name rule the kit's lib/shipsite-events.ts applies to its own events.
const NAME = /^[a-z][a-z0-9_]{1,39}$/;
const HEX = /^[0-9a-f]*$/;

export async function handleEvent(request, env, ctx) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!env.DB) return json({ error: "events_not_connected" }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_request" }, 400); }
  const name = String(body?.name ?? "");
  if (!NAME.test(name)) return json({ error: "invalid_name" }, 400);
  const path = typeof body?.path === "string" && body.path.length > 0 && body.path.length <= 200 ? body.path : "/";
  let props = {};
  if (body?.props && typeof body.props === "object" && !Array.isArray(body.props)) {
    for (const [key, value] of Object.entries(body.props)) {
      if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") props[key.slice(0, 60)] = value;
    }
  }
  const sid = typeof body?.sid === "string" && body.sid.length <= 32 && HEX.test(body.sid) ? body.sid : "";
  const id = "evt_" + [...crypto.getRandomValues(new Uint8Array(8))].map((b) => b.toString(16).padStart(2, "0")).join("");
  try {
    await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, sid, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(id, name, path, JSON.stringify(props).slice(0, 4000), sid, new Date().toISOString())
      .run();
  } catch (error) {
    console.warn(`event-insert-failed: ${error?.message ?? error}`);
    return json({ error: "insert_failed" }, 500);
  }
  return json({ ok: true, id });
}
