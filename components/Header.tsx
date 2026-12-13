"use client";

import { useEffect, useState } from "react";
import { Sparkles, Database } from "lucide-react";

interface HeaderProps {
  title?: string;
  subtitle?: string;
}

export function Header({ title = "Editorial Dashboard", subtitle = "TrustValue Headless Engine" }: HeaderProps) {
  const [apiStatus, setApiStatus] = useState<"checking" | "connected" | "offline">("checking");

  useEffect(() => {
    fetch("/api/backend/health/ready")
      .then((r) => setApiStatus(r.ok ? "connected" : "offline"))
      .catch(() => setApiStatus("offline"));
  }, []);

  return (
    <header style={{
      height: "70px",
      position: "sticky",
      top: 0,
      zIndex: 40,
      backdropFilter: "blur(12px)",
      backgroundColor: "rgba(15, 23, 42, 0.88)",
      borderBottom: "1px solid var(--border-subtle)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      padding: "0 36px",
      flexShrink: 0,
    }}>
      <div>
        <h1 style={{ fontSize: "18px", fontWeight: 700, letterSpacing: "-0.3px", color: "var(--text-primary)" }}>
          {title}
        </h1>
        <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
          {subtitle}
        </p>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        {/* Backend + Local SQL Status Pill */}
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          padding: "6px 12px",
          borderRadius: "99px",
          backgroundColor: apiStatus === "offline" ? "rgba(244,63,94,0.1)" : "rgba(16,185,129,0.1)",
          border: apiStatus === "offline" ? "1px solid rgba(244,63,94,0.3)" : "1px solid rgba(16,185,129,0.25)",
          color: apiStatus === "offline" ? "#fda4af" : "#34d399",
          fontSize: "12px",
          fontWeight: 500,
        }}>
          <Database size={13} />
          {apiStatus === "connected"
            ? "Backend API + Local SQL: Connected"
            : apiStatus === "offline"
            ? "Backend API: Offline"
            : "Checking Backend API..."}
        </div>

        {/* Subdomain Pill */}
        <div style={{
          display: "inline-flex",
          alignItems: "center",
          gap: "6px",
          padding: "6px 12px",
          borderRadius: "99px",
          backgroundColor: "var(--bg-main)",
          border: "1px solid var(--border-strong)",
          color: "var(--text-secondary)",
          fontSize: "12px",
        }}>
          <Sparkles size={14} color="var(--accent-blue)" />
          Subdomain: cms.trustvalue.ai
        </div>
      </div>
    </header>
  );
}
