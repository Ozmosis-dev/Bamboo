/** Application notification via Resend's plain HTTP API (no SDK dependency).
 *
 * Sending is best-effort: the application is already persisted in Supabase
 * before this runs, so a missing key or a provider hiccup must never fail the
 * submission. Requires RESEND_API_KEY; sender/recipient overridable via env. */

const TO = process.env.APPLICATION_TO_EMAIL ?? "bamboo@bambooonmarket.com";
const FROM =
  process.env.APPLICATION_FROM_EMAIL ??
  "Bamboo on Market <applications@mail.bambooonmarket.com>";

export async function sendApplicationEmail(application: {
  name: string;
  email: string;
  phone: string;
  locationSlug: string;
  resume?: { filename: string; content: Buffer } | null;
}): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;

  const { name, email, phone, locationSlug, resume } = application;
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: FROM,
        to: [TO],
        reply_to: email,
        subject: `Job application — ${name}`,
        html: `
          <h2 style="margin:0 0 12px">New job application</h2>
          <table style="font:14px/1.6 sans-serif">
            <tr><td style="padding-right:16px;color:#777">Name</td><td>${esc(name)}</td></tr>
            <tr><td style="padding-right:16px;color:#777">Email</td><td>${esc(email)}</td></tr>
            <tr><td style="padding-right:16px;color:#777">Phone</td><td>${esc(phone)}</td></tr>
            <tr><td style="padding-right:16px;color:#777">Location</td><td>${esc(locationSlug)}</td></tr>
          </table>
          <p style="font:13px sans-serif;color:#777">${
            resume
              ? "Résumé attached. Reply to this email to reach the applicant directly."
              : "No résumé attached. Reply to this email to reach the applicant directly."
          }</p>`,
        ...(resume
          ? {
              attachments: [
                {
                  filename: resume.filename,
                  content: resume.content.toString("base64"),
                },
              ],
            }
          : {}),
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
