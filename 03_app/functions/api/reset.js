// GET  /api/reset?t=<secret>  -> {ok, username}: is this reset link still valid?
// POST /api/reset (form): "t" = the secret from the emailed link, "password" (8+), "again" (the same).
// Saves the new password (PBKDF2 hash), uses the link up (it works once), and logs the person in.
import { json, hashPassword, makeSession, sessionCookie, now } from "../_lib/auth.js";
import { sha256 } from "./forgot.js";

async function findLink(env, secret) {
  if (!/^[0-9a-f]{64}$/.test(String(secret || ""))) return null;
  return env.DB.prepare(
    `SELECT r.token_hash, r.user_id, u.username FROM password_resets r JOIN users u ON u.id = r.user_id
      WHERE r.token_hash = ? AND r.used_at IS NULL AND r.expires_at > ?`,
  ).bind(await sha256(secret), now()).first();
}

export async function onRequestGet({ request, env }) {
  const link = await findLink(env, new URL(request.url).searchParams.get("t"));
  return json(link ? { ok: true, username: link.username } : { ok: false });
}

export async function onRequestPost({ request, env }) {
  const form = await request.formData();
  const t = String(form.get("t") || "");
  const password = String(form.get("password") || ""), again = String(form.get("again") || "");
  const back = (error) => Response.redirect(new URL(`/reset?t=${encodeURIComponent(t)}&error=${encodeURIComponent(error)}`, request.url), 302);
  const link = await findLink(env, t);
  if (!link) return Response.redirect(new URL("/reset?expired=1", request.url), 302);
  if (password.length < 8) return back("Use a password of at least 8 characters.");
  if (password !== again) return back("The two passwords are not the same.");
  const { hash, salt } = await hashPassword(password);
  const at = now();
  await env.DB.batch([
    env.DB.prepare("UPDATE users SET pass_hash = ?, pass_salt = ? WHERE id = ?").bind(hash, salt, link.user_id),
    env.DB.prepare("UPDATE password_resets SET used_at = ? WHERE user_id = ? AND used_at IS NULL").bind(at, link.user_id),   // every open link of this account
    env.DB.prepare("INSERT INTO logins (id, user_id, identifier, ok, at, country) VALUES (?, ?, ?, 1, ?, NULL)").bind(crypto.randomUUID(), link.user_id, `reset:${link.username}`, at),
  ]);
  const headers = new Headers({ Location: "/" });
  headers.append("Set-Cookie", sessionCookie(await makeSession(env, link.user_id), request));
  return new Response(null, { status: 302, headers });
}
