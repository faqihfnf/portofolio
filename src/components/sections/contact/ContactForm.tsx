"use client";
import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { EditorialButton } from "@/components/editorial/EditorialButton";
import EditorialDialog from "@/components/editorial/EditorialDialog";
import Turnstile, { type TurnstileHandle } from "@/components/ui/Turnstile";
import { contactFormSchema, type ContactFormData, type ContactRequest, type ContactResponse } from "@/services/contact/contactSchema";
import { useTranslation } from "react-i18next";

// Label terhubung ke input lewat htmlFor, pesan error lewat id `${id}-error` (dipakai aria-describedby)
function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-[11px] uppercase tracking-[0.18em] text-[var(--ed-text-muted)]">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs text-[var(--ed-accent)]">
          {error}
        </p>
      )}
    </div>
  );
}

const errorProps = (id: string, error?: string) => ({
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${id}-error` : undefined,
});

const underlineInput =
  "w-full border-0 border-b border-[var(--ed-border)] bg-transparent px-0 py-2 text-[var(--ed-text)] placeholder:text-[var(--ed-text-muted)] focus:outline-none focus:border-[var(--ed-accent)] transition-colors rounded-none";

export function ContactForm() {
  const [isSending, setIsSending] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [senderName, setSenderName] = useState("");
  // Key terjemahan pesan gagal (null = tidak ada error)
  const [sendError, setSendError] = useState<string | null>(null);
  const turnstileRef = useRef<TurnstileHandle>(null);
  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: { name: "", email: "", subject: "", message: "", hpCheck: "" },
  });

  const { t } = useTranslation();

  const onSubmit = async (data: ContactFormData) => {
    setIsSending(true);
    setSendError(null);

    let turnstileToken: string;
    try {
      if (!turnstileRef.current) throw new Error("Turnstile belum siap");
      turnstileToken = await turnstileRef.current.getToken();
    } catch (error) {
      console.error("Turnstile:", error);
      turnstileRef.current?.reset();
      setSendError("contact.verify-error");
      setIsSending(false);
      return;
    }

    try {
      const payload: ContactRequest = { ...data, turnstileToken };
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result: ContactResponse = await response.json().catch(() => ({ ok: false }));

      if (!response.ok || !result.ok) {
        setSendError(result.error ?? "contact.send-error");
        return;
      }
      setSenderName(data.name.trim().split(" ")[0]);
      reset();
      setShowSuccess(true);
    } catch {
      setSendError("contact.send-error");
    } finally {
      // Token Turnstile hanya sekali pakai
      turnstileRef.current?.reset();
      setIsSending(false);
    }
  };

  return (
    <div>
      <h2 className="ed-serif text-2xl tracking-tight">{t("contact.form-title")}</h2>
      <form className="mt-8 space-y-8" onSubmit={(e) => handleSubmit(onSubmit)(e)} onFocus={() => turnstileRef.current?.prepare()} noValidate>
        {/* Name */}
        <Field id="name" label={t("contact.name")} error={errors.name?.message && t(errors.name.message)}>
          <input id="name" autoComplete="name" {...register("name")} {...errorProps("name", errors.name?.message)} className={underlineInput} placeholder={t("contact.name-placeholder")} />
        </Field>
        {/* Email */}
        <Field id="email" label={t("contact.email")} error={errors.email?.message && t(errors.email.message)}>
          <input id="email" type="email" autoComplete="email" {...register("email")} {...errorProps("email", errors.email?.message)} className={underlineInput} placeholder={t("contact.email-placeholder")} />
        </Field>
        {/* Subject */}
        <Field id="subject" label={t("contact.subject")} error={errors.subject?.message && t(errors.subject.message)}>
          <input id="subject" {...register("subject")} {...errorProps("subject", errors.subject?.message)} className={underlineInput} placeholder={t("contact.subject-placeholder")} />
        </Field>
        {/* Message */}
        <Field id="message" label={t("contact.message")} error={errors.message?.message && t(errors.message.message)}>
          <textarea id="message" rows={5} {...register("message")} {...errorProps("message", errors.message?.message)} className={`${underlineInput} resize-none`} placeholder={t("contact.message-placeholder")} />
        </Field>

        {/* Honeypot — tersembunyi dari pengunjung, hanya bot yang mengisinya */}
        <div aria-hidden="true" className="sr-only">
          <label htmlFor="contact-hp">Jangan isi kolom ini</label>
          <input id="contact-hp" type="text" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" {...register("hpCheck")} />
        </div>

        {/* Turnstile — hanya terlihat bila Cloudflare butuh interaksi */}
        <Turnstile ref={turnstileRef} />

        {/* Pesan gagal kirim */}
        {sendError && (
          <p role="alert" className="text-sm text-[var(--ed-accent)]">
            {t(sendError)}
          </p>
        )}

        {/* Submit — button dengan border tipis */}
        <EditorialButton type="submit" disabled={isSending} variant="primary">
          {isSending ? t("contact.sending") : t("contact.send")}
        </EditorialButton>
      </form>

      {/* Popup terima kasih — komponen popup bersama (sama dengan unduh ebook & testimoni) */}
      <EditorialDialog
        open={showSuccess}
        onClose={() => setShowSuccess(false)}
        title={t("contact.success-title")}
        closeLabel={t("contact.success-close")}
        actions={
          <EditorialButton variant="secondary" onClick={() => setShowSuccess(false)}>
            {t("contact.success-close")}
          </EditorialButton>
        }
      >
        <p>
          {senderName ? `${senderName}, ` : ""}
          {t("contact.success-body")}
        </p>
      </EditorialDialog>
    </div>
  );
}
