"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface TeamMember {
    id: string;
    role: string;
    user: { id: string; name?: string; email?: string; image?: string };
}
interface PendingInvite {
    id: string;
    email: string;
    role: string;
    expiresAt: string;
}
interface Team {
    id: string;
    name: string;
    logoUrl?: string;
    members: TeamMember[];
    invites: PendingInvite[];
}

const ROLE_BADGE: Record<string, { cls: string; label: string }> = {
    OWNER: { cls: "badge-purple", label: "Owner" },
    EDITOR: { cls: "badge-cyan", label: "Editor" },
    VIEWER: { cls: "badge-gold", label: "Viewer" },
};

export default function TeamsPage() {
    const [myTeams, setMyTeams] = useState<(Team & { role: string })[]>([]);
    const [selectedTeam, setSelectedTeam] = useState<Team | null>(null);
    const [myRole, setMyRole] = useState<string>("VIEWER");
    const [loading, setLoading] = useState(true);
    const [creating, setCreating] = useState(false);
    const [newTeamName, setNewTeamName] = useState("");
    const [inviteEmail, setInviteEmail] = useState("");
    const [inviteRole, setInviteRole] = useState("EDITOR");
    const [msg, setMsg] = useState("");

    const fetchTeams = async () => {
        const res = await fetch("/api/teams");
        const d = await res.json();
        setMyTeams(d.teams ?? []);
        setLoading(false);
    };

    const fetchTeam = async (id: string) => {
        const res = await fetch(`/api/teams/${id}`);
        const d = await res.json();
        setSelectedTeam(d.team);
        setMyRole(d.myRole);
    };

    useEffect(() => { fetchTeams(); }, []);

    const createTeam = async () => {
        if (!newTeamName) return;
        const res = await fetch("/api/teams", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: newTeamName }) });
        const d = await res.json();
        setCreating(false);
        setNewTeamName("");
        await fetchTeams();
        if (d.team) await fetchTeam(d.team.id);
        setMsg("✅ Team created!");
    };

    const sendInvite = async () => {
        if (!inviteEmail || !selectedTeam) return;
        const res = await fetch(`/api/teams/${selectedTeam.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: inviteEmail, role: inviteRole }) });
        if (res.ok) {
            setMsg(`✅ Invite sent to ${inviteEmail}`);
            setInviteEmail("");
            await fetchTeam(selectedTeam.id);
        } else {
            setMsg("❌ Failed to send invite.");
        }
    };

    const removeMember = async (memberId: string) => {
        if (!selectedTeam) return;
        await fetch(`/api/teams/${selectedTeam.id}?memberId=${memberId}`, { method: "DELETE" });
        await fetchTeam(selectedTeam.id);
    };

    const cancelInvite = async (inviteId: string) => {
        if (!selectedTeam) return;
        await fetch(`/api/teams/${selectedTeam.id}?inviteId=${inviteId}`, { method: "DELETE" });
        await fetchTeam(selectedTeam.id);
    };

    const isOwner = myRole === "OWNER";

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
                    { href: "/analytics", icon: "📊", label: "Analytics" },
                    { href: "/teams", icon: "👥", label: "Team", active: true },
                ].map((item) => (
                    <Link key={item.href} href={item.href} className={`nav-item${(item as { active?: boolean }).active ? " active" : ""}`}>
                        <span style={{ fontSize: 17 }}>{item.icon}</span> {item.label}
                    </Link>
                ))}
            </aside>

            <main style={{ flex: 1, overflow: "auto" }}>
                <div className="container" style={{ paddingTop: 40, paddingBottom: 60 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
                        <h1 className="page-title">Team Workspace</h1>
                        <button className="btn btn-primary" onClick={() => setCreating(true)}>➕ New Team</button>
                    </div>

                    {msg && (
                        <div style={{ padding: "10px 16px", borderRadius: 8, marginBottom: 20, fontSize: 13, background: msg.startsWith("✅") ? "rgba(16,185,129,0.1)" : "rgba(239,68,68,0.1)", border: `1px solid ${msg.startsWith("✅") ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`, color: msg.startsWith("✅") ? "var(--success)" : "var(--danger)" }}>
                            {msg}
                        </div>
                    )}

                    {/* Create team */}
                    {creating && (
                        <div className="glass-card" style={{ padding: 24, marginBottom: 24 }}>
                            <h3 style={{ fontWeight: 700, marginBottom: 16 }}>Create a New Team</h3>
                            <div style={{ display: "flex", gap: 10 }}>
                                <input className="input" placeholder="Team name…" value={newTeamName} onChange={(e) => setNewTeamName(e.target.value)} style={{ flex: 1 }} onKeyDown={(e) => e.key === "Enter" && createTeam()} />
                                <button className="btn btn-primary" onClick={createTeam}>Create</button>
                                <button className="btn btn-secondary" onClick={() => setCreating(false)}>Cancel</button>
                            </div>
                        </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "260px 1fr", gap: 24 }}>
                        {/* Team list sidebar */}
                        <div>
                            <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.05em", marginBottom: 10 }}>Your Teams</div>
                            {loading ? <span className="spinner" style={{ width: 20, height: 20 }} /> : myTeams.map((team) => (
                                <div
                                    key={team.id}
                                    onClick={() => fetchTeam(team.id)}
                                    style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", borderRadius: 10, cursor: "pointer", background: selectedTeam?.id === team.id ? "rgba(124,58,237,0.1)" : "transparent", border: `1px solid ${selectedTeam?.id === team.id ? "var(--accent)" : "transparent"}`, marginBottom: 6, transition: "all 150ms" }}
                                >
                                    <div style={{ width: 36, height: 36, borderRadius: 8, background: "var(--bg-card)", border: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                                        {team.logoUrl ? <img src={team.logoUrl} style={{ width: "100%", objectFit: "cover", borderRadius: 8 }} /> : "👥"}
                                    </div>
                                    <div>
                                        <div style={{ fontWeight: 600, fontSize: 14 }}>{team.name}</div>
                                        <span className={`badge ${ROLE_BADGE[team.role]?.cls ?? "badge-purple"}`} style={{ fontSize: 10 }}>{ROLE_BADGE[team.role]?.label}</span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Team detail */}
                        {selectedTeam ? (
                            <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
                                {/* Members */}
                                <div className="glass-card" style={{ padding: 24 }}>
                                    <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>👥 Members ({selectedTeam.members.length})</h2>
                                    {selectedTeam.members.map((m) => {
                                        const rb = ROLE_BADGE[m.role] ?? ROLE_BADGE.VIEWER;
                                        return (
                                            <div key={m.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 0", borderBottom: "1px solid var(--border)" }}>
                                                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                                                    <div style={{ width: 36, height: 36, borderRadius: "50%", background: "var(--bg-card)", border: "1px solid var(--border)", overflow: "hidden", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                                                        {m.user.image ? <img src={m.user.image} style={{ width: "100%", objectFit: "cover" }} /> : "👤"}
                                                    </div>
                                                    <div>
                                                        <div style={{ fontWeight: 500, fontSize: 14 }}>{m.user.name ?? m.user.email ?? "Unknown"}</div>
                                                        <div style={{ fontSize: 12, color: "var(--text-muted)" }}>{m.user.email}</div>
                                                    </div>
                                                </div>
                                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                    <span className={`badge ${rb.cls}`}>{rb.label}</span>
                                                    {isOwner && m.role !== "OWNER" && (
                                                        <button className="btn btn-danger btn-sm" onClick={() => removeMember(m.user.id)}>Remove</button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>

                                {/* Invite */}
                                {isOwner && (
                                    <div className="glass-card" style={{ padding: 24 }}>
                                        <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 16 }}>✉️ Invite Someone</h2>
                                        <div style={{ display: "flex", gap: 8 }}>
                                            <input className="input" type="email" placeholder="colleague@example.com" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} style={{ flex: 2 }} />
                                            <select className="input select" value={inviteRole} onChange={(e) => setInviteRole(e.target.value)} style={{ flex: 1 }}>
                                                <option value="EDITOR">Editor</option>
                                                <option value="VIEWER">Viewer</option>
                                            </select>
                                            <button className="btn btn-primary" onClick={sendInvite}>Send Invite</button>
                                        </div>

                                        {/* Pending invites */}
                                        {selectedTeam.invites.length > 0 && (
                                            <div style={{ marginTop: 20 }}>
                                                <div style={{ fontSize: 12, color: "var(--text-muted)", textTransform: "uppercase", marginBottom: 10 }}>Pending Invites</div>
                                                {selectedTeam.invites.map((inv) => (
                                                    <div key={inv.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                                                        <div>
                                                            <span style={{ fontSize: 13 }}>{inv.email}</span>
                                                            <span className="badge badge-gold" style={{ marginLeft: 8, fontSize: 10 }}>{inv.role}</span>
                                                        </div>
                                                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                            <span style={{ fontSize: 11, color: "var(--text-muted)" }}>Expires {new Date(inv.expiresAt).toLocaleDateString()}</span>
                                                            <button className="btn btn-danger btn-sm" onClick={() => cancelInvite(inv.id)}>Cancel</button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="glass-card" style={{ padding: 48, textAlign: "center" }}>
                                <div style={{ fontSize: 48, marginBottom: 12 }}>👥</div>
                                <p style={{ color: "var(--text-secondary)" }}>Select a team from the left to manage members and invites.</p>
                            </div>
                        )}
                    </div>
                </div>
            </main>
        </div>
    );
}
