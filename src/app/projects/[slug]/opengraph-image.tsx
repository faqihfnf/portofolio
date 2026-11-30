import { ImageResponse } from "next/og";
import { getProjects } from "@/services/notionServices";

export const alt = "Proyek Faqih Nur Fahmi";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Cover bisa saja masih signed URL Notion (kedaluwarsa ±1 jam) bila belum tersalin ke R2,
// jadi cover diambil saat itu juga lalu disajikan ulang dari URL faqih.id yang permanen
// (pola yang sama dengan blog dan books).
async function loadCover(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "";
    // ImageResponse hanya mendukung PNG/JPEG secara andal
    if (!/image\/(png|jpe?g)/.test(type)) return null;
    const buffer = Buffer.from(await res.arrayBuffer());
    return `data:${type};base64,${buffer.toString("base64")}`;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const projects = await getProjects();
  const project = projects.find((p) => p.slug === slug);
  const cover = project?.cover ? await loadCover(project.cover) : null;

  if (cover) {
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse (Satori) hanya mendukung <img>
    return new ImageResponse(<img src={cover} alt="" width={size.width} height={size.height} style={{ width: "100%", height: "100%", objectFit: "cover" }} />, { ...size });
  }

  // Fallback tanpa cover — kartu editorial berisi judul proyek
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        backgroundColor: "#F4F3EF",
        padding: "0 80px",
      }}
    >
      <div style={{ fontSize: 24, letterSpacing: 6, color: "#8A6F3F" }}>FAQIH.ID / PROJECTS</div>
      <div style={{ fontSize: 68, fontWeight: 700, color: "#1B1C1E", lineHeight: 1.1, marginTop: 24 }}>{project?.title ?? "Projects"}</div>
      <div style={{ width: 96, height: 5, backgroundColor: "#8A6F3F", marginTop: 36, marginBottom: 28 }} />
      <div style={{ fontSize: 28, color: "#4A4A46" }}>Faqih Nur Fahmi</div>
    </div>,
    { ...size },
  );
}
