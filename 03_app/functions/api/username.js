// GET /api/username?u=<wanted>&name=<full name> -> {ok, message, suggestions}
// Used by the sign-up page while you type: is this username free? If not, three free ones to pick from.
import { json, cleanUsername } from "../_lib/auth.js";
import { usernameProblem, usernameTaken, suggestUsernames } from "../_lib/accounts.js";

export async function onRequestGet({ env, request }) {
  const url = new URL(request.url);
  const u = cleanUsername(url.searchParams.get("u"));
  const name = String(url.searchParams.get("name") || "").slice(0, 60);
  const problem = usernameProblem(u) || ((await usernameTaken(env, u)) ? `@${u} is taken.` : null);
  if (!problem) return json({ ok: true, message: `@${u} is free.` });
  return json({ ok: false, message: problem, suggestions: await suggestUsernames(env, u, name) });
}
