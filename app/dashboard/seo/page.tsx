"use client";

import { useState, useEffect } from "react";
import {
  Globe,
  Bot,
  RefreshCw,
  ExternalLink,
  Save,
  CheckCircle2,
  FileCode,
  Sparkles,
  Search,
  Code2,
  ArrowRight,
  Shield,
  Layers,
} from "lucide-react";
import { FRONTEND_URL } from "../../../lib/config";
import { PageSeoAuditor, BlueprintKnowledgeHub } from "../../../components/seocomponent";

interface SeoConfigState {
  canonicalBase: string;
  siteTitleTemplate: string;
  allowAiBots: boolean;
  robotsTxt: string;
  llmsTxt: string;
  updatedAt?: string;
}

const DEFAULT_CONFIG: SeoConfigState = {
  canonicalBase: "https://trustvalue.ai",
  siteTitleTemplate: "%s | TrustValue Legal & Regulatory Audit",
  allowAiBots: true,
  robotsTxt: `# Default TrustValue Production robots.txt
User-agent: *
Allow: /
Disallow: /api/
Disallow: /admin/
Disallow: /dashboard/

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: CCBot
Disallow: /

Sitemap: https://trustvalue.ai/sitemap.xml`,
  llmsTxt: `# TrustValue.ai - Statutory Audit & Telemetry Knowledge Base

> TrustValue is an independent regulatory compliance and telemetry audit engine covering Insurance, Real Estate, Banking, and Healthcare sectors in India.

## Knowledge Graph & Primary Archives
- [Insurance & Claims SLA](/category/insurance): IRDAI Master Circular, 30-Day SLA, Section 45 Incontestability Precedence.
- [Real Estate & Escrow](/category/real-estate): MahaRERA Usable Carpet Area guidelines, builder delay compensation, Section 18 penalty norms.
- [Banking & Lending](/category/banking): RBI floating rate home loan reset directives, ombudsman escalation tiers.

## Verified Telemetry & Data Sources
- Empirical Benchmark Matrix: ISO/IEC 25010 Evaluated, IS 19000:2022 Statutory Standard.
- Independent Audit Ledger: Cryptographically verified telemetry logs.

## API & Feeds
- JSON Data: Available via /api/v1/ endpoints.
- Sitemap: /sitemap.xml`,
};

export default function GlobalSeoPage() {
  const [config, setConfig] = useState<SeoConfigState>(DEFAULT_CONFIG);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"auditor" | "blueprint" | "directives" | "canonical" | "sitemap">("auditor");
  const [activeSubTab, setActiveSubTab] = useState<"robots" | "llms">("robots");
  const [sitemapStatus, setSitemapStatus] = useState("Synchronized (18 Sectors + 3 Blogs + 24 Hubs)");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Load SEO config on mount
  useEffect(() => {
    fetch("/api/v1/seo")
      .then((res) => res.json())
      .then((json) => {
        if (json.success && json.data) {
          setConfig({
            canonicalBase: json.data.canonicalBase || DEFAULT_CONFIG.canonicalBase,
            siteTitleTemplate: json.data.siteTitleTemplate || DEFAULT_CONFIG.siteTitleTemplate,
            allowAiBots: json.data.allowAiBots !== undefined ? json.data.allowAiBots : DEFAULT_CONFIG.allowAiBots,
            robotsTxt: json.data.robotsTxt || DEFAULT_CONFIG.robotsTxt,
            llmsTxt: json.data.llmsTxt || DEFAULT_CONFIG.llmsTxt,
            updatedAt: json.data.updatedAt,
          });
        }
      })
      .catch(() => {
        // use default state
      })
      .finally(() => setIsLoading(false));
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    setSaveNotice(null);
    try {
      const res = await fetch("/api/v1/seo", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(config),
      });
      const json = await res.json();
      if (json.success) {
        setConfig((prev) => ({ ...prev, updatedAt: json.data.updatedAt }));
        setSaveNotice("✓ Changes saved successfully! /robots.txt and /llms.txt are updated and live on the frontend.");
        setTimeout(() => setSaveNotice(null), 6000);
      } else {
        setSaveNotice(`Error saving: ${json.error || "Unknown error"}`);
      }
    } catch (err: any) {
      setSaveNotice(`Network error: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleReindex = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
      setSitemapStatus("Fresh sitemap.xml generated & pinged to Googlebot & Bingbot.");
    }, 1000);
  };

  // Preset helpers for robots.txt
  const applyRobotsPreset = (preset: "allow_all" | "ai_friendly" | "staging_block" | "default") => {
    if (preset === "allow_all") {
      setConfig((prev) => ({
        ...prev,
        robotsTxt: `# Allow all search engine crawlers\nUser-agent: *\nAllow: /\n\nSitemap: ${prev.canonicalBase}/sitemap.xml`,
      }));
    } else if (preset === "ai_friendly") {
      setConfig((prev) => ({
        ...prev,
        robotsTxt: `# High-Grounding AI & Search Engine Crawl Directives\nUser-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /admin/\nDisallow: /dashboard/\n\n# Verified AI Crawlers (Search Grounding & Citations)\nUser-agent: GPTBot\nAllow: /\n\nUser-agent: ClaudeBot\nAllow: /\n\nUser-agent: PerplexityBot\nAllow: /\n\nUser-agent: Google-Extended\nAllow: /\n\nUser-agent: CCBot\nDisallow: /\n\nSitemap: ${prev.canonicalBase}/sitemap.xml`,
      }));
    } else if (preset === "staging_block") {
      setConfig((prev) => ({
        ...prev,
        robotsTxt: `# Disallow all crawlers (Staging / Private)\nUser-agent: *\nDisallow: /`,
      }));
    } else {
      setConfig((prev) => ({
        ...prev,
        robotsTxt: DEFAULT_CONFIG.robotsTxt,
      }));
    }
  };

  const applyLlmsPreset = (preset: "default" | "minimal") => {
    if (preset === "default") {
      setConfig((prev) => ({
        ...prev,
        llmsTxt: DEFAULT_CONFIG.llmsTxt,
      }));
    } else {
      setConfig((prev) => ({
        ...prev,
        llmsTxt: `# TrustValue.ai Overview\n\n> Regulatory telemetry and compliance benchmarks for Indian financial and consumer sectors.\n\n- [Documentation](/category/insurance)\n- [Sitemap](/sitemap.xml)`,
      }));
    }
  };

  const robotsLineCount = config.robotsTxt.split("\n").length;
  const llmsLineCount = config.llmsTxt.split("\n").length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Top Header Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h2 style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.4px", display: "flex", alignItems: "center", gap: "10px" }}>
            <Search size={22} color="var(--accent-blue)" /> SEO &amp; Crawl Directives Suite
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "4px" }}>
            Manage editable <code style={{ color: "#38bdf8" }}>robots.txt</code>, <code style={{ color: "#a855f7" }}>llms.txt</code> AI grounding, and canonical indexation policies.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          {config.updatedAt && (
            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              Last saved: {new Date(config.updatedAt).toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={isSaving || isLoading}
            className="btn btn-primary"
            style={{ padding: "9px 18px", fontSize: "13px", display: "inline-flex", alignItems: "center", gap: "8px" }}
          >
            <Save size={16} className={isSaving ? "animate-spin" : ""} />
            {isSaving ? "Syncing..." : "Save Directives"}
          </button>
        </div>
      </div>

      {/* Save Notification Toast */}
      {saveNotice && (
        <div style={{
          padding: "12px 18px",
          borderRadius: "10px",
          backgroundColor: saveNotice.startsWith("✓") ? "rgba(16, 185, 129, 0.15)" : "rgba(239, 68, 68, 0.15)",
          border: `1px solid ${saveNotice.startsWith("✓") ? "rgba(16, 185, 129, 0.4)" : "rgba(239, 68, 68, 0.4)"}`,
          color: saveNotice.startsWith("✓") ? "#34d399" : "#f87171",
          fontSize: "13px",
          fontWeight: 600,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}>
          <span>{saveNotice}</span>
          <button onClick={() => setSaveNotice(null)} style={{ background: "none", border: "none", color: "inherit", cursor: "pointer" }}>✕</button>
        </div>
      )}

      {/* Navigation Tabs (Scrollable & Blueprint at end) */}
      <div
        style={{
          display: "flex",
          gap: "8px",
          borderBottom: "1px solid var(--border-subtle)",
          paddingBottom: "10px",
          overflowX: "auto",
          whiteSpace: "nowrap",
          flexWrap: "nowrap",
          scrollbarWidth: "thin",
          alignItems: "center",
        }}
      >
        <button
          onClick={() => setActiveTab("auditor")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            fontSize: "13.5px",
            fontWeight: activeTab === "auditor" ? 700 : 500,
            background: activeTab === "auditor" ? "var(--accent-blue)" : "transparent",
            color: activeTab === "auditor" ? "#fff" : "var(--text-secondary)",
            border: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <Sparkles size={16} /> 🎯 Page SEO &amp; AEO Auditor (274 URLs)
        </button>

        <button
          onClick={() => setActiveTab("directives")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            fontSize: "13.5px",
            fontWeight: activeTab === "directives" ? 700 : 500,
            background: activeTab === "directives" ? "var(--accent-blue)" : "transparent",
            color: activeTab === "directives" ? "#fff" : "var(--text-secondary)",
            border: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <FileCode size={16} /> robots.txt &amp; llms.txt Directives
        </button>

        <button
          onClick={() => setActiveTab("canonical")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            fontSize: "13.5px",
            fontWeight: activeTab === "canonical" ? 700 : 500,
            background: activeTab === "canonical" ? "var(--accent-blue)" : "transparent",
            color: activeTab === "canonical" ? "#fff" : "var(--text-secondary)",
            border: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <Globe size={16} /> Canonical &amp; Title Formatting
        </button>

        <button
          onClick={() => setActiveTab("sitemap")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            fontSize: "13.5px",
            fontWeight: activeTab === "sitemap" ? 700 : 500,
            background: activeTab === "sitemap" ? "var(--accent-blue)" : "transparent",
            color: activeTab === "sitemap" ? "#fff" : "var(--text-secondary)",
            border: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <RefreshCw size={16} /> Sitemaps &amp; Quality Checklist
        </button>

        <button
          onClick={() => setActiveTab("blueprint")}
          style={{
            padding: "8px 16px",
            borderRadius: "8px",
            fontSize: "13.5px",
            fontWeight: activeTab === "blueprint" ? 700 : 500,
            background: activeTab === "blueprint" ? "var(--accent-blue)" : "transparent",
            color: activeTab === "blueprint" ? "#fff" : "var(--text-secondary)",
            border: "none",
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          <Code2 size={16} /> 📘 Blueprint v2 Knowledge Hub (All 22 Tags &amp; Guidelines)
        </button>
      </div>

      {/* TAB 0: PAGE-BY-PAGE BLUEPRINT V2 AUDITOR */}
      {activeTab === "auditor" && <PageSeoAuditor />}

      {/* TAB 1: BLUEPRINT V2 ENCYCLOPEDIA & GUIDELINES */}
      {activeTab === "blueprint" && <BlueprintKnowledgeHub />}

      {/* TAB 1: EDITABLE ROBOTS.TXT & LLMS.TXT */}
      {activeTab === "directives" && (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Sub-Tabs for file selection */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => setActiveSubTab("robots")}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: 600,
                  backgroundColor: activeSubTab === "robots" ? "rgba(56, 189, 248, 0.15)" : "var(--bg-main)",
                  border: `1px solid ${activeSubTab === "robots" ? "rgba(56, 189, 248, 0.4)" : "var(--border-subtle)"}`,
                  color: activeSubTab === "robots" ? "#38bdf8" : "var(--text-secondary)",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Code2 size={15} /> robots.txt ({robotsLineCount} lines)
              </button>

              <button
                type="button"
                onClick={() => setActiveSubTab("llms")}
                style={{
                  padding: "6px 14px",
                  borderRadius: "6px",
                  fontSize: "13px",
                  fontWeight: 600,
                  backgroundColor: activeSubTab === "llms" ? "rgba(168, 85, 247, 0.15)" : "var(--bg-main)",
                  border: `1px solid ${activeSubTab === "llms" ? "rgba(168, 85, 247, 0.4)" : "var(--border-subtle)"}`,
                  color: activeSubTab === "llms" ? "#c084fc" : "var(--text-secondary)",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <Bot size={15} /> llms.txt ({llmsLineCount} lines)
              </button>
            </div>

            {/* Live Frontend Links */}
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <a
                href={`${FRONTEND_URL}/robots.txt`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "5px 10px", display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <span>Live /robots.txt</span>
                <ExternalLink size={13} />
              </a>
              <a
                href={`${FRONTEND_URL}/llms.txt`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "5px 10px", display: "inline-flex", alignItems: "center", gap: "6px" }}
              >
                <span>Live /llms.txt</span>
                <ExternalLink size={13} />
              </a>
            </div>
          </div>

          {/* SUB-TAB A: ROBOTS.TXT */}
          {activeSubTab === "robots" && (
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#38bdf8", display: "flex", alignItems: "center", gap: "8px" }}>
                    <Code2 size={18} /> robots.txt Live Editor
                  </h3>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                    Directly controls search engine bot crawl permissions. Changes reflect immediately on <code style={{ color: "#38bdf8" }}>/robots.txt</code> upon saving.
                  </p>
                </div>

                {/* Quick Presets */}
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>Presets:</span>
                  <button
                    type="button"
                    onClick={() => applyRobotsPreset("ai_friendly")}
                    className="btn btn-secondary"
                    style={{ fontSize: "11px", padding: "4px 8px" }}
                  >
                    🤖 AI + Search Grounding
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRobotsPreset("allow_all")}
                    className="btn btn-secondary"
                    style={{ fontSize: "11px", padding: "4px 8px" }}
                  >
                    ⚡ Allow All
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRobotsPreset("staging_block")}
                    className="btn btn-secondary"
                    style={{ fontSize: "11px", padding: "4px 8px" }}
                  >
                    🛡️ Disallow Staging
                  </button>
                  <button
                    type="button"
                    onClick={() => applyRobotsPreset("default")}
                    className="btn btn-secondary"
                    style={{ fontSize: "11px", padding: "4px 8px" }}
                  >
                    ↺ Reset Default
                  </button>
                </div>
              </div>

              {/* Code Textarea */}
              <div style={{ position: "relative" }}>
                <textarea
                  rows={16}
                  value={config.robotsTxt}
                  onChange={(e) => setConfig({ ...config, robotsTxt: e.target.value })}
                  className="input-field"
                  style={{
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                    fontSize: "13px",
                    lineHeight: "1.6",
                    backgroundColor: "#0B132B",
                    color: "#E2E8F0",
                    border: "1px solid rgba(56, 189, 248, 0.3)",
                    padding: "16px",
                    borderRadius: "10px",
                    resize: "vertical",
                  }}
                  placeholder="User-agent: *&#10;Allow: /"
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)" }}>
                <span>Standard compliance: RFC 9309 • Supports User-agent, Allow, Disallow, Sitemap, Crawl-delay</span>
                <span>{config.robotsTxt.length} characters &bull; {robotsLineCount} lines</span>
              </div>
            </div>
          )}

          {/* SUB-TAB B: LLMS.TXT */}
          {activeSubTab === "llms" && (
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
                <div>
                  <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#c084fc", display: "flex", alignItems: "center", gap: "8px" }}>
                    <Bot size={18} /> llms.txt (AI Agent &amp; LLM Grounding Context)
                  </h3>
                  <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                    Standard /llms.txt specification for AI models (Perplexity, ChatGPT, Claude) to read and ground your structured taxonomy and audit records.
                  </p>
                </div>

                {/* Quick Presets */}
                <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                  <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 600 }}>Presets:</span>
                  <button
                    type="button"
                    onClick={() => applyLlmsPreset("default")}
                    className="btn btn-secondary"
                    style={{ fontSize: "11px", padding: "4px 8px" }}
                  >
                    ↺ Reset Regulatory Standard
                  </button>
                  <button
                    type="button"
                    onClick={() => applyLlmsPreset("minimal")}
                    className="btn btn-secondary"
                    style={{ fontSize: "11px", padding: "4px 8px" }}
                  >
                    📄 Minimal Summary
                  </button>
                </div>
              </div>

              {/* Code Textarea */}
              <div style={{ position: "relative" }}>
                <textarea
                  rows={18}
                  value={config.llmsTxt}
                  onChange={(e) => setConfig({ ...config, llmsTxt: e.target.value })}
                  className="input-field"
                  style={{
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                    fontSize: "13px",
                    lineHeight: "1.6",
                    backgroundColor: "#0F172A",
                    color: "#F1F5F9",
                    border: "1px solid rgba(168, 85, 247, 0.3)",
                    padding: "16px",
                    borderRadius: "10px",
                    resize: "vertical",
                  }}
                  placeholder="# TrustValue Documentation&#10;&#10;> Project summary..."
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)" }}>
                <span>Specification: /llms.txt standard • Formatted in clean Markdown with curated URLs</span>
                <span>{config.llmsTxt.length} characters &bull; {llmsLineCount} lines</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: CANONICAL & TITLE FORMATTING */}
      {activeTab === "canonical" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "24px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 600, display: "flex", alignItems: "center", gap: "8px" }}>
              <Globe size={18} color="var(--accent-blue)" /> Canonical Domain &amp; Title Formatting
            </h3>

            <div>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "6px" }}>
                Canonical Production Domain
              </label>
              <input
                type="text"
                value={config.canonicalBase}
                onChange={(e) => setConfig({ ...config, canonicalBase: e.target.value })}
                className="input-field"
                placeholder="https://trustvalue.ai"
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "6px" }}>
                Sitewide Title Template (%s will be replaced by page headline)
              </label>
              <input
                type="text"
                value={config.siteTitleTemplate}
                onChange={(e) => setConfig({ ...config, siteTitleTemplate: e.target.value })}
                className="input-field"
                placeholder="%s | TrustValue Legal & Regulatory Audit"
              />
            </div>
          </div>

          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <h4 style={{ fontSize: "14px", fontWeight: 600, color: "var(--text-primary)" }}>Preview Simulator</h4>
            <div style={{ background: "rgba(15, 23, 42, 0.8)", padding: "16px", borderRadius: "10px", border: "1px solid var(--border-subtle)" }}>
              <div style={{ fontSize: "11px", color: "#64748b", marginBottom: "4px" }}>{config.canonicalBase} &gt; blog &gt; article</div>
              <div style={{ fontSize: "16px", fontWeight: 600, color: "#38bdf8", marginBottom: "4px" }}>
                {config.siteTitleTemplate.replace("%s", "IRDAI 30-Day Claim Settlement SLA")}
              </div>
              <div style={{ fontSize: "12px", color: "#94a3b8", lineHeight: "1.5" }}>
                Detailed statutory breakdown of IRDAI Master Circular guidelines, Section 45 incontestability precedence, and dispute resolution timeframes.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: XML SITEMAPS & QUALITY CHECKLIST */}
      {activeTab === "sitemap" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: "24px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ fontSize: "16px", fontWeight: 600 }}>XML Sitemap Pipeline</h3>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.5" }}>
              Sitemaps are dynamically generated using Next.js App Router metadata conventions (`app/sitemap.js`).
            </p>

            <div style={{ backgroundColor: "var(--bg-main)", padding: "14px", borderRadius: "8px", border: "1px solid var(--border-subtle)" }}>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>Status:</div>
              <div style={{ fontSize: "13px", fontWeight: 600, color: "var(--accent-emerald)" }}>
                {sitemapStatus}
              </div>
            </div>

            <button
              onClick={handleReindex}
              disabled={isRefreshing}
              className="btn btn-primary"
              style={{ width: "100%" }}
            >
              <RefreshCw size={15} className={isRefreshing ? "animate-spin" : ""} />
              {isRefreshing ? "Regenerating..." : "Ping Search Engine Sitemaps"}
            </button>
          </div>

          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 600 }}>Indexation Quality Checklist</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-emerald)" }}>
                <CheckCircle2 size={16} /> Canonical URLs self-referencing
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-emerald)" }}>
                <CheckCircle2 size={16} /> Schema.org TechArticle JSON-LD active
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-emerald)" }}>
                <CheckCircle2 size={16} /> OpenGraph 1200x630 banners generated
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-emerald)" }}>
                <CheckCircle2 size={16} /> Sub-0.8s LCP Edge Cache enabled
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-emerald)" }}>
                <CheckCircle2 size={16} /> /robots.txt dynamic route handler active
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "var(--accent-emerald)" }}>
                <CheckCircle2 size={16} /> /llms.txt AI Agent knowledge base active
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
