"use client";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

interface Clip {
    id: string;
    title: string;
    hook: string;
    startSec: number;
    endSec: number;
    score: number;
    status: string;
    cloudinaryUrl?: string;
    aspectRatio: string;
}

interface Project {
    id: string;
    title: string;
    status: string;
    sourceUrl?: string;
    videoDuration?: number;
    clips: Clip[];
}

const PIPELINE_STEPS = [
    { key: "INGESTING", icon: "⬇️", label: "Downloading video" },
    { key: "TRANSCRIBING", icon: "🎙️", label: "Transcribing audio" },
    { key: "ANALYZING", icon: "🤖", label: "Detecting best clips" },
    { key: "READY", icon: "✅", label: "Clips ready" },
];

function scoreClass(score: number) {
    if (score >= 80) return "score-high";
    if (score >= 60) return "score-med";
    return "score-low";
}

function fmtSec(s: number) {
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, "0")}`;
}

export default function ProjectDetailPage() {
    const { id } = useParams<{ id: string }>();
    const [project, setProject] = useState<Project | null>(null);
    const [pipelineStatus, setPipelineStatus] = useState("PENDING");

    // Initial load
    useEffect(() => {
        fetch(`/api/projects/${id}`)
            .then((r) => r.json())
            .then((d) => {
                setProject(d.project);
                setPipelineStatus(d.project.status);
            });
    }, [id]);

    // SSE real-time updates
    useEffect(() => {
        if (pipelineStatus === "READY" || pipelineStatus === "FAILED") return;

        const es = new EventSource(`/api/status/${id}`);
        es.onmessage = (e) => {
            const data = JSON.parse(e.data);
            if (data.status) setPipelineStatus(data.status);
            if (data.clips) {
                setProject((prev) => prev ? { ...prev, clips: data.clips, status: data.status } : prev);
            }
            if (data.status === "READY" || data.status === "FAILED") es.close();
        };
        return () => es.close();
    }, [id, pipelineStatus]);

    const currentStepIdx = PIPELINE_STEPS.findIndex((s) => s.key === pipelineStatus);

    return (
        <div style={{ display: "flex", minHeight: "100dvh" }}>
            {/* Sidebar (same as dashboard) */}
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
                    { href: "/analytics", icon: "📊", label: "Analytics" },
                ].map((item) => (
                    <Link key={item.href} href={item.href} className="nav-item">
                        <span style={{ fontSize: 17 }}>{item.icon}</span> {item.label}
                    </Link>
                ))}
            </aside>

            <main style={{ flex: 1, overflow: "auto" }}>
                <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
                    {/* Back + title */}
                    <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 36 }}>
                        <Link href="/dashboard" style={{ color: "var(--text-secondary)", textDecoration: "none", fontSize: 20 }}>←</Link>
                        <h1 className="page-title">{project?.title ?? "Loading…"}</h1>
                    </div>

                    {/* Pipeline progress */}
                    {pipelineStatus !== "READY" && pipelineStatus !== "FAILED" && (
                        <div className="glass-card" style={{ padding: 28, marginBottom: 36 }} role="status" aria-live="polite">
                            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20 }}>
                                {PIPELINE_STEPS.map((step, i) => {
                                    const done = currentStepIdx > i;
                                    const active = currentStepIdx === i;
                                    return (
                                        <div key={step.key} style={{ textAlign: "center", opacity: done || active ? 1 : 0.35 }}>
                                            <div style={{ fontSize: 24, marginBottom: 6, position: "relative" }}>
                                                {step.icon}
                                                {active && <span className="spinner" style={{ position: "absolute", top: -4, right: -4, width: 14, height: 14 }} />}
                                            </div>
                                            <div style={{ fontSize: 11, color: active ? "var(--accent-2)" : done ? "var(--success)" : "var(--text-muted)" }}>
                                                {step.label}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                            <div className="progress-track">
                                <div className="progress-fill" style={{ width: `${Math.max(5, (currentStepIdx / (PIPELINE_STEPS.length - 1)) * 100)}%` }} />
                            </div>
                        </div>
                    )}

                    {pipelineStatus === "FAILED" && (
                        <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 12, padding: 24, marginBottom: 36, color: "var(--danger)" }}>
                            ❌ &nbsp;Processing failed. Please check your API keys and try again.
                        </div>
                    )}

                    {/* Clips */}
                    {(project?.clips?.length ?? 0) > 0 && (
                        <>
                            <h2 style={{ fontWeight: 700, fontSize: 20, marginBottom: 20 }}>
                                🎬 AI-Suggested Clips ({project!.clips.length})
                            </h2>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 20 }}>
                                {project!.clips.sort((a, b) => b.score - a.score).map((clip) => (
                                    <div key={clip.id} className="glass-card animate-fade-in" style={{ padding: 20 }}>
                                        {/* Aspect ratio preview */}
                                        <div style={{
                                            aspectRatio: clip.aspectRatio === "9:16" ? "9/16" : clip.aspectRatio === "1:1" ? "1/1" : "16/9",
                                            background: "linear-gradient(160deg,rgba(124,58,237,0.25) 0%,rgba(6,182,212,0.15) 100%)",
                                            borderRadius: 10,
                                            marginBottom: 14,
                                            overflow: "hidden",
                                            maxHeight: 200,
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                        }}>
                                            {clip.cloudinaryUrl ? (
                                                <video src={clip.cloudinaryUrl} controls style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                                            ) : (
                                                <span style={{ fontSize: 36, opacity: 0.4 }}>🎬</span>
                                            )}
                                        </div>

                                        {/* Score + duration */}
                                        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                                            <div className={`score-ring ${scoreClass(clip.score)}`}>{clip.score}</div>
                                            <div>
                                                <div style={{ fontWeight: 600, fontSize: 14 }}>{clip.title}</div>
                                                <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                                    {fmtSec(clip.startSec)} – {fmtSec(clip.endSec)}
                                                </div>
                                            </div>
                                        </div>

                                        <p style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 16, lineHeight: 1.5 }}>
                                            "{clip.hook.slice(0, 100)}{clip.hook.length > 100 ? "…" : ""}"
                                        </p>

                                        <div style={{ display: "flex", gap: 8 }}>
                                            <Link
                                                href={`/projects/${id}/clips/${clip.id}`}
                                                className="btn btn-primary btn-sm"
                                                style={{ flex: 1, justifyContent: "center" }}
                                            >
                                                ✏️ Edit
                                            </Link>
                                            {clip.cloudinaryUrl && (
                                                <a
                                                    href={clip.cloudinaryUrl}
                                                    download
                                                    className="btn btn-secondary btn-sm"
                                                    data-tooltip="Download MP4"
                                                >
                                                    ⬇️
                                                </a>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </>
                    )}

                    {pipelineStatus === "READY" && (project?.clips?.length ?? 0) === 0 && (
                        <div className="glass-card" style={{ padding: 48, textAlign: "center" }}>
                            <div style={{ fontSize: 48, marginBottom: 12 }}>🤔</div>
                            <p style={{ color: "var(--text-secondary)" }}>No clips were generated. Try using a custom prompt with more specific keywords.</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
