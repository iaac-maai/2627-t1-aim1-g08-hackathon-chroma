// POST /api/register (form): the team password, name, email, username, password (8+) are all required; persona is optional.
// Makes the account and logs in straight away. If INVITE_CODE is set (a secret), sign-up needs that code.
import { makeSession, sessionCookie, hashPassword, same, teamOk, teamPassed, teamCookie, cleanUsername, now, where } from "../_lib/auth.js";
import { personaCookie } from "../_lib/persona.js";
import { usernameProblem, usernameTaken, emailTaken } from "../_lib/accounts.js";

export async function onRequestPost({ request, env }) {
  const form = await request.formData();
  const email = String(form.get("email") || "").trim().toLowerCase().slice(0, 120);
  const username = cleanUsername(form.get("username"));
  const name = String(form.get("name") || "").trim().slice(0, 60);
  const password = String(form.get("password") || "");
  const back = (error) => Response.redirect(new URL(`/register?error=${encodeURIComponent(error)}&u=${encodeURIComponent(username)}&e=${encodeURIComponent(email)}&n=${encodeURIComponent(name)}`, request.url), 302);

  if (env.INVITE_CODE && !same(String(form.get("invite") || ""), env.INVITE_CODE)) return back("That invite code is not right.");
  if (!(await teamPassed(env, request, form.get("team")))) { await new Promise((r) => setTimeout(r, 400)); return Response.redirect(new URL("/register?team=1", request.url), 302); }
  if (!name) return back("Please add your name.");
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return back("That email address does not look right.");
  const problem = usernameProblem(username);          // format, and the team's reserved names
  if (problem) return back(problem);
  if (password.length < 8) return back("Use a password of at least 8 characters.");
  if (await usernameTaken(env, username)) return back(`@${username} is taken. Please choose another.`);
  if (await emailTaken(env, email)) return back("There is already an account with that email. Log in instead, or reset your password.");

  const id = crypto.randomUUID(), t = now();
  const { hash, salt } = await hashPassword(password);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO users (id, username, email, name, pass_hash, pass_salt, created_at, last_seen, login_count, country, timezone, area_lat, area_lon) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?, ?)")
      .bind(id, username, email, name, hash, salt, t, t, where(request).country, where(request).timezone, where(request).areaLat, where(request).areaLon),
    env.DB.prepare("INSERT INTO logins (id, user_id, identifier, ok, at, country) VALUES (?, ?, ?, 1, ?, ?)").bind(crypto.randomUUID(), id, username, t, where(request).country),
  ]);
  const headers = new Headers({ Location: "/" });
  headers.append("Set-Cookie", sessionCookie(await makeSession(env, id), request));
  headers.append("Set-Cookie", personaCookie(form.get("persona") || "", request));
  if (teamOk(env, form.get("team"))) headers.append("Set-Cookie", await teamCookie(env, request));   // typed now: remember this device
  return new Response(null, { status: 302, headers });
}
