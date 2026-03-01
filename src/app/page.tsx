"use client";
import Link from "next/link";
import { useState } from "react";

const FEATURES = [
  {
    icon: "🤖",
    title: "AI Clip Detection",
    desc: "GPT-4o finds your best moments — automatically or from a custom prompt.",
    color: "var(--accent)",
  },
  {
    icon: "💬",
    title: "Auto Captions",
    desc: "Word-level animated captions burned directly into your clip in seconds.",
    color: "var(--accent-2)",
  },
  {
    icon: "📐",
    title: "Smart Reframing",
    desc: "Auto-converts to 9:16, 1:1, or 16:9 for any social platform.",
    color: "#a855f7",
  },
  {
    icon: "🎬",
    title: "B-Roll Insertion",
    desc: "Search and insert royalty-free stock video from Pexels instantly.",
    color: "var(--accent-3)",
  },
  {
    icon: "🎙️",
    title: "AI Voice-Over",
    desc: "Generate professional voice-overs from any text in 6 voice styles.",
    color: "#ec4899",
  },
  {
    icon: "📅",
    title: "Social Calendar",
    desc: "Schedule and publish to TikTok, YouTube, Instagram & LinkedIn.",
    color: "var(--success)",
  },
];

const STATS = [
  { value: "10x", label: "Faster than manual editing" },
  { value: "6", label: "Platforms supported" },
  { value: "95%", label: "Caption accuracy" },
  { value: "∞", label: "Clips per project" },
];

export default function LandingPage() {
  const [email, setEmail] = useState("");

  return (
    <main>
      {/* ── Hero ────────────────────────────────────────── */}
      <section style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", justifyContent: "center" }}>
        <div className="container" style={{ paddingTop: 80, paddingBottom: 80 }}>
          {/* Nav */}
          <nav style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 80 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 28 }}>⚡</span>
              <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 20, color: "var(--text-primary)" }}>
                ClipForge
              </span>
            </div>
            <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
              <Link href="/dashboard" className="btn btn-ghost btn-sm">Dashboard</Link>
              <Link href="/api/auth/signin" className="btn btn-secondary btn-sm">Sign In</Link>
              <Link href="/api/auth/signin" className="btn btn-primary btn-sm">Get Started Free</Link>
            </div>
          </nav>

          {/* Hero content */}
          <div style={{ maxWidth: 780, margin: "0 auto", textAlign: "center" }}>
            <div className="badge badge-purple animate-fade-in" style={{ marginBottom: 24, fontSize: 13 }}>
              🚀 &nbsp;Powered by GPT-4o + Whisper
            </div>

            <h1
              className="animate-slide-up"
              style={{
                fontFamily: "'Space Grotesk', sans-serif",
                fontSize: "clamp(38px, 6vw, 72px)",
                fontWeight: 800,
                lineHeight: 1.1,
                marginBottom: 24,
                background: "linear-gradient(135deg, #f0f0f5 0%, #7c3aed 50%, #06b6d4 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              Turn Long Videos<br />Into Viral Clips
            </h1>

            <p
              className="animate-fade-in"
              style={{
                fontSize: 20,
                color: "var(--text-secondary)",
                marginBottom: 48,
                lineHeight: 1.7,
                animationDelay: "0.1s",
                opacity: 0,
                animationFillMode: "forwards",
              }}
            >
              AI-powered repurposing for TikTok, YouTube Shorts, Instagram Reels & more.
              <br />
              Analyze, clip, caption, and schedule — in minutes, not hours.
            </p>

            <div
              className="animate-fade-in"
              style={{ display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", animationDelay: "0.2s", opacity: 0, animationFillMode: "forwards" }}
            >
              <Link href="/api/auth/signin" className="btn btn-primary btn-lg animate-pulse-glow">
                🎬 &nbsp;Start for Free
              </Link>
              <Link href="#features" className="btn btn-secondary btn-lg">
                See How It Works
              </Link>
            </div>

            <p style={{ marginTop: 16, fontSize: 13, color: "var(--text-muted)" }}>
              No credit card required · Cancel anytime · GDPR compliant
            </p>
          </div>

          {/* Hero mock UI */}
          <div
            className="animate-slide-up"
            style={{
              marginTop: 72,
              borderRadius: 20,
              border: "1px solid var(--border)",
              background: "var(--bg-card)",
              overflow: "hidden",
              boxShadow: "0 40px 120px rgba(0,0,0,0.6), 0 0 0 1px rgba(124,58,237,0.2)",
              animationDelay: "0.3s",
              opacity: 0,
              animationFillMode: "forwards",
            }}
          >
            <div style={{ padding: "12px 20px", borderBottom: "1px solid var(--border)", display: "flex", gap: 8, alignItems: "center" }}>
              {["#ef4444", "#f59e0b", "#10b981"].map((c) => (
                <div key={c} style={{ width: 12, height: 12, borderRadius: "50%", background: c }} />
              ))}
              <span style={{ marginLeft: 12, fontSize: 13, color: "var(--text-muted)", fontFamily: "monospace" }}>
                youtube.com/watch?v=dQw4w9WgXcQ → ✂️ 5 AI Clips Ready
              </span>
            </div>
            <div style={{ padding: 24, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: 16 }}>
              {["The Hook That Changed Everything", "3 Mistakes Everyone Makes", "Why This Matters Now", "The Secret Nobody Talks About", "Final Call-To-Action"].map((title, i) => (
                <div key={i} className="glass" style={{ padding: 16, borderRadius: 12 }}>
                  <div style={{ aspectRatio: "9/16", background: `linear-gradient(160deg, rgba(124,58,237,0.3) 0%, rgba(6,182,212,0.2) 100%)`, borderRadius: 8, marginBottom: 12, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>
                    🎬
                  </div>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text-primary)", marginBottom: 6 }}>{title}</div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <div className="badge badge-green" style={{ fontSize: 10 }}>Score: {85 + i * 2}</div>
                    <span style={{ fontSize: 11, color: "var(--text-muted)" }}>0:{38 + i * 8}s</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── Stats ───────────────────────────────────────── */}
      <section style={{ padding: "60px 0", borderTop: "1px solid var(--border)", borderBottom: "1px solid var(--border)" }}>
        <div className="container">
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 32, textAlign: "center" }}>
            {STATS.map((s) => (
              <div key={s.label}>
                <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 44, fontWeight: 800, background: "var(--gradient-main)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                  {s.value}
                </div>
                <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ────────────────────────────────────── */}
      <section id="features" style={{ padding: "100px 0" }}>
        <div className="container">
          <div style={{ textAlign: "center", marginBottom: 64 }}>
            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 40, fontWeight: 700, marginBottom: 16, color: "var(--text-primary)" }}>
              Everything You Need
            </h2>
            <p style={{ fontSize: 17, color: "var(--text-secondary)", maxWidth: 520, margin: "0 auto" }}>
              One platform for the entire short-form video workflow — from ingestion to publishing.
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 24 }}>
            {FEATURES.map((f) => (
              <div key={f.title} className="glass-card" style={{ padding: 28, transition: "all 200ms" }}
                onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-4px)"; e.currentTarget.style.boxShadow = `0 20px 60px rgba(0,0,0,0.3)`; }}
                onMouseLeave={(e) => { e.currentTarget.style.transform = ""; e.currentTarget.style.boxShadow = ""; }}
              >
                <div style={{ width: 52, height: 52, borderRadius: 14, background: `${f.color}22`, border: `1px solid ${f.color}44`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24, marginBottom: 20 }}>
                  {f.icon}
                </div>
                <h3 style={{ fontWeight: 700, marginBottom: 10, color: "var(--text-primary)" }}>{f.title}</h3>
                <p style={{ fontSize: 14, color: "var(--text-secondary)", lineHeight: 1.6 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────── */}
      <section style={{ padding: "80px 0" }}>
        <div className="container" style={{ textAlign: "center" }}>
          <div style={{ background: "var(--gradient-card)", border: "1px solid var(--border)", borderRadius: 24, padding: "64px 32px", maxWidth: 700, margin: "0 auto" }}>
            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 36, fontWeight: 800, marginBottom: 16, color: "var(--text-primary)" }}>
              Ready to go viral?
            </h2>
            <p style={{ fontSize: 17, color: "var(--text-secondary)", marginBottom: 36 }}>
              Join creators already saving hours every week with ClipForge.
            </p>
            <Link href="/api/auth/signin" className="btn btn-primary btn-lg animate-pulse-glow">
              🚀 &nbsp;Start for Free — No Card Required
            </Link>
          </div>
        </div>
      </section>

      {/* ── Footer ──────────────────────────────────────── */}
      <footer style={{ padding: "40px 0", borderTop: "1px solid var(--border)" }}>
        <div className="container" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span>⚡</span>
            <span style={{ fontWeight: 700, color: "var(--text-secondary)" }}>ClipForge</span>
          </div>
          <div style={{ display: "flex", gap: 24, fontSize: 13, color: "var(--text-muted)" }}>
            <Link href="/privacy" style={{ color: "inherit", textDecoration: "none" }}>Privacy Policy</Link>
            <Link href="/terms" style={{ color: "inherit", textDecoration: "none" }}>Terms of Service</Link>
            <span>© 2026 ClipForge</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
