"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface Template {
    id: string;
    name: string;
    logoUrl?: string;
    primaryColor: string;
    fontFamily: string;
    fontColor: string;
    captionPosition?: string;
    captionAnimation?: string;
    createdAt: string;
}

const FONTS = ["Inter", "Space Grotesk", "Roboto", "Montserrat", "Oswald", "Anton"];
const ANIMATIONS = [
    { key: "highlight", label: "🌟 Highlight" },
    { key: "pop", label: "💥 Pop" },
    { key: "none", label: "⬛ None" },
];
const POSITIONS = [
    { key: "top", label: "⬆ Top" },
    { key: "middle", label: "⬛ Middle" },
    { key: "bottom", label: "⬇ Bottom" },
];

function TemplatePreview({ t }: { t: Partial<Template> }) {
    return (
        <div style={{ aspectRatio: "9/16", background: "linear-gradient(160deg,#1a1a2e 0%,#16213e 100%)", borderRadius: 12, position: "relative", overflow: "hidden", maxHeight: 200, display: "flex", alignItems: "flex-end", justifyContent: "center", padding: 12 }}>
            {/* Logo placeholder */}
            <div style={{ position: "absolute", top: 12, right: 12, width: 32, height: 32, borderRadius: 6, background: t.primaryColor ?? "#7c3aed", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>
                {t.logoUrl ? <img src={t.logoUrl} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6 }} /> : "⚡"}
            </div>
            {/* Caption preview */}
            <span style={{ fontFamily: t.fontFamily ?? "Inter", color: t.fontColor ?? "#fff", fontSize: 13, fontWeight: 700, textAlign: "center", textShadow: "0 2px 8px rgba(0,0,0,0.9)" }}>
                Sample caption text here
            </span>
        </div>
    );
}

export default function TemplatesPage() {
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [editing, setEditing] = useState<Partial<Template> | null>(null);
    const [saveLoading, setSaveLoading] = useState(false);
    const [msg, setMsg] = useState("");

    const fetch_ = async () => {
        setLoading(true);
        const res = await fetch("/api/templates");
        const d = await res.json();
        setTemplates(d.templates ?? []);
        setLoading(false);
    };

    useEffect(() => { fetch_(); }, []);

    const handleSave = async () => {
        if (!editing?.name) { setMsg("Name is required."); return; }
        setSaveLoading(true);
        const url = editing.id ? `/api/templates/${editing.id}` : "/api/templates";
        const method = editing.id ? "PATCH" : "POST";
        await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(editing) });
        setEditing(null);
        setMsg("✅ Template saved!");
        await fetch_();
        setSaveLoading(false);
    };

    const handleDelete = async (id: string) => {
        await fetch(`/api/templates/${id}`, { method: "DELETE" });
        setMsg("✅ Deleted.");
        await fetch_();
    };

    const { name = "", primaryColor = "#7c3aed", fontFamily = "Inter", fontColor = "#ffffff", captionPosition = "bottom", captionAnimation = "highlight" } = editing ?? {};

    return (
        <div style={{ display: "flex", minHeight: "100dvh" }}>
            {/* Sidebar */}
            <aside style={{ width: 240, borderRight: "1px solid var(--border)", padding: "24px 16px", flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", marginBottom: 24 }}>
                    <span style={{ fontSize: 22 }}>⚡</span>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 17 }}>ClipForge</span>
                </div>
                {[
                    { href: "/dashboard", icon: "🏠", label: "Dashboard" },
                    { href: "/projects/new", icon: "➕", label: "New Project" },
                    { href: "/calendar", icon: "📅", label: "Calendar" },
                    { href: "/templates", icon: "🎨", label: "Templates", active: true },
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
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                        <div>
                            <h1 className="page-title">Brand Templates</h1>
                            <p style={{ color: "var(--text-secondary)", fontSize: 14, marginTop: 4 }}>
                                Save your brand colors, fonts, and caption styles.
                            </p>
                        </div>
                        <button className="btn btn-primary" onClick={() => { setEditing({ primaryColor: "#7c3aed", fontFamily: "Inter", fontColor: "#ffffff", captionPosition: "bottom", captionAnimation: "highlight" }); setCreating(true); }}>
                            ✨ New Template
                        </button>
                    </div>

                    {msg && (
                        <div style={{ background: msg.startsWith("✅") ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)", border: `1px solid ${msg.startsWith("✅") ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`, borderRadius: 8, padding: "10px 16px", marginBottom: 24, fontSize: 13, color: msg.startsWith("✅") ? "var(--success)" : "var(--danger)" }}>
                            {msg}
                        </div>
                    )}

                    {/* Editor panel */}
                    {editing && (
                        <div className="glass-card" style={{ padding: 28, marginBottom: 32, display: "grid", gridTemplateColumns: "1fr 260px", gap: 32 }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
                                <h2 style={{ fontWeight: 700, fontSize: 18 }}>{editing.id ? "Edit Template" : "New Template"}</h2>

                                <div>
                                    <label className="label">Template Name</label>
                                    <input className="input" placeholder="e.g. My Brand" value={name} onChange={(e) => setEditing((p) => ({ ...p, name: e.target.value }))} />
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                                    <div>
                                        <label className="label">Primary Color</label>
                                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                            <input type="color" value={primaryColor} onChange={(e) => setEditing((p) => ({ ...p, primaryColor: e.target.value }))} style={{ width: 44, height: 36, border: "1px solid var(--border)", borderRadius: 8, cursor: "pointer", padding: 2, background: "var(--bg-card)" }} />
                                            <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{primaryColor}</span>
                                        </div>
                                    </div>
                                    <div>
                                        <label className="label">Caption Color</label>
                                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                            <input type="color" value={fontColor} onChange={(e) => setEditing((p) => ({ ...p, fontColor: e.target.value }))} style={{ width: 44, height: 36, border: "1px solid var(--border)", borderRadius: 8, cursor: "pointer", padding: 2, background: "var(--bg-card)" }} />
                                            <span style={{ fontSize: 13, color: "var(--text-secondary)" }}>{fontColor}</span>
                                        </div>
                                    </div>
                                </div>
                                <div>
                                    <label className="label">Font Family</label>
                                    <select className="input select" value={fontFamily} onChange={(e) => setEditing((p) => ({ ...p, fontFamily: e.target.value }))}>
                                        {FONTS.map((f) => <option key={f}>{f}</option>)}
                                    </select>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
                                    <div>
                                        <label className="label">Caption Position</label>
                                        <div style={{ display: "flex", gap: 6 }}>
                                            {POSITIONS.map(({ key, label }) => (
                                                <div key={key} onClick={() => setEditing((p) => ({ ...p, captionPosition: key }))}
                                                    style={{ flex: 1, padding: "8px 6px", borderRadius: 8, border: `1px solid ${captionPosition === key ? "var(--accent)" : "var(--border)"}`, background: captionPosition === key ? "rgba(124,58,237,0.1)" : "transparent", cursor: "pointer", textAlign: "center", fontSize: 11 }}>
                                                    {label}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    <div>
                                        <label className="label">Animation</label>
                                        <div style={{ display: "flex", gap: 6 }}>
                                            {ANIMATIONS.map(({ key, label }) => (
                                                <div key={key} onClick={() => setEditing((p) => ({ ...p, captionAnimation: key }))}
                                                    style={{ flex: 1, padding: "8px 6px", borderRadius: 8, border: `1px solid ${captionAnimation === key ? "var(--accent)" : "var(--border)"}`, background: captionAnimation === key ? "rgba(124,58,237,0.1)" : "transparent", cursor: "pointer", textAlign: "center", fontSize: 11 }}>
                                                    {label}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <button className="btn btn-secondary" onClick={() => { setEditing(null); setCreating(false); }} style={{ flex: 1 }}>Cancel</button>
                                    <button className="btn btn-primary" onClick={handleSave} disabled={saveLoading} style={{ flex: 2 }}>
                                        {saveLoading ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Saving…</> : "💾 Save Template"}
                                    </button>
                                </div>
                            </div>
                            <div>
                                <label className="label" style={{ marginBottom: 12 }}>Live Preview</label>
                                <TemplatePreview t={editing} />
                            </div>
                        </div>
                    )}

                    {/* Templates grid */}
                    {loading ? (
                        <div style={{ display: "flex", justifyContent: "center", padding: 60 }}>
                            <span className="spinner" style={{ width: 32, height: 32 }} />
                        </div>
                    ) : templates.length === 0 && !editing ? (
                        <div className="glass-card" style={{ padding: 56, textAlign: "center" }}>
                            <div style={{ fontSize: 48, marginBottom: 12 }}>🎨</div>
                            <h2 style={{ fontWeight: 700, marginBottom: 8 }}>No templates yet</h2>
                            <p style={{ color: "var(--text-secondary)", marginBottom: 24 }}>Create your first brand template to keep clips consistent.</p>
                            <button className="btn btn-primary btn-lg" onClick={() => setEditing({ primaryColor: "#7c3aed", fontFamily: "Inter", fontColor: "#ffffff", captionPosition: "bottom", captionAnimation: "highlight" })}>
                                ✨ Create First Template
                            </button>
                        </div>
                    ) : (
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 20 }}>
                            {templates.map((t) => (
                                <div key={t.id} className="glass-card" style={{ padding: 18 }}>
                                    <TemplatePreview t={t} />
                                    <div style={{ marginTop: 14 }}>
                                        <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>{t.name}</div>
                                        <div style={{ fontSize: 12, color: "var(--text-secondary)", marginBottom: 14 }}>
                                            {t.fontFamily} · {t.captionAnimation}
                                        </div>
                                        <div style={{ display: "flex", gap: 8 }}>
                                            <button className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={() => setEditing(t)}>✏️ Edit</button>
                                            <button className="btn btn-danger btn-sm" onClick={() => handleDelete(t.id)}>🗑</button>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
