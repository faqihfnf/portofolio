"use client";

import { useTranslation } from "react-i18next";

// Halaman detail adalah server component, sedangkan bahasa dipilih di sisi klien,
// jadi teks ini dipisah ke komponen klien agar ikut berganti bahasa
export default function ProjectEmptyContent() {
  const { t } = useTranslation();

  return <p className="py-10 text-center text-[var(--ed-text-muted)]">{t("projects.empty")}</p>;
}
