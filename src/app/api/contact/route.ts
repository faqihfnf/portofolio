import { NextRequest, NextResponse } from "next/server";
import { contactRequestSchema, type ContactResponse } from "@/services/contact/contactSchema";
import { sendContactEmail } from "@/services/contact/email";
import { verifyTurnstile } from "@/services/turnstile";

// ============================================================
// POST /api/contact — kirim pesan form kontak ke email pemilik situs.
// Urutan: validasi → honeypot → Turnstile → kirim lewat Resend.
// ============================================================

const json = (body: ContactResponse, status = 200) => NextResponse.json(body, { status });

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "contact.send-error" }, 400);
  }

  // Honeypot terisi → bot. Balas sukses palsu tanpa mengirim apa pun.
  const honeypot = (body as { hpCheck?: unknown } | null)?.hpCheck;
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    console.warn("[contact] Honeypot terisi, permintaan diabaikan (dianggap bot)");
    return json({ ok: true });
  }

  const parsed = contactRequestSchema.safeParse(body);
  if (!parsed.success) {
    return json({ ok: false, error: "contact.send-error" }, 400);
  }
  const { name, email, subject, message, turnstileToken } = parsed.data;

  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    const human = turnstileToken ? await verifyTurnstile(turnstileToken, ip) : false;
    if (!human) return json({ ok: false, error: "contact.verify-error" }, 403);
  } catch (error) {
    console.error("[contact] Verifikasi Turnstile gagal:", error);
    return json({ ok: false, error: "contact.send-error" }, 500);
  }

  try {
    await sendContactEmail({ name, email, subject, message });
    return json({ ok: true });
  } catch (error) {
    console.error("[contact] Pengiriman email gagal:", error);
    return json({ ok: false, error: "contact.send-error" }, 502);
  }
}
