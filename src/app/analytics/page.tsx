"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface GlobalTotals { views: number; likes: number; shares: number; comments: number; }
interface TopClip { id: string; title: string; score: number; totals: GlobalTotals; }

const PLATFORMS = ["ALL", "YOUTUBE_SHORTS", "TIKTOK", "INSTAGRAM_REELS", "LINKEDIN", "TWITTER_X"];
const RANGES = [{ label: "7 days", days: 7 }, { label: "30 days", days: 30 }, { label: "90 days", days: 90 }];

function StatCard({ icon, label, value, color }: { icon: string; label: string; value: number; color: string }) {
    return (
        <div className="glass-card" style={{ padding: 24, textAlign: "center" }}>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{icon}</div>
            <div style={{ fontSize: 28, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", background: color, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                {value.toLocaleString()}
            </div>
            <div style={{ fontSize: 13, color: "var(--text-secondary)", marginTop: 4 }}>{label}</div>
        </div>
    );
}

export default function AnalyticsPage() {
    const [totals, setTotals] = useState<GlobalTotals | null>(null);
    const [topClips, setTopClips] = useState<TopClip[]>([]);
    const [range, setRange] = useState(30);
    const [platform, setPlatform] = useState("ALL");
    const [loading, setLoading] = useState(true);

    const fetchData = async () => {
        setLoading(true);
        const from = new Date(Date.now() - range * 24 * 60 * 60 * 1000).toISOString();
        const params = new URLSearchParams({ from });
        if (platform !== "ALL") params.set("platform", platform);
        const res = await fetch(`/api/analytics?${params}`);
        const d = await res.json();
        setTotals(d.globalTotals ?? null);
        setTopClips(d.topClips ?? []);
        setLoading(false);
    };

    useEffect(() => { fetchData(); }, [range, platform]);

    return (
        <div style={{ display: "flex", minHeight: "100dvh" }}>
            <aside style={{ width: 240, borderRight: "1px solid var(--border)", padding: "24px 16px", flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", marginBottom: 24 }}>
                    <span style={{ fontSize: 22 }}>⚡</span>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 17 }}>ClipForge</span>
                </div>
                {[
                    { href: "/dashboard", icon: "🏠", label: "Dashboard" },
                    { href: "/projects/new", icon: "➕", label: "New Project" },
                    { href: "/calendar", icon: "📅", label: "Calendar" },
                    { href: "/templates", icon: "🎨", label: "Templates" },
                    { href: "/analytics", icon: "📊", label: "Analytics", active: true },
                    { href: "/teams", icon: "👥", label: "Team" },
                ].map((item) => (
                    <Link key={item.href} href={item.href} className={`nav-item${(item as { active?: boolean }).active ? " active" : ""}`}>
                        <span style={{ fontSize: 17 }}>{item.icon}</span> {item.label}
                    </Link>
                ))}
            </aside>

            <main style={{ flex: 1, overflow: "auto" }}>
                <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                        <h1 className="page-title">Analytics</h1>
                        <div style={{ display: "flex", gap: 8 }}>
                            {RANGES.map(({ label, days }) => (
                                <button key={days} className={`btn btn-sm ${range === days ? "btn-primary" : "btn-secondary"}`} onClick={() => setRange(days)}>{label}</button>
                            ))}
                        </div>
                    </div>

                    {/* Platform filter */}
                    <div style={{ display: "flex", gap: 8, marginBottom: 28, flexWrap: "wrap" }}>
                        {PLATFORMS.map((p) => (
                            <button key={p} className={`btn btn-sm ${platform === p ? "btn-primary" : "btn-secondary"}`} onClick={() => setPlatform(p)}>
                                {p === "ALL" ? "🌐 All" : p.replace("_", " ")}
                            </button>
                        ))}
                    </div>

                    {loading ? (
                        <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
                            <span className="spinner" style={{ width: 36, height: 36 }} />
                        </div>
                    ) : (
                        <>
                            {/* Stats grid */}
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 36 }}>
                                <StatCard icon="👁️" label="Total Views" value={totals?.views ?? 0} color="linear-gradient(135deg,#7c3aed,#06b6d4)" />
                                <StatCard icon="❤️" label="Total Likes" value={totals?.likes ?? 0} color="linear-gradient(135deg,#ec4899,#ef4444)" />
                                <StatCard icon="🔁" label="Total Shares" value={totals?.shares ?? 0} color="linear-gradient(135deg,#10b981,#06b6d4)" />
                                <StatCard icon="💬" label="Comments" value={totals?.comments ?? 0} color="linear-gradient(135deg,#f59e0b,#ef4444)" />
                            </div>

                            {/* Top clips table */}
                            <div className="glass-card" style={{ padding: 0, overflow: "hidden" }}>
                                <div style={{ padding: "20px 24px", borderBottom: "1px solid var(--border)" }}>
                                    <h2 style={{ fontWeight: 700, fontSize: 17 }}>Top Clips by Views</h2>
                                </div>
                                {topClips.length === 0 ? (
                                    <div style={{ padding: 48, textAlign: "center", color: "var(--text-muted)", fontSize: 14 }}>
                                        No analytics data yet. Publish some clips to start tracking.
                                    </div>
                                ) : (
                                    <table style={{ width: "100%", borderCollapse: "collapse" }}>
                                        <thead>
                                            <tr style={{ background: "rgba(255,255,255,0.02)", fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                                                {["Clip", "Score", "Views", "Likes", "Shares", "Comments"].map((h) => (
                                                    <th key={h} style={{ padding: "12px 20px", textAlign: "left", fontWeight: 500 }}>{h}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {topClips.map((clip, i) => (
                                                <tr key={clip.id} style={{ borderTop: "1px solid var(--border)", transition: "background 150ms" }}
                                                    onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.02)"; }}
                                                    onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}>
                                                    <td style={{ padding: "14px 20px" }}>
                                                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                            <span style={{ fontSize: 16, color: "var(--text-muted)", fontFamily: "monospace", minWidth: 20 }}>{i + 1}</span>
                                                            <div style={{ fontWeight: 500, fontSize: 14, color: "var(--text-primary)" }}>{clip.title}</div>
                                                        </div>
                                                    </td>
                                                    <td style={{ padding: "14px 20px" }}>
                                                        <div className={`score-ring ${clip.score >= 80 ? "score-high" : clip.score >= 60 ? "score-med" : "score-low"}`} style={{ width: 36, height: 36, fontSize: 11 }}>
                                                            {Math.round(clip.score)}
                                                        </div>
                                                    </td>
                                                    {["views", "likes", "shares", "comments"].map((k) => (
                                                        <td key={k} style={{ padding: "14px 20px", fontSize: 14, color: "var(--text-secondary)" }}>
                                                            {((clip.totals as unknown as Record<string, number>)[k] ?? 0).toLocaleString()}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </main>
        </div>
    );
}
