// Sending email (only for "forgot your password?").
// Online: Brevo's email API (free plan, 300 emails a day). Two Cloudflare secrets, never in git:
//   BREVO_API_KEY  the API key from brevo.com (SMTP & API → API keys)
//   MAIL_FROM      the sender address you verified in Brevo (Senders), e.g. a Gmail address of the team
// Local testing: set MAIL_DEV_LOG=1 in .dev.vars and the email is printed in the wrangler console instead of sent.
export const mailReady = (env) => env.MAIL_DEV_LOG === "1" || (!!env.BREVO_API_KEY && !!env.MAIL_FROM);

export async function sendMail(env, { to, subject, text, html }) {
  if (env.MAIL_DEV_LOG === "1") { console.log(`[mail to ${to}] ${subject}\n${text}`); return true; }
  if (!env.BREVO_API_KEY || !env.MAIL_FROM) return false;
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": env.BREVO_API_KEY, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: { name: "Chroma", email: env.MAIL_FROM }, to: [{ email: to }], subject, textContent: text, htmlContent: html }),
  });
  if (!r.ok) console.log(`mail failed: ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.ok;
}
