// Every setting comes from the environment. Secrets are set in Render, never written in the code or sent in chat.
export function loadConfig(env = process.env) {
  const jwtSecret = env.JWT_SECRET || "";
  if (jwtSecret.length < 32) throw new Error("JWT_SECRET must be set to a random string of at least 32 characters.");
  return {
    port: Number(env.PORT) || 3000,
    databaseUrl: env.DATABASE_URL || "",
    jwtSecret,
    allowedOrigins: (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean),
    cloudinaryCloud: (env.CLOUDINARY_CLOUD_NAME || "").trim(),
    adminEmail: (env.ADMIN_EMAIL || "").trim().toLowerCase(),
    adminPassword: env.ADMIN_PASSWORD || "",
    // Optional until the shop is ready for payments and email. Set in Render only.
    paystackSecret: env.PAYSTACK_SECRET_KEY || "",
    resendKey: env.RESEND_API_KEY || "",
    mailFrom: env.MAIL_FROM || "",
    siteUrl: (env.SITE_URL || "").replace(/\/+$/, ""),
  };
}
