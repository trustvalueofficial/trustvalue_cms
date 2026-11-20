"use client";

import { SeoAuditStats } from "../../lib/types";
import { CheckCircle2, AlertTriangle, XCircle, FileSearch, ShieldAlert } from "lucide-react";

interface SeoStatsSummaryProps {
  stats: SeoAuditStats;
  onFilterMissingOnly?: () => void;
  isFilterMissingActive?: boolean;
}

export function SeoStatsSummary({
  stats,
  onFilterMissingOnly,
  isFilterMissingActive = false,
}: SeoStatsSummaryProps) {
  const avgScoreColor =
    stats.averageScore >= 80
      ? "var(--accent-emerald)"
      : stats.averageScore >= 55
      ? "var(--accent-amber)"
      : "var(--accent-rose)";

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
        gap: "16px",
        marginBottom: "24px",
      }}
    >
      {/* 1. Total Audited Pages */}
      <div
        className="card"
        style={{
          background: "linear-gradient(145deg, var(--bg-surface), #131f38)",
          border: "1px solid var(--border-subtle)",
          padding: "18px 20px",
          borderRadius: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
          <span style={{ fontSize: "13px", color: "var(--text-secondary)", fontWeight: 500 }}>
            Audited URL Inventory
          </span>
          <FileSearch size={18} color="var(--accent-blue)" />
        </div>
        <div style={{ fontSize: "28px", fontWeight: 800, color: "var(--text-primary)" }}>
          {stats.totalPages}
        </div>
        <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
          {stats.byType.blog || 0} Blogs · {stats.byType.sector || 0} Sectors · {stats.byType.category || 0} Categories · {stats.byType.brand || 0} Brands · {stats.byType.offering || 0} Offerings
        </div>
      </div>

      {/* 2. Average SEO Health */}
      <div
        className="card"
        style={{
          background: "linear-gradient(145deg, var(--bg-surface), #131f38)",
          border: "1px solid var(--border-subtle)",
          padding: "18px 20px",
          borderRadius: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
          <span style={{ fontSize: "13px", color: "var(--text-secondary)", fontWeight: 500 }}>
            Average Blueprint Health
          </span>
          <div
            style={{
              width: "12px",
              height: "12px",
              borderRadius: "50%",
              backgroundColor: avgScoreColor,
              boxShadow: `0 0 8px ${avgScoreColor}`,
            }}
          />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
          <span style={{ fontSize: "28px", fontWeight: 800, color: avgScoreColor }}>
            {stats.averageScore}%
          </span>
          <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>Across all pages</span>
        </div>
        <div style={{ height: "4px", background: "var(--border-subtle)", borderRadius: "4px", marginTop: "8px", overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${stats.averageScore}%`,
              backgroundColor: avgScoreColor,
            }}
          />
        </div>
      </div>

      {/* 3. Pages with Missing Elements (Red Box Highlight Counter) */}
      <div
        onClick={onFilterMissingOnly}
        className="card"
        style={{
          background: isFilterMissingActive
            ? "linear-gradient(145deg, rgba(239, 68, 68, 0.2), rgba(239, 68, 68, 0.08))"
            : "linear-gradient(145deg, var(--bg-surface), rgba(239, 68, 68, 0.05))",
          border: isFilterMissingActive ? "1px solid #ef4444" : "1px solid rgba(239, 68, 68, 0.3)",
          padding: "18px 20px",
          borderRadius: "12px",
          cursor: "pointer",
          transition: "all 0.2s ease",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
          <span style={{ fontSize: "13px", color: "#fca5a5", fontWeight: 600 }}>
            Pages with Missing Items
          </span>
          <ShieldAlert size={18} color="#ef4444" />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
          <span style={{ fontSize: "28px", fontWeight: 800, color: "#ef4444" }}>
            {stats.pagesWithMissingItems}
          </span>
          <span style={{ fontSize: "12px", color: "#f87171" }}>
            {isFilterMissingActive ? "✓ Active Filter (Red Boxes)" : "Click to view red boxes"}
          </span>
        </div>
        <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px" }}>
          Missing title, description, schema, H1, or direct answer
        </div>
      </div>

      {/* 4. Index-Ready Pages */}
      <div
        className="card"
        style={{
          background: "linear-gradient(145deg, var(--bg-surface), #131f38)",
          border: "1px solid var(--border-subtle)",
          padding: "18px 20px",
          borderRadius: "12px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
          <span style={{ fontSize: "13px", color: "var(--text-secondary)", fontWeight: 500 }}>
            Index Eligibility Gate
          </span>
          <CheckCircle2 size={18} color="var(--accent-emerald)" />
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: "8px" }}>
          <span style={{ fontSize: "28px", fontWeight: 800, color: "var(--accent-emerald)" }}>
            {stats.indexReadyPages}
          </span>
          <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
            / {stats.totalPages} Index-Ready
          </span>
        </div>
        <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
          {stats.borderlinePages} Borderline · {stats.needsFixPages} Need Fix (noindex)
        </div>
      </div>
    </div>
  );
}
