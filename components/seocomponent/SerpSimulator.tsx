"use client";

import { useState, useMemo } from "react";
import { Monitor, Smartphone, Globe, ExternalLink } from "lucide-react";
import { estimateTitlePixels, estimateDescPixels } from "../../lib/seo-utils";

interface SerpSimulatorProps {
  title: string;
  description: string;
  url: string;
  canonicalBase?: string;
  className?: string;
}

export function SerpSimulator({
  title,
  description,
  url,
  canonicalBase = "https://trustvalue.ai",
  className = "",
}: SerpSimulatorProps) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");

  const fullUrl = url.startsWith("http") ? url : `${canonicalBase}${url}`;
  const displayUrl = fullUrl.replace(/^https?:\/\//, "");

  const titlePx = useMemo(() => estimateTitlePixels(title), [title]);
  const descPx = useMemo(() => estimateDescPixels(description), [description]);

  const maxTitlePx = 600;
  const maxDescPx = device === "desktop" ? 920 : 680;

  const isTitleTruncated = titlePx > maxTitlePx;
  const isDescTruncated = descPx > maxDescPx;

  // Title width percentage
  const titlePct = Math.min(100, Math.round((titlePx / maxTitlePx) * 100));
  const descPct = Math.min(100, Math.round((descPx / maxDescPx) * 100));

  return (
    <div
      className={`card ${className}`}
      style={{
        backgroundColor: "var(--bg-card)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "12px",
        padding: "20px",
      }}
    >
      {/* Header with Device Toggle */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Globe size={16} color="var(--accent-blue)" />
          <h4 style={{ fontSize: "14px", fontWeight: 700, margin: 0 }}>
            Google SERP Snippet &amp; Pixel Gauge
          </h4>
        </div>

        <div style={{ display: "flex", gap: "4px", background: "var(--bg-main)", padding: "3px", borderRadius: "8px", border: "1px solid var(--border-subtle)" }}>
          <button
            type="button"
            onClick={() => setDevice("desktop")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              fontSize: "12px",
              fontWeight: device === "desktop" ? 600 : 400,
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              backgroundColor: device === "desktop" ? "var(--accent-blue)" : "transparent",
              color: device === "desktop" ? "#fff" : "var(--text-secondary)",
            }}
          >
            <Monitor size={14} /> Desktop
          </button>
          <button
            type="button"
            onClick={() => setDevice("mobile")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "4px 10px",
              fontSize: "12px",
              fontWeight: device === "mobile" ? 600 : 400,
              borderRadius: "6px",
              border: "none",
              cursor: "pointer",
              backgroundColor: device === "mobile" ? "var(--accent-blue)" : "transparent",
              color: device === "mobile" ? "#fff" : "var(--text-secondary)",
            }}
          >
            <Smartphone size={14} /> Mobile
          </button>
        </div>
      </div>

      {/* Real Google SERP Card Preview */}
      <div
        style={{
          backgroundColor: "#ffffff",
          color: "#202124",
          padding: "16px 20px",
          borderRadius: "10px",
          border: "1px solid #dadce0",
          maxWidth: device === "desktop" ? "680px" : "380px",
          marginBottom: "16px",
          boxShadow: "0 1px 6px rgba(32, 33, 36, 0.08)",
        }}
      >
        {/* URL Breadcrumb */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "4px" }}>
          <div
            style={{
              width: "18px",
              height: "18px",
              borderRadius: "50%",
              backgroundColor: "#1a73e8",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "10px",
              fontWeight: "bold",
            }}
          >
            T
          </div>
          <div style={{ fontSize: "12px", color: "#202124", fontFamily: "Arial, sans-serif" }}>
            <span style={{ fontWeight: 500 }}>TrustValue.ai</span>
            <span style={{ color: "#5f6368" }}> › {displayUrl.split("/").slice(1).join(" › ") || "audit"}</span>
          </div>
        </div>

        {/* Title */}
        <div
          style={{
            fontFamily: "Arial, sans-serif",
            fontSize: device === "desktop" ? "20px" : "18px",
            lineHeight: 1.3,
            color: "#1a0dab",
            textDecoration: "none",
            cursor: "pointer",
            marginBottom: "6px",
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            maxWidth: `${maxTitlePx}px`,
          }}
        >
          {title || "Untitled Page — TrustValue Audit"}
        </div>

        {/* Meta Description */}
        <div
          style={{
            fontFamily: "Arial, sans-serif",
            fontSize: device === "desktop" ? "14px" : "13px",
            lineHeight: 1.5,
            color: "#4d5156",
            wordBreak: "break-word",
          }}
        >
          {description || (
            <span style={{ color: "#d93025", fontStyle: "italic" }}>
              ⚠️ Missing meta description. Search engines will extract arbitrary text.
            </span>
          )}
        </div>
      </div>

      {/* Live Pixel Gauges */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
        {/* Title Pixel Meter */}
        <div style={{ background: "var(--bg-main)", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
            <span style={{ color: "var(--text-secondary)" }}>Title Width:</span>
            <span style={{ fontWeight: 600, color: isTitleTruncated ? "var(--accent-rose)" : "var(--accent-emerald)" }}>
              {titlePx}px / {maxTitlePx}px ({title.length} chars)
            </span>
          </div>
          <div style={{ height: "6px", background: "var(--border-subtle)", borderRadius: "4px", overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: `${titlePct}%`,
                backgroundColor: isTitleTruncated ? "var(--accent-rose)" : "var(--accent-emerald)",
                transition: "width 0.3s ease",
              }}
            />
          </div>
          {isTitleTruncated && (
            <span style={{ fontSize: "11px", color: "var(--accent-rose)", marginTop: "4px", display: "block" }}>
              ⚠️ Truncates on desktop Google SERP.
            </span>
          )}
        </div>

        {/* Description Pixel Meter */}
        <div style={{ background: "var(--bg-main)", padding: "10px 14px", borderRadius: "8px", border: "1px solid var(--border-subtle)" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
            <span style={{ color: "var(--text-secondary)" }}>Description Width:</span>
            <span style={{ fontWeight: 600, color: isDescTruncated ? "var(--accent-amber)" : "var(--accent-emerald)" }}>
              {descPx}px / {maxDescPx}px ({description.length} chars)
            </span>
          </div>
          <div style={{ height: "6px", background: "var(--border-subtle)", borderRadius: "4px", overflow: "hidden" }}>
            <div
              style={{
                height: "100%",
                width: `${descPct}%`,
                backgroundColor: isDescTruncated ? "var(--accent-amber)" : "var(--accent-emerald)",
                transition: "width 0.3s ease",
              }}
            />
          </div>
          {isDescTruncated && (
            <span style={{ fontSize: "11px", color: "var(--accent-amber)", marginTop: "4px", display: "block" }}>
              ⚠️ Exceeds snippet viewport.
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
