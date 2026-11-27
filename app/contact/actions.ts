'use server';

import { Resend } from 'resend';

export type ContactState =
  | { status: 'idle' }
  | { status: 'success'; waText: string }
  | { status: 'error'; message: string };

function emailList(value: string | undefined, fallback: string[]) {
  const list = (value ?? '').split(',').map((v) => v.trim()).filter(Boolean);
  return list.length ? list : fallback;
}

// Primary inbox plus a Gmail backup, so an enquiry still arrives if one mailbox filters it.
// Both accept comma-separated lists in the env vars.
const CONTACT_TO = Array.from(
  new Set([
    ...emailList(process.env.CONTACT_TO_EMAIL, ['martin@jortin.co.ke']),
    ...emailList(process.env.CONTACT_BACKUP_EMAIL, ['jortinlimited@gmail.com']),
  ]),
);
const CONTACT_FROM = process.env.CONTACT_FROM_EMAIL || 'Jortin Website <website@jortin.co.ke>';

const LIMITS = {
  full_name: 120,
  organization: 160,
  phone: 40,
  email: 200,
  service_needed: 120,
  location: 200,
  more: 5000,
} as const;

type Field = keyof typeof LIMITS;

function field(data: FormData, name: Field) {
  const value = data.get(name);
  return typeof value === 'string' ? value.trim().slice(0, LIMITS[name]) : '';
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+()\d\s-]{7,}$/;

export async function sendQuoteRequest(_prev: ContactState, data: FormData): Promise<ContactState> {
  // Honeypot: real visitors never see or fill this field.
  const honeypot = data.get('website');
  if (typeof honeypot === 'string' && honeypot.trim() !== '') {
    return { status: 'success', waText: '' };
  }

  // Bots tend to submit instantly; humans take a few seconds.
  const startedAt = Number(data.get('started_at'));
  if (Number.isFinite(startedAt) && startedAt > 0 && Date.now() - startedAt < 2500) {
    return { status: 'error', message: 'That was quick. Please check your details and try again.' };
  }

  const values = {
    fullName: field(data, 'full_name'),
    organization: field(data, 'organization'),
    phone: field(data, 'phone'),
    email: field(data, 'email'),
    service: field(data, 'service_needed'),
    location: field(data, 'location'),
    more: field(data, 'more'),
  };

  if (!values.fullName || !values.phone || !values.email || !values.service || !values.location) {
    return { status: 'error', message: 'Please fill in all required fields.' };
  }
  if (!EMAIL_RE.test(values.email)) {
    return { status: 'error', message: 'Please enter a valid email address.' };
  }
  if (!PHONE_RE.test(values.phone)) {
    return { status: 'error', message: 'Please enter a valid phone number.' };
  }
  if (data.get('consent') !== 'on') {
    return { status: 'error', message: 'Please agree to be contacted about this enquiry.' };
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('[contact] RESEND_API_KEY is not set');
    return {
      status: 'error',
      message: 'We could not send your request right now. Please call or WhatsApp us on 0722 902 688.',
    };
  }

  const rows: [string, string][] = [
    ['Name', values.fullName],
    ['Organisation', values.organization || '—'],
    ['Phone', values.phone],
    ['Email', values.email],
    ['Service needed', values.service],
    ['Project location', values.location],
  ];

  const text = [
    'New quote request from jortin.co.ke',
    '',
    ...rows.map(([k, v]) => `${k}: ${v}`),
    '',
    'More information:',
    values.more || '—',
  ].join('\n');

  const html = `
    <div style="font-family:Arial,Helvetica,sans-serif;color:#0f172a;max-width:640px">
      <h2 style="color:#0b1f3b;margin:0 0 4px">New quote request</h2>
      <p style="margin:0 0 16px;color:#64748b;font-size:13px">Sent from the contact form on jortin.co.ke</p>
      <table cellpadding="8" cellspacing="0" style="border-collapse:collapse;width:100%;font-size:14px">
        ${rows
          .map(
            ([k, v]) =>
              `<tr><td style="border-bottom:1px solid #e2e8f0;font-weight:bold;width:160px;vertical-align:top">${escapeHtml(k)}</td><td style="border-bottom:1px solid #e2e8f0">${escapeHtml(v)}</td></tr>`,
          )
          .join('')}
      </table>
      <h3 style="color:#0b1f3b;margin:20px 0 6px;font-size:15px">More information</h3>
      <p style="white-space:pre-wrap;margin:0;font-size:14px;line-height:1.5">${escapeHtml(values.more || '—')}</p>
      <p style="margin-top:24px;font-size:12px;color:#64748b">Reply to this email to respond to ${escapeHtml(values.fullName)} directly.</p>
    </div>`;

  try {
    const resend = new Resend(apiKey);
    const { data: sent, error } = await resend.emails.send({
      from: CONTACT_FROM,
      to: CONTACT_TO,
      replyTo: values.email,
      subject: `Quote request: ${values.service} – ${values.fullName}`,
      html,
      text,
    });
    if (error) {
      console.error('[contact] Resend error', error);
      return {
        status: 'error',
        message: 'We could not send your request right now. Please try again or call 0722 902 688.',
      };
    }
    console.info('[contact] Sent via Resend', { id: sent?.id, to: CONTACT_TO });
  } catch (err) {
    console.error('[contact] Failed to send', err);
    return {
      status: 'error',
      message: 'We could not send your request right now. Please try again or call 0722 902 688.',
    };
  }

  const waText = `Hello Jortin Limited, I submitted a quote request on your website:
- Name: ${values.fullName}${values.organization ? ` (${values.organization})` : ''}
- Service: ${values.service}
- Location: ${values.location}
- Phone: ${values.phone}
- Email: ${values.email}${values.more ? `\n- More information: ${values.more}` : ''}`;

  return { status: 'success', waText };
}
