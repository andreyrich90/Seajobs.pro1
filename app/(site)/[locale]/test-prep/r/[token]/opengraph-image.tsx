import { ImageResponse } from "next/og";
import { readShare, testNameEn, dayText } from "@/lib/testPrepShare";
import { PASS_PERCENT } from "@/lib/testPrepTopics";

// The social card of a shared practice result. English only (Satori's default
// font is Latin), and it says "practice" in the picture itself, so a screenshot
// of it cannot pass for an official result.

export const alt = "Practice test result on SeaJobs.pro";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const r = readShare(token);
  const pct = r?.pct ?? 0;
  const color = pct >= PASS_PERCENT ? "#2dd4bf" : pct >= 50 ? "#e3c04a" : "#ed8262";
  return new ImageResponse(
    (
      <div style={{ width: 1200, height: 630, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(180deg, #12304c 0%, #0a1f33 60%, #06141f 100%)", fontFamily: "sans-serif", color: "#e4edf1" }}>
        <div style={{ display: "flex", fontSize: 30, color: "#e3c04a", letterSpacing: 4 }}>SEAJOBS.PRO · PRACTICE TEST</div>
        <div style={{ display: "flex", fontSize: 220, fontWeight: 700, color, marginTop: 10 }}>{r ? `${pct}%` : "—"}</div>
        <div style={{ display: "flex", fontSize: 48, fontWeight: 600 }}>{r ? testNameEn(r) : "Practice test"}</div>
        <div style={{ display: "flex", fontSize: 26, color: "#99aebe", marginTop: 18 }}>
          {r ? `Practice score, ${dayText(r.day)} · not an official Marlins or CES result` : "Practice test on SeaJobs.pro"}
        </div>
      </div>
    ),
    size,
  );
}
