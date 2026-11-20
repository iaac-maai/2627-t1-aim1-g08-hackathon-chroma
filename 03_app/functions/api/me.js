// GET /api/me: who is logged in, plus the server's clock (the jam uses it to keep phones in time)
import { json, publicUser, isAdmin, where } from "../_lib/auth.js";
import { canSeeDashboard } from "../_lib/admins.js";

// "near": roughly where the request comes from (Cloudflare, city level), so the sky behind the page is the visitor's
// own sky without asking for location. Only sent back to the visitor, never stored.
export async function onRequestGet({ data, request, env }) {
  const w = where(request);
  const near = w.lat != null && w.lon != null ? { lat: w.lat, lon: w.lon, label: w.city || w.country || "near you", timezone: w.timezone } : null;
  return json({ user: { ...publicUser(data.user), admin: isAdmin(data.user), dashboard: await canSeeDashboard(env, data.user), hasName: isAdmin(data.user) || !!data.user.name }, now: Date.now(), near });
}

// POST /api/me (form or JSON): {name}. A name is required for every account; older accounts without one add it here.
export async function onRequestPost({ data, request, env }) {
  if (isAdmin(data.user)) return json({ error: "The team login has no name." }, 403);
  const body = (request.headers.get("content-type") || "").includes("json") ? await request.json() : Object.fromEntries(await request.formData());
  const name = String(body.name || "").trim().slice(0, 60);
  if (!name) return json({ error: "Please add your name." }, 400);
  await env.DB.prepare("UPDATE users SET name = ? WHERE id = ?").bind(name, data.user.id).run();
  return json({ ok: true, name });
}
