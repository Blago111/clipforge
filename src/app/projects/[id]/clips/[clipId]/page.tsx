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
    cloudinaryUrl?: string;
    voiceoverUrl?: string;
    aspectRatio: string;
    captionStyle?: {
        font?: string; fontSize?: number;
        primaryColor?: string; bold?: boolean;
    };
}

interface BrollResult {
    id: string; title: string; thumbnailUrl: string; videoUrl: string;
    duration: number; credit: string;
}

const FONTS = ["Inter", "Space Grotesk", "Roboto", "Montserrat", "Oswald", "Anton"];
const COLORS = [
    { hex: "00FFFF", label: "Cyan" }, { hex: "FFFFFF", label: "White" },
    { hex: "FFFF00", label: "Yellow" }, { hex: "FF6B6B", label: "Coral" },
    { hex: "A78BFA", label: "Purple" }, { hex: "34D399", label: "Green" },
];
const ASPECT_RATIOS = [
    { key: "9:16", label: "9:16", icon: "📱" },
    { key: "1:1", label: "1:1", icon: "⬛" },
    { key: "16:9", label: "16:9", icon: "📺" },
];
const VOICES = ["alloy", "echo", "fable", "onyx", "nova", "shimmer"];

export default function ClipEditorPage() {
    const { id, clipId } = useParams<{ id: string; clipId: string }>();
    const [clip, setClip] = useState<Clip | null>(null);
    const [activeTab, setActiveTab] = useState<"captions" | "broll" | "voiceover" | "aspect">("captions");

    // Caption state
    const [captionFont, setCaptionFont] = useState("Inter");
    const [captionColor, setCaptionColor] = useState("00FFFF");
    const [captionSize, setCaptionSize] = useState(52);
    const [captionBold, setCaptionBold] = useState(true);
    const [captionLoading, setCaptionLoading] = useState(false);

    // B-roll state
    const [brollQuery, setBrollQuery] = useState("");
    const [brollResults, setBrollResults] = useState<BrollResult[]>([]);
    const [brollLoading, setBrollLoading] = useState(false);

    // Voice-over state
    const [voText, setVoText] = useState("");
    const [voVoice, setVoVoice] = useState("nova");
    const [voLoading, setVoLoading] = useState(false);

    // Aspect ratio state
    const [aspectRatio, setAspectRatio] = useState("9:16");
    const [aspectLoading, setAspectLoading] = useState(false);

    const [msg, setMsg] = useState("");

    useEffect(() => {
        fetch(`/api/projects/${id}`)
            .then((r) => r.json())
            .then((d) => {
                const c = d.project?.clips?.find((c: Clip) => c.id === clipId);
                if (c) {
                    setClip(c);
                    setAspectRatio(c.aspectRatio ?? "9:16");
                    if (c.captionStyle) {
                        setCaptionFont(c.captionStyle.font ?? "Inter");
                        setCaptionColor(c.captionStyle.primaryColor ?? "00FFFF");
                        setCaptionSize(c.captionStyle.fontSize ?? 52);
                        setCaptionBold(c.captionStyle.bold ?? true);
                    }
                    setVoText(c.hook ?? "");
                }
            });
    }, [id, clipId]);

    const burnCaptions = async () => {
        if (!clip?.cloudinaryUrl) { setMsg("Generate the clip first."); return; }
        setCaptionLoading(true); setMsg("");
        try {
            const res = await fetch("/api/captions", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    clipId, localVideoPath: clip.cloudinaryUrl,
                    style: { font: captionFont, fontSize: captionSize, primaryColor: captionColor, bold: captionBold },
                }),
            });
            const d = await res.json();
            setClip((prev) => prev ? { ...prev, cloudinaryUrl: d.url } : prev);
            setMsg("✅ Captions burned successfully!");
        } catch { setMsg("❌ Caption burn failed."); }
        setCaptionLoading(false);
    };

    const searchBroll = async () => {
        if (!brollQuery) return;
        setBrollLoading(true);
        const res = await fetch(`/api/broll?q=${encodeURIComponent(brollQuery)}`);
        const d = await res.json();
        setBrollResults(d.results ?? []);
        setBrollLoading(false);
    };

    const generateVoiceover = async () => {
        if (!voText) return;
        setVoLoading(true); setMsg("");
        try {
            const res = await fetch("/api/voiceover", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ clipId, text: voText, voice: voVoice }),
            });
            const d = await res.json();
            setClip((prev) => prev ? { ...prev, voiceoverUrl: d.voiceoverUrl } : prev);
            setMsg("✅ Voice-over generated!");
        } catch { setMsg("❌ Voice-over generation failed."); }
        setVoLoading(false);
    };

    const TABS = [
        { key: "captions", label: "💬 Captions" },
        { key: "broll", label: "🎬 B-Roll" },
        { key: "voiceover", label: "🎙️ Voice-Over" },
        { key: "aspect", label: "📐 Aspect Ratio" },
    ];

    return (
        <div style={{ display: "flex", minHeight: "100dvh" }}>
            {/* Back sidebar */}
            <aside style={{ width: 240, borderRight: "1px solid var(--border)", padding: "24px 16px", flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", marginBottom: 24 }}>
                    <span style={{ fontSize: 22 }}>⚡</span>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 17 }}>ClipForge</span>
                </div>
                <Link href={`/projects/${id}`} className="nav-item">
                    ← Back to Project
                </Link>
            </aside>

            {/* Editor layout: preview + panel */}
            <main style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 380px", overflow: "hidden" }}>

                {/* Preview pane */}
                <div style={{ padding: 40, overflow: "auto", display: "flex", flexDirection: "column", alignItems: "center", gap: 20 }}>
                    <h1 className="page-title" style={{ alignSelf: "flex-start" }}>
                        {clip?.title ?? "Clip Editor"}
                    </h1>

                    {/* Video preview */}
                    <div style={{
                        width: "100%", maxWidth: 380,
                        aspectRatio: aspectRatio === "9:16" ? "9/16" : aspectRatio === "1:1" ? "1/1" : "16/9",
                        background: "var(--bg-card)",
                        borderRadius: 16,
                        border: "1px solid var(--border)",
                        overflow: "hidden",
                        boxShadow: "var(--shadow-glow)",
                    }}>
                        {clip?.cloudinaryUrl ? (
                            <video src={clip.cloudinaryUrl} controls style={{ width: "100%", height: "100%", objectFit: "cover" }} />
                        ) : (
                            <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12 }}>
                                <span style={{ fontSize: 48 }}>🎬</span>
                                <p style={{ color: "var(--text-muted)", fontSize: 13 }}>Click "Generate Short" from the project page first</p>
                            </div>
                        )}
                    </div>

                    {/* Hook */}
                    {clip?.hook && (
                        <div className="glass" style={{ padding: 16, borderRadius: 12, width: "100%", maxWidth: 380 }}>
                            <div style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.05em" }}>Hook</div>
                            <p style={{ fontSize: 14, color: "var(--text-primary)", lineHeight: 1.6 }}>"{clip.hook}"</p>
                        </div>
                    )}

                    {/* Download + voice preview */}
                    <div style={{ display: "flex", gap: 10, width: "100%", maxWidth: 380 }}>
                        {clip?.cloudinaryUrl && (
                            <a href={clip.cloudinaryUrl} download className="btn btn-secondary" style={{ flex: 1, justifyContent: "center" }}>
                                ⬇️ &nbsp;Download MP4
                            </a>
                        )}
                        {clip?.voiceoverUrl && (
                            <audio controls src={clip.voiceoverUrl} style={{ height: 36, flex: 1, borderRadius: 8 }} />
                        )}
                    </div>

                    {msg && (
                        <div style={{ padding: "10px 16px", borderRadius: 8, background: msg.startsWith("✅") ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)", border: `1px solid ${msg.startsWith("✅") ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`, color: msg.startsWith("✅") ? "var(--success)" : "var(--danger)", fontSize: 13, width: "100%", maxWidth: 380 }}>
                            {msg}
                        </div>
                    )}
                </div>

                {/* Panel */}
                <div style={{ borderLeft: "1px solid var(--border)", overflow: "auto" }}>
                    {/* Tabs */}
                    <div style={{ display: "flex", borderBottom: "1px solid var(--border)", padding: "0 16px" }}>
                        {TABS.map((t) => (
                            <button key={t.key} onClick={() => setActiveTab(t.key as typeof activeTab)}
                                style={{ padding: "14px 12px", fontSize: 13, fontWeight: 500, background: "none", border: "none", cursor: "pointer", whiteSpace: "nowrap", color: activeTab === t.key ? "var(--accent-2)" : "var(--text-secondary)", borderBottom: `2px solid ${activeTab === t.key ? "var(--accent-2)" : "transparent"}`, transition: "all 200ms" }}>
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <div style={{ padding: 24 }}>

                        {/* ── CAPTIONS TAB ── */}
                        {activeTab === "captions" && (
                            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                                <div>
                                    <label className="label">Font</label>
                                    <select className="input select" value={captionFont} onChange={(e) => setCaptionFont(e.target.value)}>
                                        {FONTS.map((f) => <option key={f}>{f}</option>)}
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Font Size: {captionSize}px</label>
                                    <input type="range" min={24} max={96} value={captionSize} onChange={(e) => setCaptionSize(Number(e.target.value))} style={{ width: "100%" }} />
                                </div>
                                <div>
                                    <label className="label">Color</label>
                                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                                        {COLORS.map((c) => (
                                            <div key={c.hex} onClick={() => setCaptionColor(c.hex)}
                                                data-tooltip={c.label}
                                                style={{ width: 36, height: 36, borderRadius: 8, background: `#${c.hex}`, cursor: "pointer", border: `2px solid ${captionColor === c.hex ? "#fff" : "transparent"}`, transition: "border-color 150ms" }} />
                                        ))}
                                    </div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <input type="checkbox" id="bold" checked={captionBold} onChange={(e) => setCaptionBold(e.target.checked)} style={{ width: 16, height: 16 }} />
                                    <label htmlFor="bold" style={{ fontSize: 14, cursor: "pointer" }}>Bold</label>
                                </div>
                                {/* Preview */}
                                <div style={{ background: "var(--bg-card)", borderRadius: 10, padding: 16, aspectRatio: "9/16", display: "flex", alignItems: "flex-end", justifyContent: "center", maxHeight: 180, overflow: "hidden" }}>
                                    <span style={{ fontFamily: captionFont, fontSize: captionSize * 0.5, fontWeight: captionBold ? 700 : 400, color: `#${captionColor}`, textShadow: "0 2px 8px rgba(0,0,0,0.8)", textAlign: "center" }}>
                                        This is how your captions look
                                    </span>
                                </div>
                                <button className="btn btn-primary" onClick={burnCaptions} disabled={captionLoading}>
                                    {captionLoading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Rendering…</> : "🔥 Burn Captions"}
                                </button>
                            </div>
                        )}

                        {/* ── B-ROLL TAB ── */}
                        {activeTab === "broll" && (
                            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <input className="input" placeholder="Search stock video…" value={brollQuery}
                                        onChange={(e) => setBrollQuery(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && searchBroll()} style={{ flex: 1 }} />
                                    <button className="btn btn-primary btn-sm" onClick={searchBroll} disabled={brollLoading}>
                                        {brollLoading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : "🔍"}
                                    </button>
                                </div>
                                <p style={{ fontSize: 12, color: "var(--text-muted)" }}>
                                    Results from Pexels · Commercially licensed
                                </p>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
                                    {brollResults.map((v) => (
                                        <div key={v.id} className="glass" style={{ borderRadius: 10, overflow: "hidden", cursor: "pointer" }}
                                            data-tooltip={v.credit}>
                                            <img src={v.thumbnailUrl} alt={v.title} style={{ width: "100%", aspectRatio: "16/9", objectFit: "cover" }} />
                                            <div style={{ padding: "8px 10px", fontSize: 11, color: "var(--text-secondary)" }}>
                                                {v.duration}s · {v.credit.split(" on ")[0]}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* ── VOICE-OVER TAB ── */}
                        {activeTab === "voiceover" && (
                            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                                <div>
                                    <label className="label">Script</label>
                                    <textarea className="input" rows={5} value={voText} onChange={(e) => setVoText(e.target.value)}
                                        placeholder="Type the voice-over text…" />
                                    <p style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 4 }}>
                                        {voText.length} / 2000 characters
                                    </p>
                                </div>
                                <div>
                                    <label className="label">Voice Style</label>
                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                                        {VOICES.map((v) => (
                                            <div key={v} onClick={() => setVoVoice(v)}
                                                style={{ padding: "10px 12px", borderRadius: 8, border: `1px solid ${voVoice === v ? "var(--accent)" : "var(--border)"}`, background: voVoice === v ? "rgba(124,58,237,0.1)" : "transparent", cursor: "pointer", fontSize: 13, fontWeight: 500, textTransform: "capitalize", transition: "all 150ms" }}>
                                                {v}
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <button className="btn btn-primary" onClick={generateVoiceover} disabled={voLoading}>
                                    {voLoading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Generating…</> : "🎙️ Generate Voice-Over"}
                                </button>
                                {clip?.voiceoverUrl && (
                                    <audio controls src={clip.voiceoverUrl} style={{ width: "100%", borderRadius: 8 }} />
                                )}
                            </div>
                        )}

                        {/* ── ASPECT RATIO TAB ── */}
                        {activeTab === "aspect" && (
                            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                                <div>
                                    <label className="label">Aspect Ratio</label>
                                    <div style={{ display: "flex", gap: 10 }}>
                                        {ASPECT_RATIOS.map(({ key, label, icon }) => (
                                            <div key={key} onClick={() => setAspectRatio(key)}
                                                style={{ flex: 1, padding: "16px 10px", borderRadius: 10, border: `2px solid ${aspectRatio === key ? "var(--accent)" : "var(--border)"}`, background: aspectRatio === key ? "rgba(124,58,237,0.1)" : "transparent", cursor: "pointer", textAlign: "center", transition: "all 150ms" }}>
                                                <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
                                                <div style={{ fontWeight: 700, fontSize: 13 }}>{label}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                <button className="btn btn-primary" onClick={async () => {
                                    setAspectLoading(true); setMsg("");
                                    const res = await fetch("/api/clip", {
                                        method: "POST",
                                        headers: { "Content-Type": "application/json" },
                                        body: JSON.stringify({ clipId, videoPath: clip?.cloudinaryUrl ?? "", aspectRatio }),
                                    });
                                    if (res.ok) setMsg("✅ Re-render queued! Check back in a moment.");
                                    else setMsg("❌ Reframe failed.");
                                    setAspectLoading(false);
                                }} disabled={aspectLoading}>
                                    {aspectLoading ? <><span className="spinner" style={{ width: 16, height: 16 }} /> Reframing…</> : "📐 Apply & Re-render"}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
