"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface ScheduledPost {
    id: string;
    platform: string;
    scheduledAt: string;
    status: string;
    clip: { id: string; title: string; thumbnailUrl?: string; cloudinaryUrl?: string };
}

const PLATFORM_ICONS: Record<string, string> = {
    YOUTUBE_SHORTS: "🎬",
    TIKTOK: "🎵",
    INSTAGRAM_REELS: "📸",
    LINKEDIN: "💼",
    TWITTER_X: "𝕏",
};
const PLATFORM_COLORS: Record<string, string> = {
    YOUTUBE_SHORTS: "#ef4444",
    TIKTOK: "#06b6d4",
    INSTAGRAM_REELS: "#ec4899",
    LINKEDIN: "#3b82f6",
    TWITTER_X: "#6b7280",
};

function getWeekDays(anchor: Date) {
    const start = new Date(anchor);
    start.setDate(anchor.getDate() - anchor.getDay()); // Sunday
    return Array.from({ length: 7 }, (_, i) => {
        const d = new Date(start);
        d.setDate(start.getDate() + i);
        return d;
    });
}

export default function CalendarPage() {
    const [posts, setPosts] = useState<ScheduledPost[]>([]);
    const [anchor, setAnchor] = useState(new Date());
    const [loading, setLoading] = useState(true);

    const weekDays = getWeekDays(anchor);
    const weekStart = weekDays[0];
    const weekEnd = weekDays[6];

    const fetchPosts = async () => {
        setLoading(true);
        const res = await fetch("/api/schedule");
        const d = await res.json();
        setPosts(d.posts ?? []);
        setLoading(false);
    };

    useEffect(() => { fetchPosts(); }, []);

    const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    const postsForDay = (day: Date) =>
        posts.filter((p) => {
            const pd = new Date(p.scheduledAt);
            return pd.toDateString() === day.toDateString();
        });

    const today = new Date();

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
                    { href: "/calendar", icon: "📅", label: "Calendar", active: true },
                    { href: "/templates", icon: "🎨", label: "Templates" },
                    { href: "/analytics", icon: "📊", label: "Analytics" },
                    { href: "/teams", icon: "👥", label: "Team" },
                ].map((item) => (
                    <Link key={item.href} href={item.href} className={`nav-item${(item as { active?: boolean }).active ? " active" : ""}`}>
                        <span style={{ fontSize: 17 }}>{item.icon}</span> {item.label}
                    </Link>
                ))}
            </aside>

            <main style={{ flex: 1, overflow: "auto" }}>
                <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
                    {/* Header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                        <div>
                            <h1 className="page-title">Social Calendar</h1>
                            <p style={{ color: "var(--text-secondary)", fontSize: 14, marginTop: 4 }}>
                                {weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – {weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            </p>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button className="btn btn-secondary btn-sm" onClick={() => setAnchor((a) => { const d = new Date(a); d.setDate(d.getDate() - 7); return d; })}>← Prev</button>
                            <button className="btn btn-secondary btn-sm" onClick={() => setAnchor(new Date())}>Today</button>
                            <button className="btn btn-secondary btn-sm" onClick={() => setAnchor((a) => { const d = new Date(a); d.setDate(d.getDate() + 7); return d; })}>Next →</button>
                        </div>
                    </div>

                    {/* Week grid */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 10 }}>
                        {weekDays.map((day) => {
                            const dayPosts = postsForDay(day);
                            const isToday = day.toDateString() === today.toDateString();
                            return (
                                <div key={day.toISOString()} style={{ minHeight: 200 }}>
                                    {/* Day header */}
                                    <div style={{ textAlign: "center", padding: "8px 0", marginBottom: 8 }}>
                                        <div style={{ fontSize: 11, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em" }}>{DAY_NAMES[day.getDay()]}</div>
                                        <div style={{ fontSize: 20, fontWeight: 700, color: isToday ? "var(--accent-2)" : "var(--text-primary)", width: 36, height: 36, borderRadius: "50%", background: isToday ? "rgba(6,182,212,0.15)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", margin: "4px auto 0" }}>
                                            {day.getDate()}
                                        </div>
                                    </div>
                                    {/* Posts */}
                                    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                                        {dayPosts.map((post) => (
                                            <div
                                                key={post.id}
                                                className="glass"
                                                style={{ padding: "6px 8px", borderRadius: 8, borderLeft: `3px solid ${PLATFORM_COLORS[post.platform] ?? "var(--accent)"}` }}
                                            >
                                                <div style={{ display: "flex", gap: 4, alignItems: "center", marginBottom: 2 }}>
                                                    <span style={{ fontSize: 11 }}>{PLATFORM_ICONS[post.platform] ?? "📲"}</span>
                                                    <span style={{ fontSize: 11, fontWeight: 600, color: PLATFORM_COLORS[post.platform] }}>
                                                        {new Date(post.scheduledAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                                                    </span>
                                                </div>
                                                <div style={{ fontSize: 11, color: "var(--text-secondary)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                    {post.clip.title}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Legend */}
                    <div style={{ display: "flex", gap: 16, marginTop: 32, flexWrap: "wrap" }}>
                        {Object.entries(PLATFORM_ICONS).map(([platform, icon]) => (
                            <div key={platform} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12, color: "var(--text-secondary)" }}>
                                <div style={{ width: 12, height: 12, borderRadius: 3, background: PLATFORM_COLORS[platform] }} />
                                {icon} {platform.replace("_", " ")}
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}
