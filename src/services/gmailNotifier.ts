import { cleanString } from '../data/initialData';

export type AccessEmailAction = 'added' | 'removed';
export type AccessEmailRole = 'admin' | 'user';

export interface AccessEmailDraft {
  to: string;
  recipientName: string;
  role: AccessEmailRole;
  action: AccessEmailAction;
  subject: string;
  plainBody: string;
  htmlBody: string;
  mailtoUrl: string;
}

export interface BuildAccessEmailParams {
  recipientEmail: string;
  recipientName?: string;
  role: AccessEmailRole;
  action: AccessEmailAction;
  actorEmail?: string | null;
  portalUrl?: string;
}

export interface SendAccessEmailParams extends BuildAccessEmailParams {
  accessToken: string;
  onUnauthorized?: () => void;
}

function stripHeaderBreaks(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function toBase64Standard(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function toBase64Url(str: string): string {
  return toBase64Standard(str)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function encodeRfc2047Subject(subject: string): string {
  return `=?UTF-8?B?${toBase64Standard(stripHeaderBreaks(subject))}?=`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildAccessEmailContent({
  recipientEmail,
  recipientName,
  role,
  action,
  actorEmail,
  portalUrl,
}: BuildAccessEmailParams): AccessEmailDraft {
  const to = stripHeaderBreaks(cleanString(recipientEmail).toLowerCase());
  const displayName = stripHeaderBreaks(cleanString(recipientName)) || to;
  const roleTitle = role === 'admin' ? 'Admin' : 'User';
  const roleCapabilities =
    role === 'admin'
      ? 'Administrator (Manage archive records, upload/edit metadata, and manage authorized users)'
      : 'User (Search and view scanned archive documents)';
  const appUrl =
    cleanString(portalUrl) ||
    (typeof window !== 'undefined' ? window.location.origin : '');
  const updatedBy =
    stripHeaderBreaks(cleanString(actorEmail)) || 'SPM NIWAS Administrator';

  const subject =
    action === 'added'
      ? `Welcome to SPM NIWAS Digital Archive — ${roleTitle} Access Granted`
      : `SPM NIWAS Digital Archive — ${roleTitle} Access Removed`;

  const plainBody =
    action === 'added'
      ? [
          `Dear ${displayName},`,
          '',
          `You have been granted ${roleTitle} access to the SPM NIWAS Digital Archive (DMS for scanned files) by ${updatedBy}.`,
          '',
          'Login Details:',
          `- Portal URL: ${appUrl}`,
          `- Authorized Google Account: ${to}`,
          `- Assigned Role: ${roleCapabilities}`,
          '- Sign-In Method: Open the Portal URL above and click "Sign in with Google" using your authorized Gmail account.',
          '',
          'Regards,',
          'SPM NIWAS Digital Archive',
        ].join('\n')
      : [
          `Dear ${displayName},`,
          '',
          `Your ${roleTitle} access to the SPM NIWAS Digital Archive (DMS for scanned files) for account ${to} has been removed by ${updatedBy}.`,
          '',
          'You will no longer be able to sign in with this account unless access is granted again. If you think this was done in error, please contact the archive administrator.',
          '',
          'Regards,',
          'SPM NIWAS Digital Archive',
        ].join('\n');

  const htmlBody =
    action === 'added'
      ? `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; max-width: 600px; line-height: 1.55;">
  <h2 style="color: #0f172a; margin-bottom: 12px;">Welcome to SPM NIWAS Digital Archive</h2>
  <p>Dear <strong>${escapeHtml(displayName)}</strong>,</p>
  <p>You have been granted <strong>${escapeHtml(roleTitle)}</strong> access to the <strong>SPM NIWAS Digital Archive</strong> (DMS for scanned files) by ${escapeHtml(updatedBy)}.</p>
  <div style="background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 8px; padding: 14px 16px; margin: 16px 0;">
    <p style="margin: 0 0 8px 0; font-weight: 700; color: #0f172a;">Login Details</p>
    <p style="margin: 4px 0;"><strong>Portal URL:</strong> <a href="${escapeHtml(appUrl)}" style="color: #1d4ed8;">${escapeHtml(appUrl)}</a></p>
    <p style="margin: 4px 0;"><strong>Authorized Google Account:</strong> <code>${escapeHtml(to)}</code></p>
    <p style="margin: 4px 0;"><strong>Assigned Role:</strong> ${escapeHtml(roleCapabilities)}</p>
    <p style="margin: 8px 0 0 0; font-size: 13px; color: #475569;">Open the Portal URL and click <strong>"Sign in with Google"</strong> using this exact Gmail address.</p>
  </div>
  <p style="color: #475569; font-size: 13px;">Regards,<br/>SPM NIWAS Digital Archive</p>
</div>`.trim()
      : `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #1e293b; max-width: 600px; line-height: 1.55;">
  <h2 style="color: #0f172a; margin-bottom: 12px;">SPM NIWAS Digital Archive — Access Removed</h2>
  <p>Dear <strong>${escapeHtml(displayName)}</strong>,</p>
  <p>Your <strong>${escapeHtml(roleTitle)}</strong> access to the <strong>SPM NIWAS Digital Archive</strong> for account <code>${escapeHtml(to)}</code> has been removed by ${escapeHtml(updatedBy)}.</p>
  <p>You will no longer be able to sign in with this account unless access is granted again. If you think this was done in error, please contact the archive administrator.</p>
  <p style="color: #475569; font-size: 13px;">Regards,<br/>SPM NIWAS Digital Archive</p>
</div>`.trim();

  const mailtoUrl = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(plainBody)}`;

  return {
    to,
    recipientName: displayName,
    role,
    action,
    subject,
    plainBody,
    htmlBody,
    mailtoUrl,
  };
}

export async function sendAccessNotificationEmail({
  accessToken,
  onUnauthorized,
  ...draftParams
}: SendAccessEmailParams): Promise<{ ok: boolean; draft: AccessEmailDraft; error?: string }> {
  const draft = buildAccessEmailContent(draftParams);
  if (!draft.to || !accessToken) {
    return {
      ok: false,
      draft,
      error: 'Missing recipient email or Gmail authorization.',
    };
  }

  const boundary = `spmniwas_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const rawMessage = [
    `To: ${draft.to}`,
    `Subject: ${encodeRfc2047Subject(draft.subject)}`,
    'MIME-Version: 1.0',
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    '',
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    toBase64Standard(draft.plainBody),
    '',
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    'Content-Transfer-Encoding: base64',
    '',
    toBase64Standard(draft.htmlBody),
    '',
    `--${boundary}--`,
  ].join('\r\n');

  try {
    const res = await fetch(
      'https://gmail.googleapis.com/gmail/v1/users/me/messages/send',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          raw: toBase64Url(rawMessage),
        }),
      }
    );

    if (res.status === 401) {
      onUnauthorized?.();
      return {
        ok: false,
        draft,
        error: 'Gmail authorization expired. Please reconnect Gmail.',
      };
    }

    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const errJson = (await res.json()) as { error?: { message?: string } };
        if (errJson?.error?.message) detail = errJson.error.message;
      } catch {
        // Ignore parse error
      }
      return { ok: false, draft, error: detail };
    }

    return { ok: true, draft };
  } catch (err) {
    return {
      ok: false,
      draft,
      error: err instanceof Error ? err.message : 'Network error sending Gmail message.',
    };
  }
}
