import { z } from "zod";

// ============================================================
// Skema form kontak — dipakai bersama oleh form (client) dan route handler (server).
// Pesan error berupa key terjemahan; form menerjemahkannya sesuai bahasa yang dipilih.
// ============================================================

export const CONTACT_LIMITS = { name: 100, email: 254, subject: 150, message: 5000 } as const;

/** Field yang diisi pengunjung */
export const contactFormSchema = z.object({
  name: z.string().trim().min(2, "contact.errors.name-min").max(CONTACT_LIMITS.name, "contact.errors.too-long"),
  email: z.string().trim().max(CONTACT_LIMITS.email, "contact.errors.too-long").email("contact.errors.email-invalid"),
  subject: z.string().trim().min(5, "contact.errors.subject-min").max(CONTACT_LIMITS.subject, "contact.errors.too-long"),
  message: z.string().trim().min(10, "contact.errors.message-min").max(CONTACT_LIMITS.message, "contact.errors.too-long"),
  /** Honeypot — harus kosong. Lihat catatan penamaan di books/downloadSchema.ts. */
  hpCheck: z.string().max(200),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;

/** Payload lengkap yang dikirim ke POST /api/contact */
export const contactRequestSchema = contactFormSchema.extend({
  turnstileToken: z.string().max(2048),
});

export type ContactRequest = z.infer<typeof contactRequestSchema>;

/** `error` berisi key terjemahan agar pesan tampil sesuai bahasa yang dipilih pengunjung */
export interface ContactResponse {
  ok: boolean;
  error?: "contact.send-error" | "contact.verify-error";
}
