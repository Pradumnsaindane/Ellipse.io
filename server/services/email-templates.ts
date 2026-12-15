export interface EmailContent {
  subject: string
  html: string
  text: string
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

/** Subjects are headers; collapse newlines so a name cannot inject one. */
function singleLine(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').slice(0, 180)
}

function money(cents: number, currency: string): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(Math.round(cents) / 100)
  } catch {
    return `$${Math.round(cents / 100).toLocaleString('en-US')}`
  }
}

function shell(
  title: string,
  body: string,
  cta: { label: string; url: string },
  footer = 'You are receiving this because you have an Ellipse account.',
): string {
  return `<!doctype html>
<html>
  <body style="margin:0;padding:32px;background:#f6f5f1;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#111">
    <div style="max-width:560px;margin:0 auto;background:#fff;border:1px solid #e7e4dc;border-radius:20px;padding:32px">
      <div style="font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#777;margin-bottom:24px">Ellipse</div>
      <h1 style="font-size:24px;line-height:1.25;margin:0 0 16px">${escapeHtml(title)}</h1>
      ${body}
      <a href="${escapeHtml(cta.url)}" style="display:inline-block;margin-top:28px;background:#111;color:#fff;text-decoration:none;padding:12px 20px;border-radius:999px;font-size:14px">${escapeHtml(cta.label)}</a>
      <p style="margin:28px 0 0;font-size:12px;color:#8a8a8a">${escapeHtml(footer)}</p>
    </div>
  </body>
</html>`
}

export function welcomeEmail(input: { name: string; dashboardUrl: string }): EmailContent {
  return {
    subject: 'Welcome to Ellipse',
    text: `Welcome to Ellipse, ${input.name}. Your email is verified. Publish your startup, share your story, and meet the people who can help you build it: ${input.dashboardUrl}`,
    html: shell(
      `Welcome to Ellipse, ${input.name}`,
      `<p style="font-size:15px;line-height:1.6;color:#444">Your email is verified. Publish your startup, share your story, and meet the people who can help you build it.</p>
       <p style="font-size:15px;line-height:1.6;color:#444">Your first step: add a startup profile and publish it to Explore.</p>`,
      { label: 'Open dashboard', url: input.dashboardUrl },
    ),
  }
}

export function verificationEmail(input: {
  name: string
  verifyUrl: string
}): EmailContent {
  return {
    subject: 'Verify your email for Ellipse',
    text: `Welcome to Ellipse, ${input.name}. Confirm your email address to publish startups, back founders, and offer help: ${input.verifyUrl}\n\nThis link expires in 24 hours. If you did not create an account, you can ignore this email.`,
    html: shell(
      `Welcome to Ellipse, ${input.name}`,
      `<p style="font-size:15px;line-height:1.6;color:#444">One quick step: confirm your email address. Verification unlocks publishing a startup, funding commitments, and help requests.</p>
       <p style="font-size:15px;line-height:1.6;color:#444">This link expires in 24 hours. If you did not create an account, you can ignore this email.</p>`,
      { label: 'Verify email', url: input.verifyUrl },
      'You are receiving this because someone created an Ellipse account with this address.',
    ),
  }
}

export function passwordResetEmail(input: { name: string; resetUrl: string }): EmailContent {
  return {
    subject: 'Reset your Ellipse password',
    text: `Hi ${input.name}, use this link to choose a new password: ${input.resetUrl}\n\nThis link expires in 30 minutes and can be used once. If you did not request a reset, ignore this email; your password has not changed.`,
    html: shell(
      'Reset your password',
      `<p style="font-size:15px;line-height:1.6;color:#444">Hi ${escapeHtml(input.name)}, we received a request to reset your Ellipse password.</p>
       <p style="font-size:15px;line-height:1.6;color:#444">This link expires in 30 minutes and can be used once. If you did not request it, ignore this email; your password has not changed.</p>`,
      { label: 'Choose a new password', url: input.resetUrl },
      'For your security, this link only works once and expires quickly.',
    ),
  }
}

export function passwordChangedEmail(input: { name: string; loginUrl: string }): EmailContent {
  return {
    subject: 'Your Ellipse password was changed',
    text: `Hi ${input.name}, your Ellipse password was changed and every existing session was signed out. If this was not you, reset your password immediately: ${input.loginUrl}`,
    html: shell(
      'Your password was changed',
      `<p style="font-size:15px;line-height:1.6;color:#444">Hi ${escapeHtml(input.name)}, your password was changed and every existing session was signed out.</p>
       <p style="font-size:15px;line-height:1.6;color:#444">If this was not you, reset your password immediately and contact support.</p>`,
      { label: 'Sign in', url: input.loginUrl },
      'This is a security notification for your Ellipse account.',
    ),
  }
}

export function fundingReceivedEmail(input: {
  founderName: string
  startupName: string
  investorName: string
  amountCents: number
  currency: string
  message: string | null
  dashboardUrl: string
}): EmailContent {
  const amount = money(input.amountCents, input.currency)
  const note = input.message
    ? `<blockquote style="margin:20px 0;padding:14px 18px;border-left:3px solid #111;background:#f6f5f1;color:#444;font-size:14px">${escapeHtml(input.message)}</blockquote>`
    : ''
  return {
    subject: `${singleLine(input.investorName)} committed ${amount} to ${singleLine(input.startupName)}`,
    text: `${input.investorName} committed ${amount} to ${input.startupName}.${input.message ? `\n\n"${input.message}"` : ''}\n\n${input.dashboardUrl}`,
    html: shell(
      `${input.investorName} backed ${input.startupName}`,
      `<p style="font-size:15px;line-height:1.6;color:#444">Hi ${escapeHtml(input.founderName)}, a new commitment of <strong>${escapeHtml(amount)}</strong> was recorded for ${escapeHtml(input.startupName)}.</p>
       ${note}`,
      { label: 'Open dashboard', url: input.dashboardUrl },
    ),
  }
}

export function helpRequestEmail(input: {
  founderName: string
  startupName: string
  requesterName: string
  kind: string
  message: string
  contactEmail: string
  dashboardUrl: string
}): EmailContent {
  return {
    subject: `${singleLine(input.requesterName)} offered ${singleLine(input.kind)} help to ${singleLine(input.startupName)}`,
    text: `${input.requesterName} offered ${input.kind} help to ${input.startupName}.\n\n${input.message}\n\nReply to: ${input.contactEmail}\n\n${input.dashboardUrl}`,
    html: shell(
      `New ${input.kind} offer for ${input.startupName}`,
      `<p style="font-size:15px;line-height:1.6;color:#444">Hi ${escapeHtml(input.founderName)}, ${escapeHtml(input.requesterName)} sent an offer of help.</p>
       <blockquote style="margin:20px 0;padding:14px 18px;border-left:3px solid #111;background:#f6f5f1;color:#444;font-size:14px">${escapeHtml(input.message)}</blockquote>
       <p style="font-size:14px;color:#444">Reply directly: <a href="mailto:${escapeHtml(input.contactEmail)}">${escapeHtml(input.contactEmail)}</a></p>`,
      { label: 'Open dashboard', url: input.dashboardUrl },
    ),
  }
}
