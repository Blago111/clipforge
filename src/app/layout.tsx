import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ClipForge — AI Video Repurposing Platform",
  description:
    "Turn long-form videos into viral short clips with AI-powered analysis, captions, reframing, and social scheduling.",
  keywords: ["video repurposing", "AI clips", "short form video", "TikTok clips", "YouTube Shorts"],
  openGraph: {
    title: "ClipForge",
    description: "AI-powered video repurposing platform",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* Animated gradient background rendered on every page */}
        <div className="gradient-bg" aria-hidden="true">
          <div className="gradient-blob" />
          <div className="gradient-blob" />
          <div className="gradient-blob" />
        </div>
        {children}
      </body>
    </html>
  );
}
