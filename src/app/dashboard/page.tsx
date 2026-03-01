"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface Project {
    id: string;
    title: string;
    status: string;
    sourceUrl?: string;
    videoDuration?: number;
    thumbnailUrl?: string;
    createdAt: string;
    _count: { clips: number };
}

const STATUS_BADGE: Record<string, { cls: string; label: string; icon: string }> = {
    PENDING: { cls: "badge-purple", label: "Pending", icon: "⏳" },
    INGESTING: { cls: "badge-cyan", label: "Downloading", icon: "⬇️" },
    TRANSCRIBING: { cls: "badge-cyan", label: "Transcribing", icon: "🎙️" },
    ANALYZING: { cls: "badge-gold", label: "Analyzing", icon: "🤖" },
    READY: { cls: "badge-green", label: "Ready", icon: "✅" },
    FAILED: { cls: "badge-red", label: "Failed", icon: "❌" },
};

function fmtDuration(sec?: number) {
    if (!sec) return "—";
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
}

export default function DashboardPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);

    const fetchProjects = async () => {
        try {
            const res = await fetch("/api/projects");
            const data = await res.json();
            setProjects(data.projects ?? []);
        } catch {
            // silent
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => { fetchProjects(); }, []);

    return (
        <div style={{ display: "flex", minHeight: "100dvh" }}>
            {/* ── Sidebar ── */}
            <aside style={{ width: 240, borderRight: "1px solid var(--border)", padding: "24px 16px", display: "flex", flexDirection: "column", gap: 4, flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", marginBottom: 24 }}>
                    <span style={{ fontSize: 22 }}>⚡</span>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 17 }}>ClipForge</span>
                </div>
                {[
                    { href: "/dashboard", icon: "🏠", label: "Dashboard", active: true },
                    { href: "/projects/new", icon: "➕", label: "New Project" },
                    { href: "/calendar", icon: "📅", label: "Calendar" },
                    { href: "/templates", icon: "🎨", label: "Templates" },
                    { href: "/analytics", icon: "📊", label: "Analytics" },
                    { href: "/settings", icon: "⚙️", label: "Settings" },
                ].map((item) => (
                    <Link key={item.href} href={item.href} className={`nav-item${item.active ? " active" : ""}`}>
                        <span style={{ fontSize: 17 }}>{item.icon}</span>
                        {item.label}
                    </Link>
                ))}
                <div style={{ marginTop: "auto" }}>
                    <Link href="/api/auth/signout" className="nav-item" style={{ color: "var(--danger)" }}>
                        <span>🚪</span> Sign Out
                    </Link>
                </div>
            </aside>

            {/* ── Main ── */}
            <main style={{ flex: 1, overflow: "auto" }}>
                <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
                    {/* Header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 36 }}>
                        <div>
                            <h1 className="page-title">Dashboard</h1>
                            <p style={{ color: "var(--text-secondary)", fontSize: 14, marginTop: 4 }}>
                                {projects.length} project{projects.length !== 1 ? "s" : ""} total
                            </p>
                        </div>
                        <Link href="/projects/new" className="btn btn-primary">
                            ✨ &nbsp;New Project
                        </Link>
                    </div>

                    {/* Projects grid */}
                    {loading ? (
                        <div style={{ display: "flex", justifyContent: "center", padding: 80 }}>
                            <span className="spinner" style={{ width: 36, height: 36 }} />
                        </div>
                    ) : projects.length === 0 ? (
                        <div className="glass-card" style={{ padding: 64, textAlign: "center" }}>
                            <div style={{ fontSize: 56, marginBottom: 16 }}>🎬</div>
                            <h2 style={{ fontWeight: 700, marginBottom: 8 }}>No projects yet</h2>
                            <p style={{ color: "var(--text-secondary)", marginBottom: 28 }}>
                                Start by uploading a video or pasting a YouTube URL.
                            </p>
                            <Link href="/projects/new" className="btn btn-primary btn-lg">
                                ✨ &nbsp;Create First Project
                            </Link>
                        </div>
                    ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
                            {projects.map((p) => {
                                const badge = STATUS_BADGE[p.status] ?? STATUS_BADGE.PENDING;
                                return (
                                    <Link
                                        key={p.id}
                                        href={`/projects/${p.id}`}
                                        style={{ textDecoration: "none" }}
                                    >
                                        <div
                                            className="glass-card"
                                            style={{ padding: 20, cursor: "pointer", transition: "all 200ms" }}
                                            onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-3px)"; e.currentTarget.style.borderColor = "var(--border-hover)"; e.currentTarget.style.boxShadow = "0 16px 48px rgba(0,0,0,0.4)"; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.transform = ""; e.currentTarget.style.borderColor = ""; e.currentTarget.style.boxShadow = ""; }}
                                        >
                                            {/* Thumbnail */}
                                            <div style={{ aspectRatio: "16/9", background: "linear-gradient(135deg, rgba(124,58,237,0.2), rgba(6,182,212,0.15))", borderRadius: 10, marginBottom: 16, overflow: "hidden", position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
                                                {p.thumbnailUrl ? (
                                                    <img src={p.thumbnailUrl} alt={p.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                                ) : (
                                                    <span style={{ fontSize: 36, opacity: 0.5 }}>🎬</span>
                                                )}
                                                {p.videoDuration && (
                                                    <span style={{ position: "absolute", bottom: 8, right: 8, background: "rgba(0,0,0,0.7)", fontSize: 12, padding: "2px 8px", borderRadius: 4, color: "#fff" }}>
                                                        {fmtDuration(p.videoDuration)}
                                                    </span>
                                                )}
                                            </div>

                                            <h3 style={{ fontWeight: 600, fontSize: 15, marginBottom: 10, color: "var(--text-primary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                {p.title}
                                            </h3>

                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                <span className={`badge ${badge.cls}`}>
                                                    {badge.icon} &nbsp;{badge.label}
                                                </span>
                                                {p.status === "READY" && (
                                                    <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>
                                                        {p._count.clips} clip{p._count.clips !== 1 ? "s" : ""}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
