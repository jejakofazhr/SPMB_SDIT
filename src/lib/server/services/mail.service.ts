import { Resend } from 'resend';
import { MAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { PUBLIC_APP_URL } from '$app/env/public';
import { STATUS_REGISTRY } from '#lib/config/status-registry';
import type { RegistrationStatus } from '#lib/types/database.types';

export interface StatusMailParams {
  to: string;
  studentName: string;
  registrationNumber: string;
  schoolName: string;
  newStatus: RegistrationStatus;
  note?: string | null;
}

export interface MailSendResult {
  sent: boolean;
  skipped?: boolean;
  error?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isMailConfigured(): boolean {
  if (!RESEND_API_KEY) return false;
  return !RESEND_API_KEY.includes('xxxx') && !RESEND_API_KEY.includes('your-');
}

export async function sendSpmbStatusEmail(params: StatusMailParams): Promise<MailSendResult> {
  if (!isMailConfigured() || !RESEND_API_KEY) {
    return { sent: false, skipped: true };
  }

  const statusMeta = STATUS_REGISTRY[params.newStatus];
  const portalUrl = `${(PUBLIC_APP_URL || 'http://localhost:5173').replace(/\/+$/, '')}/portal`;
  const fromAddress = MAIL_FROM || `${params.schoolName} <onboarding@resend.dev>`;

  const safeSchool = escapeHtml(params.schoolName);
  const safeStudent = escapeHtml(params.studentName);
  const safeRegNo = escapeHtml(params.registrationNumber);
  const safeStatus = escapeHtml(statusMeta.label);
  const safeNote = params.note ? escapeHtml(params.note) : '';

  const subject = `[SPMB ${params.registrationNumber}] Status Pendaftaran: ${statusMeta.label}`;
  const html = `
    <div style="font-family: 'Segoe UI', Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f1d17;">
      <div style="background: #0a362c; color: #ffffff; padding: 24px; border-radius: 12px 12px 0 0;">
        <p style="margin: 0; font-size: 11px; letter-spacing: 1px; text-transform: uppercase; color: #fcd34d;">
          Notifikasi Resmi SPMB
        </p>
        <h1 style="margin: 6px 0 0; font-size: 20px;">${safeSchool}</h1>
      </div>
      <div style="border: 1px solid #dce5e0; border-top: 0; padding: 24px; border-radius: 0 0 12px 12px; background: #ffffff;">
        <p style="margin-top: 0;">Assalamualaikum Wr. Wb.,</p>
        <p>Status pendaftaran calon peserta didik <strong>${safeStudent}</strong> (${safeRegNo}) telah diperbarui oleh panitia SPMB menjadi:</p>
        <p style="display: inline-block; padding: 8px 14px; border-radius: 999px; background: #ecfdf5; border: 1px solid #a7f3d0; color: #065f46; font-weight: 700;">
          ${safeStatus}
        </p>
        ${
          safeNote
            ? `<div style="margin: 16px 0; padding: 14px; border-radius: 8px; background: #fffbeb; border: 1px solid #fde68a; color: #78350f;">
                <strong>Catatan Panitia:</strong><br/>${safeNote}
              </div>`
            : ''
        }
        <p style="margin: 20px 0;">
          <a href="${portalUrl}" style="display: inline-block; background: #047857; color: #ffffff; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-weight: 600;">
            Buka Portal SPMB
          </a>
        </p>
        <p style="font-size: 12px; color: #52635b; margin-bottom: 0;">
          Email ini dikirim otomatis oleh sistem SPMB ${safeSchool}.
        </p>
      </div>
    </div>
  `;

  try {
    const resend = new Resend(RESEND_API_KEY);
    const { error } = await resend.emails.send({
      from: fromAddress,
      to: params.to,
      subject,
      html
    });
    if (error) {
      return { sent: false, error: error.message };
    }
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : 'Gagal mengirim email notifikasi.'
    };
  }
}

export async function sendCorrectionEmail(
  to: string, action: 'open' | 'cancel', idempotencyKey: string
): Promise<MailSendResult> {
  if (!isMailConfigured() || !RESEND_API_KEY) return { sent: false, skipped: true };
  const subject = action === 'open'
    ? 'SPMB · Panitia meminta koreksi pendaftaran'
    : 'SPMB · Panitia membatalkan permintaan koreksi';
  const portal = (PUBLIC_APP_URL || 'http://localhost:5173').replace(/\/+$/, '') + '/portal';
  try {
    const { error } = await new Resend(RESEND_API_KEY).emails.send({
      from: MAIL_FROM || 'Panitia SPMB <onboarding@resend.dev>',
      to, subject,
      text: subject + '. Silakan masuk ke portal untuk melihat rinciannya. ' + portal
    }, { idempotencyKey });
    return { sent: !error };
  } catch {
    return { sent: false };
  }
}
