"use client";

import { AuditedPage } from "../../lib/types";
import {
  XCircle,
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Edit,
  Eye,
  FileCode,
  Tag,
  FolderTree,
  Building2,
  Package,
  Layers,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";
import { FRONTEND_URL } from "../../lib/config";

interface PageSeoCardProps {
  page: AuditedPage;
  onInspect: (page: AuditedPage) => void;
}

export function PageSeoCard({ page, onInspect }: PageSeoCardProps) {
  // Color configuration based on score
  const scoreColor =
    page.score >= 80
      ? "var(--accent-emerald)"
      : page.score >= 55
      ? "var(--accent-amber)"
      : "var(--accent-rose)";

  const verdictBg =
    page.verdict === "Index it"
      ? "rgba(16, 185, 129, 0.12)"
      : page.verdict === "Borderline"
      ? "rgba(245, 158, 11, 0.12)"
      : "rgba(239, 68, 68, 0.12)";

  const verdictBorder =
    page.verdict === "Index it"
      ? "1px solid rgba(16, 185, 129, 0.3)"
      : page.verdict === "Borderline"
      ? "1px solid rgba(245, 158, 11, 0.3)"
      : "1px solid rgba(239, 68, 68, 0.4)";

  // Type Icon and Color
  const getTypeBadge = (type: string) => {
    switch (type) {
      case "blog":
        return { label: "BLOG", icon: <Tag size={12} />, bg: "rgba(59, 130, 246, 0.15)", text: "#60a5fa" };
      case "sector":
        return { label: "SECTOR HUB", icon: <Layers size={12} />, bg: "rgba(139, 92, 246, 0.15)", text: "#a78bfa" };
      case "category":
        return { label: "CATEGORY", icon: <FolderTree size={12} />, bg: "rgba(14, 165, 233, 0.15)", text: "#38bdf8" };
      case "brand":
        return { label: "BRAND", icon: <Building2 size={12} />, bg: "rgba(245, 158, 11, 0.15)", text: "#fbbf24" };
      case "offering":
        return { label: "PRODUCT PLAN", icon: <Package size={12} />, bg: "rgba(16, 185, 129, 0.15)", text: "#34d399" };
      default:
        return { label: type.toUpperCase(), icon: <Tag size={12} />, bg: "rgba(148, 163, 184, 0.15)", text: "#94a3b8" };
    }
  };

  const typeBadge = getTypeBadge(page.type);
  const liveFrontendUrl = `${FRONTEND_URL}${page.url}`;
  const missingKeys = page.missingItems.map((m) => m.id).join(",");
  const editHref = `${page.editUrl}${page.editUrl.includes("?") ? "&" : "?"}highlightMissing=true${missingKeys ? `&missing=${missingKeys}` : ""}`;

  return (
    <div
      className="card"
      style={{
        backgroundColor: "var(--bg-surface)",
        border: page.missingItems.length > 0 ? "1px solid rgba(239, 68, 68, 0.35)" : "1px solid var(--border-subtle)",
        borderRadius: "12px",
        padding: "20px",
        marginBottom: "14px",
        transition: "all 0.2s ease",
        position: "relative",
      }}
    >
      {/* Top Meta Header: Type, Sector, Score */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px", marginBottom: "10px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          {/* Type Badge */}
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              padding: "3px 10px",
              borderRadius: "6px",
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.5px",
              backgroundColor: typeBadge.bg,
              color: typeBadge.text,
              border: `1px solid ${typeBadge.text}33`,
            }}
          >
            {typeBadge.icon}
            {typeBadge.label}
          </span>

          {/* Sector Badge */}
          {page.sectorName && (
            <span
              style={{
                fontSize: "12px",
                color: "var(--text-secondary)",
                backgroundColor: "var(--bg-main)",
                padding: "2px 8px",
                borderRadius: "6px",
                border: "1px solid var(--border-subtle)",
              }}
            >
              Sector: <b style={{ color: "var(--text-primary)" }}>{page.sectorName}</b>
            </span>
          )}

          {/* Brand Badge */}
          {page.brandName && (
            <span
              style={{
                fontSize: "12px",
                color: "var(--text-secondary)",
                backgroundColor: "var(--bg-main)",
                padding: "2px 8px",
                borderRadius: "6px",
                border: "1px solid var(--border-subtle)",
              }}
            >
              Brand: <b style={{ color: "var(--text-primary)" }}>{page.brandName}</b>
            </span>
          )}

          {/* Category Badge */}
          {page.categoryName && (
            <span
              style={{
                fontSize: "12px",
                color: "var(--text-secondary)",
                backgroundColor: "var(--bg-main)",
                padding: "2px 8px",
                borderRadius: "6px",
                border: "1px solid var(--border-subtle)",
              }}
            >
              Category: <b style={{ color: "var(--text-primary)" }}>{page.categoryName}</b>
            </span>
          )}
        </div>

        {/* Score & Verdict Badges */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              borderRadius: "8px",
              fontSize: "12px",
              fontWeight: 700,
              backgroundColor: verdictBg,
              color: scoreColor,
              border: verdictBorder,
            }}
          >
            <span>{page.verdict}</span>
            <span style={{ fontSize: "13px", fontWeight: 800 }}>({page.score}/100)</span>
          </span>
        </div>
      </div>

      {/* Main Title & URL */}
      <div style={{ marginBottom: "12px" }}>
        <h3
          onClick={() => onInspect(page)}
          style={{
            fontSize: "16px",
            fontWeight: 700,
            color: "var(--text-primary)",
            marginBottom: "4px",
            cursor: "pointer",
            display: "inline-block",
          }}
        >
          {page.title || <span style={{ color: "#ef4444", fontStyle: "italic" }}>[Missing Title Tag]</span>}
        </h3>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "var(--text-muted)" }}>
          <span style={{ fontFamily: "monospace", color: "var(--accent-blue)" }}>{page.url}</span>
          <span>·</span>
          <span>Title: {page.charCountTitle} chars (~{page.pixelWidthTitle}px)</span>
          <span>·</span>
          <span>Desc: {page.charCountDesc} chars (~{page.pixelWidthDesc}px)</span>
          <span>·</span>
          <span>Schema: <code>{page.jsonLdType}</code></span>
        </div>
      </div>

      {/* Description Snippet Preview */}
      {page.description ? (
        <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.5, marginBottom: "12px" }}>
          {page.description}
        </p>
      ) : (
        <p style={{ fontSize: "13px", color: "#f87171", fontStyle: "italic", marginBottom: "12px" }}>
          ⚠️ Meta description is empty. Search engine bots will scrape arbitrary body text.
        </p>
      )}

      {/* ========================================================================= */}
      {/* USER REQUIREMENT: RED BOX HIGHLIGHT IF SOMETHING IS MISSING               */}
      {/* ========================================================================= */}
      {page.missingItems.length > 0 && (
        <div
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.08)",
            border: "1px solid rgba(239, 68, 68, 0.4)",
            borderRadius: "8px",
            padding: "12px 14px",
            marginBottom: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "8px" }}>
            <XCircle size={15} color="#ef4444" />
            <span style={{ fontSize: "12px", fontWeight: 700, color: "#fca5a5", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              🚨 Missing Requirements ({page.missingItems.length}) — Red Box Alert
            </span>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {page.missingItems.map((item) => (
              <div
                key={item.id}
                title={item.recommendation}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  backgroundColor: "rgba(239, 68, 68, 0.18)",
                  border: "1px solid #ef4444",
                  color: "#fca5a5",
                  padding: "5px 10px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  boxShadow: "0 1px 4px rgba(239, 68, 68, 0.15)",
                }}
              >
                <span style={{ color: "#ef4444" }}>❌</span>
                <span>{item.message}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Warning Boxes */}
      {page.warningItems.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", marginBottom: "14px" }}>
          {page.warningItems.map((item) => (
            <div
              key={item.id}
              title={item.recommendation}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
                backgroundColor: "rgba(245, 158, 11, 0.12)",
                border: "1px solid rgba(245, 158, 11, 0.35)",
                color: "#fcd34d",
                padding: "3px 8px",
                borderRadius: "6px",
                fontSize: "11px",
                fontWeight: 500,
              }}
            >
              <AlertTriangle size={12} color="#f59e0b" />
              <span>{item.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* All Clear Badge when 0 missing items */}
      {page.missingItems.length === 0 && (
        <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "14px" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              backgroundColor: "rgba(16, 185, 129, 0.1)",
              border: "1px solid rgba(16, 185, 129, 0.3)",
              color: "#34d399",
            }}
          >
            <CheckCircle2 size={14} color="#10b981" />
            <span>All 12 Blueprint Core Checks Passed · Indexable on Google</span>
          </span>
        </div>
      )}

      {/* Action Footer */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          paddingTop: "12px",
          borderTop: "1px solid var(--border-subtle)",
          flexWrap: "wrap",
          gap: "8px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "var(--text-muted)" }}>
          <span>Links: <b>{page.internalLinksCount}</b></span>
          <span>·</span>
          <span>Direct Answer: <b>{page.hasDirectAnswer ? "✓ Yes" : "❌ No"}</b></span>
          <span>·</span>
          <span>Specs Matrix: <b>{page.hasTableSpecs ? "✓ Yes" : "❌ No"}</b></span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {/* Inspect Blueprint Button */}
          <button
            type="button"
            onClick={() => onInspect(page)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              fontSize: "12px",
              fontWeight: 600,
              borderRadius: "6px",
              backgroundColor: "var(--bg-main)",
              color: "var(--accent-blue)",
              border: "1px solid var(--border-strong)",
              cursor: "pointer",
            }}
          >
            <Eye size={13} />
            <span>Inspect Blueprint (SERP &amp; 20-Pt Audit)</span>
          </button>

          {/* Edit Page in CMS */}
          <Link
            href={editHref}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 12px",
              fontSize: "12px",
              fontWeight: 600,
              borderRadius: "6px",
              backgroundColor: "var(--accent-blue)",
              color: "#ffffff",
              border: "none",
              cursor: "pointer",
            }}
          >
            <Edit size={13} />
            <span>Edit in CMS</span>
          </Link>

          {/* Frontend Preview */}
          <a
            href={liveFrontendUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "4px",
              padding: "6px 10px",
              fontSize: "12px",
              color: "var(--text-muted)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "6px",
              backgroundColor: "var(--bg-main)",
            }}
          >
            <ExternalLink size={12} />
          </a>
        </div>
      </div>
    </div>
  );
}
