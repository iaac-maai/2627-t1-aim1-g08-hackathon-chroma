// The team password, once per device.
// GET  /api/team            -> {ok: true/false}: has this device already given the team password?
// POST /api/team (form)     -> "team" = the team password, "next" = /login or /register.
//                              Right: remember this device for 30 days and go on. Wrong: back with ?team=1.
import { json, teamOk, teamRemembered, teamCookie } from "../_lib/auth.js";

const nextPage = (v) => (v === "/register" ? "/register" : "/login");

export async function onRequestGet({ env, request }) {
  return json({ ok: await teamRemembered(env, request) });
}

export async function onRequestPost({ env, request }) {
  const form = await request.formData();
  const next = nextPage(String(form.get("next") || ""));
  if (!teamOk(env, form.get("team"))) {
    await new Promise((r) => setTimeout(r, 400));   // slows down guessing a little
    return Response.redirect(new URL(`${next}?team=1`, request.url), 302);
  }
  const headers = new Headers({ Location: next });
  headers.append("Set-Cookie", await teamCookie(env, request));
  return new Response(null, { status: 302, headers });
}
