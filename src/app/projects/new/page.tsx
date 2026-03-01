"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

const ASPECT_RATIOS = [
    { key: "9:16", label: "9:16", desc: "TikTok / Reels", icon: "📱" },
    { key: "1:1", label: "1:1", desc: "Instagram Feed", icon: "⬛" },
    { key: "16:9", label: "16:9", desc: "YouTube", icon: "📺" },
];

export default function NewProjectPage() {
    const router = useRouter();
    const [step, setStep] = useState<1 | 2>(1);
    const [sourceType, setSourceType] = useState<"url" | "upload">("url");
    const [sourceUrl, setSourceUrl] = useState("");
    const [title, setTitle] = useState("");
    const [mode, setMode] = useState<"auto" | "custom">("auto");
    const [customPrompt, setCustomPrompt] = useState("");
    const [aspectRatio, setAspectRatio] = useState("9:16");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async () => {
        if (!sourceUrl && sourceType === "url") {
            setError("Please enter a YouTube URL.");
            return;
        }
        if (!title) {
            setError("Please give your project a title.");
            return;
        }
        setLoading(true);
        setError("");
        try {
            const res = await fetch("/api/projects", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ title, sourceUrl, mode, customPrompt, aspectRatio }),
            });
            if (!res.ok) {
                const d = await res.json();
                throw new Error(d.error?.message ?? "Failed to create project");
            }
            const { project } = await res.json();
            router.push(`/projects/${project.id}`);
        } catch (e: unknown) {
            setError(e instanceof Error ? e.message : "Something went wrong");
            setLoading(false);
        }
    };

    return (
        <div style={{ minHeight: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
            <div style={{ width: "100%", maxWidth: 620 }}>
                {/* Back link */}
                <Link href="/dashboard" style={{ display: "inline-flex", alignItems: "center", gap: 8, color: "var(--text-secondary)", fontSize: 14, textDecoration: "none", marginBottom: 32 }}>
                    ← Back to Dashboard
                </Link>

                {/* Card */}
                <div className="glass-card" style={{ padding: 40 }}>
                    {/* Progress */}
                    <div style={{ display: "flex", gap: 8, marginBottom: 36 }}>
                        {[1, 2].map((s) => (
                            <div key={s} style={{ flex: 1 }}>
                                <div className="progress-track">
                                    <div className="progress-fill" style={{ width: step >= s ? "100%" : "0%" }} />
                                </div>
                                <span style={{ fontSize: 12, color: step >= s ? "var(--accent)" : "var(--text-muted)", marginTop: 4, display: "block" }}>
                                    {s === 1 ? "Source" : "Settings"}
                                </span>
                            </div>
                        ))}
                    </div>

                    {step === 1 && (
                        <div className="animate-fade-in">
                            <h1 style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 26, marginBottom: 8 }}>
                                New Project
                            </h1>
                            <p style={{ color: "var(--text-secondary)", marginBottom: 32, fontSize: 14 }}>
                                Start by adding a video source.
                            </p>

                            {/* Source type toggle */}
                            <div style={{ display: "flex", gap: 8, marginBottom: 28 }}>
                                {[{ k: "url", label: "🔗 YouTube URL" }, { k: "upload", label: "📁 Upload File" }].map(({ k, label }) => (
                                    <button
                                        key={k}
                                        className={`btn ${sourceType === k ? "btn-primary" : "btn-secondary"} btn-sm`}
                                        onClick={() => setSourceType(k as "url" | "upload")}
                                        style={{ flex: 1 }}
                                    >
                                        {label}
                                    </button>
                                ))}
                            </div>

                            {sourceType === "url" ? (
                                <div style={{ marginBottom: 24 }}>
                                    <label className="label">YouTube / Vimeo URL</label>
                                    <input
                                        className="input"
                                        type="url"
                                        placeholder="https://www.youtube.com/watch?v=..."
                                        value={sourceUrl}
                                        onChange={(e) => setSourceUrl(e.target.value)}
                                    />
                                </div>
                            ) : (
                                <div
                                    style={{
                                        border: "2px dashed var(--border)",
                                        borderRadius: 12,
                                        padding: 48,
                                        textAlign: "center",
                                        marginBottom: 24,
                                        cursor: "pointer",
                                        transition: "border-color 200ms",
                                    }}
                                    onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--accent)"; }}
                                    onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--border)"; }}
                                >
                                    <div style={{ fontSize: 36, marginBottom: 12 }}>📁</div>
                                    <p style={{ color: "var(--text-secondary)", fontSize: 14 }}>
                                        Drag & drop or click to upload (MP4, MOV, MKV · max 500 MB)
                                    </p>
                                    <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 6 }}>
                                        File upload coming soon — use URL for now
                                    </p>
                                </div>
                            )}

                            <div style={{ marginBottom: 32 }}>
                                <label className="label">Project Title</label>
                                <input
                                    className="input"
                                    type="text"
                                    placeholder="e.g. My Podcast Episode 42"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                />
                            </div>

                            {error && (
                                <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: "10px 14px", color: "var(--danger)", fontSize: 13, marginBottom: 20 }}>
                                    {error}
                                </div>
                            )}

                            <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => {
                                if (!title || (!sourceUrl && sourceType === "url")) { setError("Fill in all required fields."); return; }
                                setError(""); setStep(2);
                            }}>
                                Continue →
                            </button>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="animate-fade-in">
                            <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 22, marginBottom: 8 }}>
                                Clip Settings
                            </h2>
                            <p style={{ color: "var(--text-secondary)", marginBottom: 28, fontSize: 14 }}>
                                Choose how the AI should find clips.
                            </p>

                            {/* Mode */}
                            <div style={{ marginBottom: 28 }}>
                                <label className="label">Clip Mode</label>
                                <div style={{ display: "flex", gap: 10 }}>
                                    {[
                                        { k: "auto", label: "🤖 Hands-Free AI", desc: "AI picks the best moments" },
                                        { k: "custom", label: "✏️ Custom Prompt", desc: "You define what to find" },
                                    ].map(({ k, label, desc }) => (
                                        <div
                                            key={k}
                                            onClick={() => setMode(k as "auto" | "custom")}
                                            style={{
                                                flex: 1,
                                                padding: "14px 16px",
                                                borderRadius: 10,
                                                border: `2px solid ${mode === k ? "var(--accent)" : "var(--border)"}`,
                                                background: mode === k ? "rgba(124,58,237,0.1)" : "transparent",
                                                cursor: "pointer",
                                                transition: "all 200ms",
                                            }}
                                        >
                                            <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{label}</div>
                                            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{desc}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {mode === "custom" && (
                                <div style={{ marginBottom: 24 }}>
                                    <label className="label">Your Prompt</label>
                                    <textarea
                                        className="input"
                                        placeholder="e.g. Find all moments where productivity tips are discussed"
                                        value={customPrompt}
                                        onChange={(e) => setCustomPrompt(e.target.value)}
                                        rows={3}
                                    />
                                </div>
                            )}

                            {/* Aspect ratio */}
                            <div style={{ marginBottom: 36 }}>
                                <label className="label">Default Aspect Ratio</label>
                                <div style={{ display: "flex", gap: 10 }}>
                                    {ASPECT_RATIOS.map(({ key, label, desc, icon }) => (
                                        <div
                                            key={key}
                                            onClick={() => setAspectRatio(key)}
                                            style={{
                                                flex: 1,
                                                padding: "14px 10px",
                                                borderRadius: 10,
                                                border: `2px solid ${aspectRatio === key ? "var(--accent)" : "var(--border)"}`,
                                                background: aspectRatio === key ? "rgba(124,58,237,0.1)" : "transparent",
                                                cursor: "pointer",
                                                textAlign: "center",
                                                transition: "all 200ms",
                                            }}
                                        >
                                            <div style={{ fontSize: 22, marginBottom: 6 }}>{icon}</div>
                                            <div style={{ fontWeight: 700, fontSize: 13 }}>{label}</div>
                                            <div style={{ fontSize: 11, color: "var(--text-secondary)", marginTop: 2 }}>{desc}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {error && (
                                <div style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", borderRadius: 8, padding: "10px 14px", color: "var(--danger)", fontSize: 13, marginBottom: 20 }}>
                                    {error}
                                </div>
                            )}

                            <div style={{ display: "flex", gap: 10 }}>
                                <button className="btn btn-secondary" onClick={() => setStep(1)} style={{ flex: 1 }}>← Back</button>
                                <button className="btn btn-primary" onClick={handleSubmit} disabled={loading} style={{ flex: 2 }}>
                                    {loading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Analyzing...</> : "🚀 Analyze Video"}
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
