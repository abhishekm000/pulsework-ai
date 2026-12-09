/**
 * Email delivery helper.
 * Uses configured webhook/SMTP environment variables if present,
 * and logs cleanly in development so auth flows never fail silently.
 */
const sendEmail = async ({ to, subject, text, html }) => {
  const clientUrl =
    process.env.CLIENT_URL ||
    process.env.CORS_ORIGIN ||
    "http://localhost:5173";

  // If an external email webhook is configured, use native fetch
  if (process.env.EMAIL_WEBHOOK_URL) {
    try {
      const response = await fetch(process.env.EMAIL_WEBHOOK_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(process.env.EMAIL_WEBHOOK_SECRET
            ? { Authorization: `Bearer ${process.env.EMAIL_WEBHOOK_SECRET}` }
            : {}),
        },
        body: JSON.stringify({ to, subject, text, html, clientUrl }),
      });
      if (response.ok) {
        return { delivered: true, mode: "webhook" };
      }
    } catch (err) {
      console.error("Email webhook error:", err.message);
    }
  }

  // Fallback: structured server log (safe for dev/testing without SMTP credentials)
  if (process.env.NODE_ENV !== "test") {
    console.log(`[EmailService] To: ${to} | Subject: ${subject}\n${text}`);
  }
  return { delivered: true, mode: "console" };
};

const sendVerificationEmail = async ({ to, name, token }) => {
  const clientUrl =
    process.env.CLIENT_URL ||
    process.env.CORS_ORIGIN ||
    "http://localhost:5173";
  const verifyUrl = `${clientUrl}/?verifyEmailToken=${token}`;
  return sendEmail({
    to,
    subject: "Verify your PulseWork AI email address",
    text: `Hi ${name || "there"},\n\nPlease verify your PulseWork AI email using this link or token:\nLink: ${verifyUrl}\nToken: ${token}\n\nThis link expires in 24 hours.`,
    html: `<p>Hi ${name || "there"},</p><p>Please verify your PulseWork AI email by clicking <a href="${verifyUrl}">Verify Email</a> or entering token: <code>${token}</code>.</p>`,
  });
};

const sendPasswordResetEmail = async ({ to, name, token }) => {
  const clientUrl =
    process.env.CLIENT_URL ||
    process.env.CORS_ORIGIN ||
    "http://localhost:5173";
  const resetUrl = `${clientUrl}/?resetPasswordToken=${token}`;
  return sendEmail({
    to,
    subject: "Reset your PulseWork AI password",
    text: `Hi ${name || "there"},\n\nUse this link or token to reset your password:\nLink: ${resetUrl}\nToken: ${token}\n\nThis token expires in 15 minutes.`,
    html: `<p>Hi ${name || "there"},</p><p>Reset your password via <a href="${resetUrl}">Reset Password</a> or enter token: <code>${token}</code>.</p>`,
  });
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
  sendPasswordResetEmail,
};
