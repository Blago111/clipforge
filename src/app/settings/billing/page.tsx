"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface BillingInfo {
    plan: string;
    stripeCurrentPeriodEnd?: string;
}

const PLAN_CARDS = [
    {
        id: "FREE",
        name: "Free",
        price: "$0",
        period: "forever",
        color: "#6b7280",
        features: ["3 projects / month", "5 clips per project", "1 GB storage", "720p exports", "Watermark on clips"],
        cta: null,
    },
    {
        id: "PRO",
        name: "Pro",
        price: "$19",
        period: "/ month",
        color: "#7c3aed",
        features: ["Unlimited projects", "Unlimited clips", "50 GB storage", "1080p exports", "No watermark", "Brand templates", "Priority AI processing"],
        cta: "Upgrade to Pro",
        badge: "Most Popular",
    },
    {
        id: "TEAM",
        name: "Team",
        price: "$49",
        period: "/ month",
        color: "#06b6d4",
        features: ["Everything in Pro", "Up to 10 team members", "500 GB storage", "Team workspace & roles", "SSO (coming soon)", "SLA support"],
        cta: "Upgrade to Team",
    },
];

export default function BillingPage() {
    const [billing, setBilling] = useState<BillingInfo | null>(null);
    const [loading, setLoading] = useState(false);
    const [msg, setMsg] = useState("");

    useEffect(() => {
        fetch("/api/billing/info").then((r) => r.json()).then(setBilling).catch(() => null);
    }, []);

    const handleUpgrade = async (planId: string) => {
        setLoading(true);
        setMsg("");
        const res = await fetch("/api/billing/checkout", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ plan: planId }),
        });
        const d = await res.json();
        if (d.url) {
            window.location.href = d.url;
        } else {
            setMsg("❌ Failed to start checkout. Please try again.");
            setLoading(false);
        }
    };

    const handleManage = async () => {
        setLoading(true);
        const res = await fetch("/api/billing/portal", { method: "POST" });
        const d = await res.json();
        if (d.url) window.location.href = d.url;
        else { setMsg("❌ Could not open billing portal."); setLoading(false); }
    };

    const currentPlan = billing?.plan ?? "FREE";

    return (
        <div style={{ display: "flex", minHeight: "100dvh" }}>
            <aside style={{ width: 240, borderRight: "1px solid var(--border)", padding: "24px 16px", flexShrink: 0 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 14px", marginBottom: 24 }}>
                    <span style={{ fontSize: 22 }}>⚡</span>
                    <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 17 }}>ClipForge</span>
                </div>
                {[
                    { href: "/dashboard", icon: "🏠", label: "Dashboard" },
                    { href: "/calendar", icon: "📅", label: "Calendar" },
                    { href: "/templates", icon: "🎨", label: "Templates" },
                    { href: "/analytics", icon: "📊", label: "Analytics" },
                    { href: "/teams", icon: "👥", label: "Team" },
                    { href: "/settings/billing", icon: "💳", label: "Billing", active: true },
                    { href: "/docs", icon: "📖", label: "API Docs" },
                ].map((item) => (
                    <Link key={item.href} href={item.href} className={`nav-item${(item as { active?: boolean }).active ? " active" : ""}`}>
                        <span style={{ fontSize: 17 }}>{item.icon}</span> {item.label}
                    </Link>
                ))}
            </aside>

            <main style={{ flex: 1, overflow: "auto" }}>
                <div className="container" style={{ paddingTop: 40, paddingBottom: 80 }}>
                    <h1 className="page-title" style={{ marginBottom: 8 }}>Billing & Plans</h1>
                    <p style={{ color: "var(--text-secondary)", marginBottom: 40 }}>
                        Current plan: <strong style={{ color: "var(--text-primary)" }}>{currentPlan}</strong>
                        {billing?.stripeCurrentPeriodEnd && (
                            <> · Renews {new Date(billing.stripeCurrentPeriodEnd).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}</>
                        )}
                    </p>

                    {msg && (
                        <div style={{ padding: "12px 16px", borderRadius: 8, marginBottom: 24, fontSize: 13, background: msg.startsWith("❌") ? "rgba(239,68,68,0.08)" : "rgba(16,185,129,0.08)", border: `1px solid ${msg.startsWith("❌") ? "rgba(239,68,68,0.3)" : "rgba(16,185,129,0.3)"}` }}>
                            {msg}
                        </div>
                    )}

                    {/* Plan cards */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 20, marginBottom: 48 }}>
                        {PLAN_CARDS.map((plan) => {
                            const isCurrent = currentPlan === plan.id;
                            return (
                                <div
                                    key={plan.id}
                                    className="glass-card"
                                    style={{
                                        padding: 28,
                                        border: `1px solid ${isCurrent ? plan.color : "var(--border)"}`,
                                        position: "relative",
                                        transition: "transform 200ms, box-shadow 200ms",
                                    }}
                                >
                                    {plan.badge && (
                                        <div style={{ position: "absolute", top: -12, left: "50%", transform: "translateX(-50%)", background: plan.color, color: "white", fontSize: 11, fontWeight: 700, padding: "3px 12px", borderRadius: 20, whiteSpace: "nowrap" }}>
                                            {plan.badge}
                                        </div>
                                    )}
                                    {isCurrent && (
                                        <div style={{ position: "absolute", top: -12, right: 16, background: "rgba(255,255,255,0.1)", color: "white", fontSize: 11, fontWeight: 600, padding: "3px 10px", borderRadius: 20, border: "1px solid var(--border)" }}>
                                            ✔ Current
                                        </div>
                                    )}

                                    <div style={{ marginBottom: 20 }}>
                                        <div style={{ fontSize: 13, fontWeight: 600, color: plan.color, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>{plan.name}</div>
                                        <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                                            <span style={{ fontSize: 36, fontWeight: 800, fontFamily: "'Space Grotesk', sans-serif", color: "var(--text-primary)" }}>{plan.price}</span>
                                            <span style={{ fontSize: 14, color: "var(--text-muted)" }}>{plan.period}</span>
                                        </div>
                                    </div>

                                    <ul style={{ listStyle: "none", margin: "0 0 24px", padding: 0, display: "flex", flexDirection: "column", gap: 8 }}>
                                        {plan.features.map((f) => (
                                            <li key={f} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text-secondary)" }}>
                                                <span style={{ color: plan.color, fontSize: 14 }}>✓</span> {f}
                                            </li>
                                        ))}
                                    </ul>

                                    {plan.cta && !isCurrent ? (
                                        <button
                                            className="btn btn-primary"
                                            style={{ width: "100%", background: plan.color }}
                                            onClick={() => handleUpgrade(plan.id)}
                                            disabled={loading}
                                        >
                                            {loading ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Processing…</> : plan.cta}
                                        </button>
                                    ) : isCurrent && currentPlan !== "FREE" ? (
                                        <button className="btn btn-secondary" style={{ width: "100%" }} onClick={handleManage} disabled={loading}>
                                            Manage Billing
                                        </button>
                                    ) : isCurrent ? (
                                        <button className="btn btn-secondary" style={{ width: "100%", opacity: 0.5 }} disabled>
                                            Current Plan
                                        </button>
                                    ) : null}
                                </div>
                            );
                        })}
                    </div>

                    {/* FAQ */}
                    <div className="glass-card" style={{ padding: 32 }}>
                        <h2 style={{ fontWeight: 700, fontSize: 18, marginBottom: 20 }}>Frequently Asked Questions</h2>
                        {[
                            { q: "Can I cancel anytime?", a: "Yes — cancel from the Billing Portal at any time. You'll retain access until the end of your paid period." },
                            { q: "Is my payment info secure?", a: "Yes. All payments are processed by Stripe. We never store your card details." },
                            { q: "Can I switch plans?", a: "Absolutely. Upgrading is instant; downgrading takes effect at the next billing cycle." },
                            { q: "What happens to my projects if I downgrade?", a: "Your existing projects are preserved. New project creation is limited to the Free tier quota." },
                        ].map(({ q, a }) => (
                            <div key={q} style={{ borderTop: "1px solid var(--border)", paddingTop: 16, marginTop: 16 }}>
                                <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 6 }}>{q}</div>
                                <div style={{ fontSize: 13, color: "var(--text-secondary)" }}>{a}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
}
