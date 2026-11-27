// GET /api/username?u=<wanted>&name=<full name> -> {ok, message, suggestions}
// Used by the sign-up page while you type: is this username free? If not, three free ones to pick from.
// Only for a device that already gave the team password (so outsiders cannot list our usernames).
import { json, cleanUsername, teamRemembered } from "../_lib/auth.js";
import { usernameProblem, usernameTaken, suggestUsernames } from "../_lib/accounts.js";

export async function onRequestGet({ env, request }) {
  if (!(await teamRemembered(env, request))) return json({ error: "Team password first." }, 403);
  const url = new URL(request.url);
  const u = cleanUsername(url.searchParams.get("u"));
  const name = String(url.searchParams.get("name") || "").slice(0, 60);
  const problem = usernameProblem(u) || ((await usernameTaken(env, u)) ? `@${u} is taken.` : null);
  if (!problem) return json({ ok: true, message: `@${u} is free.` });
  return json({ ok: false, message: problem, suggestions: await suggestUsernames(env, u, name) });
}
