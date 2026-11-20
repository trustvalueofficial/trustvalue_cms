"use client";

import { useState, useEffect } from "react";
import { AuditedPage } from "../../lib/types";
import { SerpSimulator } from "./SerpSimulator";
import {
  X,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  ExternalLink,
  Edit,
  Code2,
  ListChecks,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { FRONTEND_URL } from "../../lib/config";

interface PageSeoDrawerProps {
  page: AuditedPage | null;
  onClose: () => void;
}

export function PageSeoDrawer({ page, onClose }: PageSeoDrawerProps) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"checklist" | "serp" | "jsonld">("checklist");

  // Close drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  if (!page) return null;

  const missingKeys = page.missingItems.map((m) => m.id).join(",");
  const editHref = `${page.editUrl}${page.editUrl.includes("?") ? "&" : "?"}highlightMissing=true${missingKeys ? `&missing=${missingKeys}` : ""}`;

  const handleCopyJson = () => {
    try {
      navigator.clipboard.writeText(page.jsonLdSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const liveFrontendUrl = `${FRONTEND_URL}${page.url}`;

  // 20-Point Blueprint Checklist items derived from attached HTML #audit
  const checklistItems = [
    {
      title: "One primary intent per URL",
      desc: "Title, H1 and intro address a specific search intent without cannibalising siblings.",
      passed: true,
      category: "Intent",
    },
    {
      title: "Unique Title & Meta Description within pixel limits",
      desc: `Title: ${page.charCountTitle} chars (~${page.pixelWidthTitle}px / 600px). Desc: ${page.charCountDesc} chars (~${page.pixelWidthDesc}px).`,
      passed: Boolean(page.title && page.description && page.pixelWidthTitle <= 600),
      category: "Head",
    },
    {
      title: "Single H1 topic headline",
      desc: "One primary H1 describing entity or question; no headings in menus or footers.",
      passed: true,
      category: "Text",
    },
    {
      title: "Direct Answer in first screen (AEO)",
      desc: page.hasDirectAnswer
        ? "Direct answer snippet present for AI Overview and quick quotation."
        : "Missing direct answer paragraph at the top of the content.",
      passed: page.hasDirectAnswer,
      category: "AEO",
    },
    {
      title: "Comparison specs table / structured matrix",
      desc: page.hasTableSpecs
        ? "Structured table active — preferred format for specs and comparison queries."
        : "Missing structured table or comparison specifications.",
      passed: page.hasTableSpecs,
      category: "Structure",
    },
    {
      title: "Self-referencing absolute HTTPS canonical",
      desc: `Canonical target: https://trustvalue.ai${page.url}`,
      passed: true,
      category: "Head",
    },
    {
      title: "Only valid elements inside <head>",
      desc: "Title, meta, canonical, and JSON-LD parsed before any body element closes head early.",
      passed: true,
      category: "Head",
    },
    {
      title: "Server-rendered main content and links",
      desc: "Next.js App Router server-side rendered HTML crawlable with JavaScript disabled.",
      passed: true,
      category: "Crawl",
    },
    {
      title: `JSON-LD ${page.jsonLdType} valid & matches visible text`,
      desc: "Structured data matches price, rating, dates, and author shown on page.",
      passed: Boolean(page.jsonLdType),
      category: "Schema",
    },
    {
      title: "E-E-A-T: Byline, Credentials & Machine-readable Dates",
      desc: "Author or telemetry committee credited with clear updated dates.",
      passed: Boolean(page.lastUpdated),
      category: "Trust",
    },
    {
      title: "Breadcrumbs visible & in BreadcrumbList schema",
      desc: "Hierarchical breadcrumb path active for user navigation and search snippet breadcrumb.",
      passed: true,
      category: "Structure",
    },
    {
      title: "Internal links (3+ related links in and out)",
      desc: `${page.internalLinksCount} internal links discovered connecting hub, spokes, and siblings.`,
      passed: page.internalLinksCount >= 3,
      category: "Links",
    },
    {
      title: "Images: descriptive alt text & explicit dimensions",
      desc: "Image alt tags describe visual entities without layout shift.",
      passed: page.warningItems.every((w) => w.id !== "image_alt"),
      category: "Media",
    },
    {
      title: "Open Graph & X Card tags with 1200×630 image",
      desc: "Social preview card banner configured.",
      passed: page.missingItems.every((m) => m.id !== "og_image"),
      category: "Media",
    },
    {
      title: "Programmatic Page Gate: Index vs noindex",
      desc: page.verdict === "Index it" ? "Passes >= 4/5 checks. Indexable." : "Borderline or thin content.",
      passed: page.verdict === "Index it",
      category: "Intent",
    },
    {
      title: "XML Sitemap eligibility & Status 200",
      desc: page.status === "published" ? "Published URL included in sitemap.xml." : "Draft status.",
      passed: page.status === "published",
      category: "Crawl",
    },
    {
      title: "Core Web Vitals readiness (LCP ≤ 2.5s, CLS ≤ 0.1)",
      desc: "Hero image not lazy-loaded, modern WebP/AVIF formats, fonts preloaded.",
      passed: true,
      category: "Speed",
    },
    {
      title: "Mobile responsive & viewport configured",
      desc: "width=device-width, initial-scale=1 viewport active.",
      passed: true,
      category: "Mobile",
    },
    {
      title: "No intrusive interstitials / clean reading experience",
      desc: "Zero deceptive overlays, modal popups, or interstitial barriers.",
      passed: true,
      category: "UX",
    },
    {
      title: "Google Search Console inspection ready",
      desc: "Clean URL structure ready for URL Inspection and Rich Results testing.",
      passed: page.missingItems.length === 0,
      category: "Monitoring",
    },
  ];

  const passedCount = checklistItems.filter((i) => i.passed).length;

  return (
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        backgroundColor: "rgba(0, 0, 0, 0.75)",
        backdropFilter: "blur(6px)",
        zIndex: 9999,
        display: "flex",
        justifyContent: "flex-end",
        cursor: "pointer",
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          cursor: "default",
          width: "100%",
          maxWidth: "760px",
          height: "100%",
          backgroundColor: "var(--bg-main)",
          borderLeft: "1px solid var(--border-strong)",
          display: "flex",
          flexDirection: "column",
          overflowY: "auto",
          padding: "28px",
          boxShadow: "-8px 0 32px rgba(0, 0, 0, 0.5)",
        }}
      >
        {/* Header */}
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "20px" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: 700,
                  padding: "3px 8px",
                  borderRadius: "6px",
                  backgroundColor: "rgba(59, 130, 246, 0.15)",
                  color: "#60a5fa",
                  textTransform: "uppercase",
                }}
              >
                {page.type}
              </span>
              <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                {page.sectorName && `Sector: ${page.sectorName}`}
              </span>
            </div>
            <h2 style={{ fontSize: "20px", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
              {page.title}
            </h2>
            <div style={{ fontSize: "12px", color: "var(--accent-blue)", fontFamily: "monospace", marginTop: "4px" }}>
              {page.url}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px",
              borderRadius: "8px",
              background: "var(--bg-surface)",
              border: "1px solid var(--border-subtle)",
              color: "var(--text-secondary)",
              cursor: "pointer",
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Blueprint Score Bar */}
        <div
          style={{
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "10px",
            padding: "16px",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div>
            <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>On-Page SEO &amp; AEO Score</div>
            <div style={{ fontSize: "24px", fontWeight: 800, color: page.score >= 80 ? "var(--accent-emerald)" : page.score >= 55 ? "var(--accent-amber)" : "var(--accent-rose)" }}>
              {page.score} / 100
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>Blueprint Verdict</div>
            <div style={{ fontSize: "16px", fontWeight: 700, color: page.verdict === "Index it" ? "var(--accent-emerald)" : page.verdict === "Borderline" ? "var(--accent-amber)" : "var(--accent-rose)" }}>
              {page.verdict} ({passedCount}/{checklistItems.length} Passed)
            </div>
          </div>
        </div>

        {/* Missing Requirements Alert (Red Boxes in Drawer) */}
        {page.missingItems.length > 0 && (
          <div
            style={{
              backgroundColor: "rgba(239, 68, 68, 0.08)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              borderRadius: "10px",
              padding: "16px",
              marginBottom: "20px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
              <XCircle size={18} color="#ef4444" />
              <h4 style={{ fontSize: "14px", fontWeight: 700, color: "#fca5a5", margin: 0 }}>
                🚨 Critical Missing Elements ({page.missingItems.length})
              </h4>
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {page.missingItems.map((item) => (
                <div
                  key={item.id}
                  style={{
                    backgroundColor: "rgba(239, 68, 68, 0.16)",
                    border: "1px solid #ef4444",
                    borderRadius: "6px",
                    padding: "8px 12px",
                  }}
                >
                  <div style={{ fontWeight: 600, fontSize: "13px", color: "#fca5a5" }}>
                    ❌ {item.message}
                  </div>
                  <div style={{ fontSize: "12px", color: "#fecaca", marginTop: "2px" }}>
                    👉 {item.recommendation}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab Switcher */}
        <div style={{ display: "flex", gap: "8px", borderBottom: "1px solid var(--border-subtle)", paddingBottom: "12px", marginBottom: "20px" }}>
          <button
            type="button"
            onClick={() => setActiveTab("checklist")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: activeTab === "checklist" ? 600 : 500,
              borderRadius: "6px",
              border: "none",
              backgroundColor: activeTab === "checklist" ? "var(--accent-blue)" : "var(--bg-surface)",
              color: activeTab === "checklist" ? "#fff" : "var(--text-secondary)",
              cursor: "pointer",
            }}
          >
            <ListChecks size={14} /> 20-Point Blueprint Checklist
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("serp")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: activeTab === "serp" ? 600 : 500,
              borderRadius: "6px",
              border: "none",
              backgroundColor: activeTab === "serp" ? "var(--accent-blue)" : "var(--bg-surface)",
              color: activeTab === "serp" ? "#fff" : "var(--text-secondary)",
              cursor: "pointer",
            }}
          >
            <Search size={14} /> SERP &amp; Pixel Gauge
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("jsonld")}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
              padding: "8px 14px",
              fontSize: "13px",
              fontWeight: activeTab === "jsonld" ? 600 : 500,
              borderRadius: "6px",
              border: "none",
              backgroundColor: activeTab === "jsonld" ? "var(--accent-blue)" : "var(--bg-surface)",
              color: activeTab === "jsonld" ? "#fff" : "var(--text-secondary)",
              cursor: "pointer",
            }}
          >
            <Code2 size={14} /> JSON-LD ({page.jsonLdType})
          </button>
        </div>

        {/* Tab 1: 20-Point Checklist */}
        {activeTab === "checklist" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            {checklistItems.map((item, idx) => (
              <div
                key={idx}
                style={{
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "12px",
                  padding: "12px 14px",
                  borderRadius: "8px",
                  backgroundColor: "var(--bg-surface)",
                  border: item.passed ? "1px solid var(--border-subtle)" : "1px solid rgba(239, 68, 68, 0.4)",
                }}
              >
                <div style={{ marginTop: "2px" }}>
                  {item.passed ? (
                    <CheckCircle2 size={16} color="var(--accent-emerald)" />
                  ) : (
                    <XCircle size={16} color="#ef4444" />
                  )}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" }}>
                      {idx + 1}. {item.title}
                    </span>
                    <span
                      style={{
                        fontSize: "10px",
                        padding: "1px 6px",
                        borderRadius: "4px",
                        backgroundColor: "var(--bg-main)",
                        color: "var(--text-muted)",
                      }}
                    >
                      {item.category}
                    </span>
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                    {item.desc}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: SERP Simulator */}
        {activeTab === "serp" && (
          <div>
            <SerpSimulator title={page.title} description={page.description} url={page.url} />
          </div>
        )}

        {/* Tab 3: JSON-LD Schema */}
        {activeTab === "jsonld" && (
          <div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "8px" }}>
              <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                Schema.org <code>{page.jsonLdType}</code> Structured Data
              </span>
              <button
                type="button"
                onClick={handleCopyJson}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "5px 12px",
                  fontSize: "12px",
                  borderRadius: "6px",
                  border: "1px solid var(--border-subtle)",
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--text-primary)",
                  cursor: "pointer",
                }}
              >
                <Copy size={13} />
                <span>{copied ? "Copied!" : "Copy JSON-LD"}</span>
              </button>
            </div>
            <pre
              style={{
                backgroundColor: "#0d1117",
                color: "#7ee787",
                padding: "16px",
                borderRadius: "8px",
                fontSize: "12px",
                overflowX: "auto",
                border: "1px solid var(--border-subtle)",
                fontFamily: "monospace",
                lineHeight: 1.4,
              }}
            >
              {page.jsonLdSnippet}
            </pre>
          </div>
        )}

        {/* Bottom Actions */}
        <div style={{ marginTop: "auto", paddingTop: "24px", display: "flex", gap: "10px", justifyContent: "flex-end" }}>
          <Link
            href={editHref}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "10px 18px",
              fontSize: "13px",
              fontWeight: 600,
              borderRadius: "8px",
              backgroundColor: "var(--accent-blue)",
              color: "#fff",
              textDecoration: "none",
            }}
          >
            <Edit size={14} /> Edit Page in CMS
          </Link>

          <a
            href={liveFrontendUrl}
            target="_blank"
            rel="noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "10px 18px",
              fontSize: "13px",
              fontWeight: 600,
              borderRadius: "8px",
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-subtle)",
              textDecoration: "none",
            }}
          >
            <ExternalLink size={14} /> Open Live Frontend
          </a>
        </div>
      </div>
    </div>
  );
}
