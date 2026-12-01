/**
 * Invite email delivery — Resend when RESEND_API_KEY is configured.
 * Unconfigured → returns { sent: false } honestly; the caller surfaces
 * the shareable token/link instead of pretending mail went out.
 */

export async function sendInviteEmail(to: string, orgName: string, role: string, acceptUrl: string): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.MAIL_FROM || 'Consul <invites@consul.creova.ai>';
  if (!apiKey) return { sent: false };

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: [to],
        subject: `You've been invited to ${orgName} on Consul`,
        text: `You've been invited to join ${orgName} on Consul as ${role}.\n\nAccept: ${acceptUrl}\n\nThis link expires in 7 days. If you weren't expecting this, ignore it.`,
      }),
    });
    if (!res.ok) return { sent: false, error: `Resend ${res.status}: ${(await res.text()).slice(0, 200)}` };
    return { sent: true };
  } catch (err: any) {
    return { sent: false, error: err.message };
  }
}
