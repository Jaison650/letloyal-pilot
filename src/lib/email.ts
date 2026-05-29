import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host:   process.env.SMTP_HOST ?? 'smtp-relay.brevo.com',
  port:   Number(process.env.SMTP_PORT ?? 587),
  secure: false,
  auth: {
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
  },
});

const FROM = `"${process.env.SMTP_FROM_NAME ?? 'LetLoyal'}" <${process.env.SMTP_FROM ?? 'noreply@letloyal.com'}>`;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'https://pilot.letloyal.com';

// ─── Base email template ──────────────────────────────────────────────────────
function baseTemplate(content: string): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>LetLoyal</title>
  <style>
    body { margin:0; padding:0; background:#f9fafb; font-family: Inter, Arial, sans-serif; }
    .wrapper { max-width:600px; margin:40px auto; background:#fff; border-radius:16px; overflow:hidden; box-shadow:0 4px 24px rgba(0,0,0,0.07); }
    .header  { background:linear-gradient(135deg,#0d9488,#14b8a6); padding:32px 40px; text-align:center; }
    .header h1 { margin:0; color:#fff; font-size:28px; font-weight:800; letter-spacing:-0.5px; }
    .header p  { margin:4px 0 0; color:rgba(255,255,255,0.85); font-size:14px; }
    .body    { padding:40px; color:#1f2937; }
    .body p  { line-height:1.7; margin:0 0 16px; font-size:15px; }
    .btn     { display:inline-block; background:#0d9488; color:#fff !important; text-decoration:none; padding:14px 32px; border-radius:10px; font-weight:700; font-size:15px; margin:8px 0 24px; }
    .divider { border:none; border-top:1px solid #e5e7eb; margin:24px 0; }
    .footer  { padding:24px 40px; background:#f9fafb; text-align:center; color:#9ca3af; font-size:12px; }
    .footer a { color:#0d9488; text-decoration:none; }
    .code    { background:#f0fdfa; border:2px dashed #14b8a6; border-radius:12px; padding:20px; text-align:center; margin:20px 0; }
    .code span { font-size:36px; font-weight:900; color:#0d9488; letter-spacing:8px; }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>LetLoyal</h1>
      <p>Your Local Loyalty Platform</p>
    </div>
    <div class="body">
      ${content}
    </div>
    <div class="footer">
      <p>© ${new Date().getFullYear()} LetLoyal · <a href="${APP_URL}/privacy">Privacy Policy</a> · <a href="${APP_URL}/terms">Terms</a></p>
      <p>You're receiving this because you signed up at <a href="${APP_URL}">letloyal.com</a></p>
    </div>
  </div>
</body>
</html>`;
}

// ─── Merchant: Email verification ─────────────────────────────────────────────
export async function sendMerchantVerificationEmail(opts: {
  to:    string;
  name:  string;
  token: string;
}): Promise<void> {
  const link = `${APP_URL}/merchant/verify-email?token=${opts.token}`;
  await transporter.sendMail({
    from:    FROM,
    to:      opts.to,
    subject: 'Verify your LetLoyal merchant account',
    html:    baseTemplate(`
      <p>Hi <strong>${opts.name}</strong>,</p>
      <p>Thanks for joining LetLoyal! Click the button below to verify your email and activate your merchant account.</p>
      <a href="${link}" class="btn">Verify My Email →</a>
      <hr class="divider"/>
      <p style="font-size:13px;color:#6b7280;">This link expires in 24 hours. If you didn't create an account, ignore this email.</p>
    `),
  });
}

// ─── Merchant: Password reset ─────────────────────────────────────────────────
export async function sendMerchantPasswordResetEmail(opts: {
  to:    string;
  name:  string;
  token: string;
}): Promise<void> {
  const link = `${APP_URL}/merchant/reset-password?token=${opts.token}`;
  await transporter.sendMail({
    from:    FROM,
    to:      opts.to,
    subject: 'Reset your LetLoyal password',
    html:    baseTemplate(`
      <p>Hi <strong>${opts.name}</strong>,</p>
      <p>We received a request to reset your LetLoyal merchant password. Click the button below to set a new password.</p>
      <a href="${link}" class="btn">Reset My Password →</a>
      <hr class="divider"/>
      <p style="font-size:13px;color:#6b7280;">This link expires in 1 hour. If you didn't request this, you can safely ignore this email.</p>
    `),
  });
}

// ─── Customer: Welcome email ──────────────────────────────────────────────────
export async function sendCustomerWelcomeEmail(opts: {
  to:   string;
  name: string;
}): Promise<void> {
  await transporter.sendMail({
    from:    FROM,
    to:      opts.to,
    subject: 'Welcome to LetLoyal! 🎉',
    html:    baseTemplate(`
      <p>Hi <strong>${opts.name}</strong>,</p>
      <p>Welcome to LetLoyal — the smart way to earn rewards at your favourite local shops!</p>
      <p>Start earning points by scanning the QR code at any LetLoyal store. Your rewards will appear on your dashboard automatically.</p>
      <a href="${APP_URL}/dashboard" class="btn">Go to My Dashboard →</a>
      <hr class="divider"/>
      <p style="font-size:13px;color:#6b7280;">No app download needed — LetLoyal works right in your browser.</p>
    `),
  });
}

// ─── Customer: Password reset ─────────────────────────────────────────────────
export async function sendCustomerPasswordResetEmail(opts: {
  to:    string;
  name:  string;
  token: string;
}): Promise<void> {
  const link = `${APP_URL}/auth/reset-password?token=${opts.token}`;
  await transporter.sendMail({
    from:    FROM,
    to:      opts.to,
    subject: 'Reset your LetLoyal password',
    html:    baseTemplate(`
      <p>Hi <strong>${opts.name}</strong>,</p>
      <p>We received a request to reset your LetLoyal account password.</p>
      <a href="${link}" class="btn">Reset My Password →</a>
      <hr class="divider"/>
      <p style="font-size:13px;color:#6b7280;">This link expires in 1 hour. If you didn't request this, ignore this email.</p>
    `),
  });
}

// ─── Merchant: Broadcast to customer ─────────────────────────────────────────
export async function sendBroadcastEmail(opts: {
  to:           string;
  customerName: string;
  merchantName: string;
  subject:      string;
  message:      string;
  unsubLink?:   string;
}): Promise<void> {
  await transporter.sendMail({
    from:    FROM,
    to:      opts.to,
    subject: `${opts.merchantName}: ${opts.subject}`,
    html:    baseTemplate(`
      <p>Hi <strong>${opts.customerName}</strong>,</p>
      <p>You have a message from <strong>${opts.merchantName}</strong>:</p>
      <div style="background:#f0fdfa;border-left:4px solid #0d9488;padding:16px 20px;border-radius:8px;margin:16px 0;">
        <p style="margin:0;">${opts.message.replace(/\n/g, '<br/>')}</p>
      </div>
      <a href="${APP_URL}/dashboard" class="btn">View My Rewards →</a>
      ${opts.unsubLink ? `<p style="font-size:12px;color:#9ca3af;margin-top:16px;"><a href="${opts.unsubLink}" style="color:#9ca3af;">Unsubscribe from store messages</a></p>` : ''}
    `),
  });
}

// ─── Admin: New merchant registered ──────────────────────────────────────────
export async function sendAdminNewMerchantAlert(opts: {
  merchantEmail: string;
  merchantName:  string;
}): Promise<void> {
  const adminEmail = 'admin@letloyal.com';
  await transporter.sendMail({
    from:    FROM,
    to:      adminEmail,
    subject: `New merchant registered: ${opts.merchantName}`,
    html:    baseTemplate(`
      <p>A new merchant has registered on LetLoyal:</p>
      <p><strong>Name:</strong> ${opts.merchantName}<br/>
      <strong>Email:</strong> ${opts.merchantEmail}</p>
      <a href="${APP_URL}/admin/merchants" class="btn">View in Admin Panel →</a>
    `),
  });
}
