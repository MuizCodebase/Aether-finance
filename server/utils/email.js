const env = require("../config/env");

// Email delivery through Brevo (the transactional API, not SMTP).
const BREVO_URL = "https://api.brevo.com/v3/smtp/email";

// The email is a plain, readable card rather than a dark replica of the app:
// some mail clients force a light background, so the text has to survive that.
function verificationHtml(link) {
  return `
  <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;background:#f4f5f7;padding:32px">
    <div style="max-width:460px;margin:0 auto;background:#ffffff;border:1px solid #e3e6ea;border-radius:14px;padding:32px">
      <p style="margin:0 0 20px;font-size:15px;font-weight:600;color:#12151a">Aether Finance</p>
      <p style="margin:0 0 8px;font-size:17px;font-weight:600;color:#12151a">Confirm your email</p>
      <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#4a5158">
        One click and your account is ready. This link is valid for 24 hours.
      </p>
      <a href="${link}" style="display:inline-block;background:#81bba6;color:#12151a;text-decoration:none;font-size:14px;font-weight:600;padding:11px 20px;border-radius:10px">
        Verify my email
      </a>
      <p style="margin:24px 0 0;font-size:12px;line-height:1.6;color:#8a9099">
        If the button does not work, paste this into your browser:<br />
        <span style="color:#4a5158;word-break:break-all">${link}</span>
      </p>
    </div>
  </div>`;
}

// "Aether Finance <hello@example.com>" -> { name, email }; a bare address is fine too.
function parseSender(value) {
  const match = /^\s*(.*?)\s*<\s*(.+?)\s*>\s*$/.exec(value || "");
  if (match) return { name: match[1] || undefined, email: match[2] };
  return { email: (value || "").trim() };
}

// Sends the verification email and reports whether it was actually delivered.
// A failure here must never lose the account, so callers treat it as best-effort.
async function sendVerificationEmail(to, link) {
  if (!env.brevoApiKey) {
    console.log("Verification link (no BREVO_API_KEY set, not emailed):");
    console.log(`   ${link}`);
    return { delivered: false, reason: "no-api-key" };
  }

  const sender = parseSender(env.emailFrom);

  try {
    const response = await fetch(BREVO_URL, {
      method: "POST",
      headers: {
        "api-key": env.brevoApiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to }],
        subject: "Verify your Aether Finance email",
        htmlContent: verificationHtml(link),
      }),
    });

    if (!response.ok) {
      console.error("Brevo rejected the verification email:", await response.text());
      return { delivered: false, reason: "brevo-error" };
    }

    return { delivered: true };
  } catch (error) {
    console.error("Could not reach Brevo:", error.message);
    return { delivered: false, reason: "network-error" };
  }
}

module.exports = { sendVerificationEmail };
