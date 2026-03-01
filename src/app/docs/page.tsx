"use client";
import { useEffect, useState } from "react";
import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";

export default function ApiDocsPage() {
    const [spec, setSpec] = useState<object | null>(null);

    useEffect(() => {
        fetch("/api/docs/openapi.json")
            .then((r) => r.json())
            .then(setSpec);
    }, []);

    return (
        <div style={{ minHeight: "100dvh", background: "#0f0f1a" }}>
            {/* Header */}
            <div style={{ background: "rgba(124,58,237,0.08)", borderBottom: "1px solid rgba(124,58,237,0.2)", padding: "16px 32px", display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 22 }}>⚡</span>
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", fontWeight: 700, fontSize: 18, color: "#e2d9f3" }}>ClipForge API Docs</span>
                <span style={{ marginLeft: "auto", fontSize: 12, color: "rgba(255,255,255,0.4)" }}>OpenAPI 3.1</span>
            </div>

            {spec ? (
                <div className="swagger-wrapper">
                    <SwaggerUI spec={spec} deepLinking tryItOutEnabled />
                </div>
            ) : (
                <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "60vh" }}>
                    <span className="spinner" style={{ width: 36, height: 36 }} />
                </div>
            )}

            <style>{`
        .swagger-wrapper .swagger-ui { color: #e2d9f3; }
        .swagger-wrapper .swagger-ui .info .title { color: #a78bfa; }
        .swagger-wrapper .swagger-ui .opblock-tag { color: #c4b5fd; border-color: rgba(124,58,237,0.2); }
        .swagger-wrapper .swagger-ui .opblock.opblock-get .opblock-summary { background: rgba(6,182,212,0.08); border-color: rgba(6,182,212,0.3); }
        .swagger-wrapper .swagger-ui .opblock.opblock-post .opblock-summary { background: rgba(16,185,129,0.08); border-color: rgba(16,185,129,0.3); }
        .swagger-wrapper .swagger-ui .opblock.opblock-delete .opblock-summary { background: rgba(239,68,68,0.08); border-color: rgba(239,68,68,0.3); }
        .swagger-wrapper .swagger-ui .opblock.opblock-patch .opblock-summary { background: rgba(245,158,11,0.08); border-color: rgba(245,158,11,0.3); }
        .swagger-wrapper .swagger-ui input[type="text"], .swagger-wrapper .swagger-ui textarea { background: #1a1a2e; color: #e2d9f3; border-color: rgba(124,58,237,0.3); }
        .swagger-wrapper .swagger-ui .btn { background: #7c3aed; color: white; border: none; }
        .swagger-wrapper .swagger-ui .scheme-container { background: #13131f; padding: 16px; }
      `}</style>
        </div>
    );
}
