// Who can have which username, and one account per email.
// - Usernames are unique (also in the database: users.username UNIQUE) and lowercase.
// - The team's own names are reserved: nobody else can make a "bhavini", "akshat"/"aksster" or "bo"/"boderoeck" account
//   (the three real accounts already exist; the team dashboard belongs to them).
// - One account per email. Gmail ignores dots and anything after "+", so a.b+x@gmail.com counts as ab@gmail.com.
// - A taken or reserved username gets suggestions that are free, like Google does.
import { USERNAME } from "./auth.js";

const RESERVED_PARTS = ["bhavini", "akshat", "aksster", "boderoeck", "boderoek"];
const RESERVED_EXACT = new Set(["team", "admin", "administrator", "chroma", "support", "help", "root", "system", "moderator", "official"]);
const BO = /^bo([._\d]|$)/;            // bo, bo_, bo.x, bo1 … (but not "bob" or "boris")

// why a username cannot be used, or null when it can (ignoring whether someone already has it)
export function usernameProblem(u) {
  if (!USERNAME.test(u)) return "Usernames are 3 to 20 letters, numbers, _ or dots.";
  const plain = u.replace(/[._\d]/g, "");
  if (RESERVED_EXACT.has(u) || RESERVED_EXACT.has(plain)) return "That username is reserved. Please choose another.";
  if (RESERVED_PARTS.some((p) => plain.includes(p)) || BO.test(u)) return "That username belongs to the Chroma team. Please choose another.";
  return null;
}

// the same inbox counts once: gmail.com / googlemail.com ignore dots and "+anything"
export function emailKey(email) {
  const [local, domain] = String(email || "").trim().toLowerCase().split("@");
  if (!local || !domain) return String(email || "").toLowerCase();
  if (domain === "gmail.com" || domain === "googlemail.com") return `${local.split("+")[0].replace(/\./g, "")}@gmail.com`;
  return `${local.split("+")[0]}@${domain}`;
}

// is there already an account for this inbox?
export async function emailTaken(env, email) {
  const key = emailKey(email), domain = key.split("@")[1];
  const like = domain === "gmail.com" ? ["%@gmail.com", "%@googlemail.com"] : [`%@${domain}`, `%@${domain}`];
  const { results } = await env.DB.prepare("SELECT email FROM users WHERE email LIKE ?1 OR email LIKE ?2").bind(...like).all();
  return results.some((r) => emailKey(r.email) === key);
}

export async function usernameTaken(env, u) {
  return !!(await env.DB.prepare("SELECT 1 FROM users WHERE username = ?").bind(u).first());
}

// up to 3 free usernames, built from what the person typed and their name (like Google's suggestions)
export async function suggestUsernames(env, wanted, name = "") {
  const clean = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9_.]/g, "");
  const words = String(name || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").split(/\s+/).map(clean).filter(Boolean);
  const base = (clean(wanted).replace(/\d+$/, "") || words.join("") || "chroma").slice(0, 14);
  const year = new Date().getFullYear() % 100;
  const rnd = () => String(Math.floor(10 + Math.random() * 990));
  const ideas = [
    words.length > 1 ? `${words[0]}.${words[words.length - 1]}` : null,
    words.length > 1 ? `${words[0]}_${words[words.length - 1]}` : null,
    `${base}${rnd()}`, `${base}.${year}`, `${base}_${rnd()}`, `the.${base}`, `${base}${rnd()}`, `${base}.music`,
  ].filter(Boolean).map((s) => s.slice(0, 20));
  const out = [];
  for (const s of [...new Set(ideas)]) {
    if (out.length >= 3) break;
    if (usernameProblem(s) || (await usernameTaken(env, s))) continue;
    out.push(s);
  }
  return out;
}
