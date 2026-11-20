// GET /api/me: who is logged in, plus the server's clock (the jam uses it to keep phones in time)
import { json, publicUser, isAdmin, where } from "../_lib/auth.js";
import { canSeeDashboard } from "../_lib/admins.js";

// "near": roughly where the request comes from (Cloudflare, city level), so the sky behind the page is the visitor's
// own sky without asking for location. Only sent back to the visitor, never stored.
const NAME_GAP_MS = 12 * 3600 * 1000;
const nextChange = (row) => (row?.name_changed_at ? new Date(Date.parse(row.name_changed_at) + NAME_GAP_MS).toISOString() : null);

export async function onRequestGet({ data, request, env }) {
  const w = where(request);
  const near = w.lat != null && w.lon != null ? { lat: w.lat, lon: w.lon, label: w.city || w.country || "near you", timezone: w.timezone } : null;
  const row = isAdmin(data.user) ? null : await env.DB.prepare("SELECT name_changed_at FROM users WHERE id = ?").bind(data.user.id).first();
  return json({ user: { ...publicUser(data.user), admin: isAdmin(data.user), dashboard: await canSeeDashboard(env, data.user), hasName: isAdmin(data.user) || !!data.user.name, nextNameChange: nextChange({ ...row }) }, now: Date.now(), near });
}

// POST /api/me (form or JSON): {name}. A name is required for every account; older accounts without one add it here.
// A name can be changed at most once every 12 hours (filling in a missing name does not count).
export async function onRequestPost({ data, request, env }) {
  if (isAdmin(data.user)) return json({ error: "The team login has no name." }, 403);
  const body = (request.headers.get("content-type") || "").includes("json") ? await request.json() : Object.fromEntries(await request.formData());
  const name = String(body.name || "").trim().slice(0, 60);
  if (!name) return json({ error: "Please add your name." }, 400);
  const row = await env.DB.prepare("SELECT name, name_changed_at FROM users WHERE id = ?").bind(data.user.id).first();
  if (row?.name === name) return json({ ok: true, name, nextChange: nextChange(row) });
  if (row?.name) {
    const next = nextChange(row);
    if (next && Date.parse(next) > Date.now()) return json({ error: "You can change your name once every 12 hours.", nextChange: next }, 429);
  }
  const t = new Date().toISOString();
  await env.DB.prepare("UPDATE users SET name = ?1, name_changed_at = ?2 WHERE id = ?3").bind(name, row?.name ? t : null, data.user.id).run();
  return json({ ok: true, name, nextChange: row?.name ? new Date(Date.parse(t) + NAME_GAP_MS).toISOString() : null });
}
