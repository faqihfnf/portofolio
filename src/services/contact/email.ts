import "server-only";

import { Resend } from "resend";

// ============================================================
// Email notifikasi form kontak (Resend) — dikirim ke pemilik situs.
// Reply-To diisi email pengunjung, jadi cukup tekan "Balas" di Gmail.
// ============================================================

const DEFAULT_FROM = "Form Kontak faqih.id <kontak@faqih.id>";
// Alamat ini memang sudah tampil publik di halaman kontak
const DEFAULT_TO = "faqih.fnf@gmail.com";

// Warna mengikuti token editorial (mode terang), sama dengan email ebook
const COLOR = { bg: "#f4f3ef", card: "#ffffff", text: "#1b1c1e", secondary: "#4a4a46", muted: "#6b6960", border: "#d8d6ce", accent: "#7d6439" };
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export interface ContactMessage {
  name: string;
  email: string;
  subject: string;
  message: string;
}

function renderHtml({ name, email, subject, message }: ContactMessage): string {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:4px 16px 4px 0;color:${COLOR.muted};font-size:12px;text-transform:uppercase;letter-spacing:0.12em;vertical-align:top;white-space:nowrap;">${label}</td><td style="padding:4px 0;color:${COLOR.text};font-size:15px;">${value}</td></tr>`;

  return `<!DOCTYPE html>
<html lang="id">
  <head><meta charset="utf-8" /></head>
  <body style="margin:0;padding:24px;background:${COLOR.bg};font-family:${SANS};">
    <div style="max-width:560px;margin:0 auto;background:${COLOR.card};border:1px solid ${COLOR.border};border-radius:4px;padding:28px;">
      <p style="margin:0 0 20px;color:${COLOR.accent};font-size:12px;text-transform:uppercase;letter-spacing:0.18em;">Pesan baru dari faqih.id</p>
      <table role="presentation" style="border-collapse:collapse;margin-bottom:20px;">
        ${row("Nama", escapeHtml(name))}
        ${row("Email", `<a href="mailto:${escapeHtml(email)}" style="color:${COLOR.accent};">${escapeHtml(email)}</a>`)}
        ${row("Subjek", escapeHtml(subject))}
      </table>
      <div style="border-top:1px solid ${COLOR.border};padding-top:20px;color:${COLOR.secondary};font-size:15px;line-height:1.7;white-space:pre-wrap;">${escapeHtml(message)}</div>
      <p style="margin:24px 0 0;color:${COLOR.muted};font-size:12px;">Balas email ini untuk menjawab langsung ke ${escapeHtml(email)}.</p>
    </div>
  </body>
</html>`;
}

function renderText({ name, email, subject, message }: ContactMessage): string {
  return `Pesan baru dari faqih.id

Nama   : ${name}
Email  : ${email}
Subjek : ${subject}

${message}

Balas email ini untuk menjawab langsung ke ${email}.`;
}

export async function sendContactEmail(content: ContactMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("RESEND_API_KEY belum diisi");

  const resend = new Resend(apiKey);
  const { error } = await resend.emails.send({
    from: process.env.CONTACT_EMAIL_FROM || DEFAULT_FROM,
    to: process.env.CONTACT_EMAIL_TO || DEFAULT_TO,
    replyTo: content.email,
    // Baris baru dibuang agar subjek tidak bisa disisipi header tambahan
    subject: `[faqih.id] ${content.subject.replace(/[\r\n]+/g, " ")}`,
    html: renderHtml(content),
    text: renderText(content),
  });
  if (error) throw new Error(`Resend: ${error.name} — ${error.message}`);
}
