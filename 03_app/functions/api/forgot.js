// POST /api/forgot (form): "login" = username or email.
// Like Google: if an account matches, Chroma emails it a link to choose a new password (valid 1 hour, works once).
// The answer is always the same ("check your email"), so nobody can find out which emails have an account.
// Needs the team password first (this device), like log-in. At most 3 links per account per hour.
import { teamPassed, now } from "../_lib/auth.js";
import { emailKey } from "../_lib/accounts.js";
import { sendMail, mailReady } from "../_lib/mail.js";

const HOUR = 3600e3;
export const sha256 = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

export async function onRequestPost({ request, env }) {
  const form = await request.formData();
  const back = (q) => Response.redirect(new URL(`/forgot?${q}`, request.url), 302);
  if (!(await teamPassed(env, request, form.get("team")))) return Response.redirect(new URL("/login?team=1", request.url), 302);
  if (!mailReady(env)) return back("nomail=1");
  const login = String(form.get("login") || "").trim().replace(/^@/, "").toLowerCase().slice(0, 120);
  if (!login) return back("sent=1");

  let user = await env.DB.prepare("SELECT id, username, email, name FROM users WHERE username = ?1 OR email = ?1").bind(login).first();
  if (!user && login.includes("@")) {            // the same Gmail inbox typed another way (dots, +tag)
    const key = emailKey(login);
    const { results } = await env.DB.prepare("SELECT id, username, email, name FROM users WHERE email LIKE ?").bind(`%@${key.split("@")[1] === "gmail.com" ? "g%mail.com" : key.split("@")[1]}`).all();
    user = results.find((u) => emailKey(u.email) === key) || null;
  }
  let devLink = null;
  if (user) {
    const recent = await env.DB.prepare("SELECT COUNT(*) AS n FROM password_resets WHERE user_id = ? AND created_at > ?")
      .bind(user.id, new Date(Date.now() - HOUR).toISOString()).first();
    if ((recent?.n ?? 0) < 3) {
      const secret = [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
      await env.DB.prepare("INSERT INTO password_resets (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)")
        .bind(await sha256(secret), user.id, now(), new Date(Date.now() + HOUR).toISOString()).run();
      const link = new URL(`/reset?t=${secret}`, request.url).toString();
      devLink = env.MAIL_DEV_LOG === "1" ? link : null;   // local testing only: the test script reads the link from a header
      const hello = user.name || `@${user.username}`;
      await sendMail(env, {
        to: user.email,
        subject: "Reset your Chroma password",
        text: `Hi ${hello},\n\nSomeone (hopefully you) asked to reset the password of your Chroma account @${user.username}.\nChoose a new password here (the link works once, for 1 hour):\n\n${link}\n\nIf it was not you, ignore this email: your password stays the same.\n\nChroma`,
        html: `<p>Hi ${escapeHtml(hello)},</p><p>Someone (hopefully you) asked to reset the password of your Chroma account <b>@${escapeHtml(user.username)}</b>.</p>
<p><a href="${link}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:#1d1416;color:#fff;text-decoration:none">Choose a new password</a></p>
<p style="color:#666">The link works once, for 1 hour. If it was not you, ignore this email: your password stays the same.</p><p>Chroma</p>`,
      });
    }
  }
  const res = back("sent=1");
  if (!devLink) return res;
  const h = new Headers(res.headers); h.set("x-dev-reset-link", devLink);
  return new Response(null, { status: 302, headers: h });
}
const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
