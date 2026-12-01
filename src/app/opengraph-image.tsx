import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

export const alt = "Sanad AI: Quran, tafsir and hadith answers with their sources";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const dynamic = "force-static";

// The social card stays in English: next/og's renderer does not shape
// connected Arabic script, so Arabic text would come out as broken letters.
export default async function OpenGraphImage() {
  const icon = await readFile(join(process.cwd(), "public/brand/sanad-app-icon.png"));
  const iconSrc = `data:image/png;base64,${icon.toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          gap: 64,
          padding: "0 96px",
          background: "#f6f1e7",
          color: "#1b1f1d",
        }}
      >
        <img alt="" height={280} src={iconSrc} style={{ borderRadius: 56 }} width={280} />
        <div style={{ display: "flex", flexDirection: "column", gap: 24, flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: 84, fontWeight: 700, color: "#0b5d3e" }}>Sanad AI</div>
          <div style={{ fontSize: 44, lineHeight: 1.25 }}>Quran, tafsir &amp; hadith answers built only from real sources</div>
          <div style={{ fontSize: 32, color: "#b8893a" }}>Every text shown with its reference.</div>
        </div>
      </div>
    ),
    size,
  );
}
