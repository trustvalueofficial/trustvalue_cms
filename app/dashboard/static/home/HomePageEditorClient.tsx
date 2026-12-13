"use client";

import { useState } from "react";
import {
  Home,
  Save,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Shield,
  Activity,
  Sliders,
  Plus,
  Trash2,
  Eye,
  Layers,
  Globe,
  Radio,
  FileText,
} from "lucide-react";
import type { HomePageContent } from "../../../../lib/types";
import { FRONTEND_URL } from "../../../../lib/config";

interface Props {
  initialContent: HomePageContent;
}

type TabType = "hero" | "ticker" | "status" | "simulator" | "seo" | "preview";

export function HomePageEditorClient({ initialContent }: Props) {
  const [content, setContent] = useState<HomePageContent>(initialContent);
  const [activeTab, setActiveTab] = useState<TabType>("hero");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  // Helper to update top-level content fields
  const updateSection = <K extends keyof HomePageContent>(section: K, values: Partial<HomePageContent[K]>) => {
    setContent((prev) => ({
      ...prev,
      [section]: {
        ...(typeof prev[section] === "object" ? prev[section] : {}),
        ...values,
      },
    }));
    setIsDirty(true);
    setSaveStatus("idle");
  };

  // Helper for counts within statusCard
  const updateCounts = (field: keyof HomePageContent["statusCard"]["counts"], value: number) => {
    setContent((prev) => ({
      ...prev,
      statusCard: {
        ...prev.statusCard,
        counts: {
          ...prev.statusCard.counts,
          [field]: value,
        },
      },
    }));
    setIsDirty(true);
    setSaveStatus("idle");
  };

  // Promise management
  const handlePromiseChange = (index: number, val: string) => {
    const updated = [...(content.hero.promises || [])];
    updated[index] = val;
    updateSection("hero", { promises: updated });
  };

  const handleAddPromise = () => {
    const updated = [...(content.hero.promises || []), "New trust promise"];
    updateSection("hero", { promises: updated });
  };

  const handleRemovePromise = (index: number) => {
    const updated = (content.hero.promises || []).filter((_, i) => i !== index);
    updateSection("hero", { promises: updated });
  };

  // Focus keyword
  const handleFocusKeywordChange = (val: string) => {
    updateSection("seo", { focusKeyword: val });
  };

  // Save handler
  const handleSave = async () => {
    setIsSaving(true);
    setSaveStatus("idle");
    setErrorMessage("");

    try {
      const res = await fetch("/api/v1/static/home", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });

      const json = await res.json();
      if (!res.ok || !(json.success ?? json.ok)) {
        throw new Error(json.error || "Failed to save homepage static content.");
      }

      setSaveStatus("success");
      setIsDirty(false);
      setTimeout(() => setSaveStatus("idle"), 4000);
    } catch (err: any) {
      setSaveStatus("error");
      setErrorMessage(err.message || "An unexpected error occurred while saving.");
    } finally {
      setIsSaving(false);
    }
  };

  const progressPct = Math.min(
    100,
    Math.round(((content.statusCard.lockedReviews || 0) / (content.statusCard.targetReviews || 1000)) * 100)
  );

  const labelStyle: React.CSSProperties = {
    display: "block",
    fontSize: "11px",
    fontWeight: 700,
    textTransform: "uppercase",
    color: "var(--text-secondary)",
    letterSpacing: "0.5px",
    marginBottom: "6px",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", paddingBottom: "60px" }}>
      {/* Top Banner & Header */}
      <div className="card" style={{ padding: "24px", background: "linear-gradient(135deg, #0d1527 0%, #080d1a 100%)", border: "1px solid var(--border-strong)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "20px", flexWrap: "wrap" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--accent-amber)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Sparkles size={12} /> Static Content Module
              </span>
              <span style={{ color: "var(--text-muted)" }}>/</span>
              <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>Storefront Index</span>
            </div>
            <h1 style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "10px", margin: "0 0 6px 0", letterSpacing: "-0.3px" }}>
              <Home size={24} style={{ color: "var(--accent-amber)" }} />
              1. Home Page Content
            </h1>
            <p style={{ fontSize: "13.5px", color: "var(--text-secondary)", maxWidth: "680px", lineHeight: 1.5, margin: 0 }}>
              Control the hero headlines, live ticker strip, trust promises, review progress targets,
              experience simulator copy, and SEO meta tags on <code style={{ color: "var(--accent-amber)", fontFamily: "monospace", padding: "1px 6px", background: "rgba(245, 158, 11, 0.1)", borderRadius: "4px" }}>/</code>.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <a
              href={`${FRONTEND_URL}/`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
              style={{ display: "inline-flex", alignItems: "center", gap: "6px", textDecoration: "none" }}
            >
              <ExternalLink size={14} />
              <span>View Live Storefront</span>
            </a>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                padding: "10px 20px",
                fontSize: "13.5px",
                fontWeight: 700,
                color: "#030712",
                backgroundColor: isSaving ? "#f59e0b" : "#fbbf24",
                borderRadius: "8px",
                border: "none",
                cursor: isSaving ? "not-allowed" : "pointer",
                boxShadow: "0 4px 12px rgba(251, 191, 36, 0.25)",
              }}
            >
              {isSaving ? (
                <>
                  <RefreshCw size={14} className="animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save size={14} />
                  <span>Save Changes</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Status / feedback banners */}
        {saveStatus === "success" && (
          <div style={{ marginTop: "16px", padding: "12px 16px", background: "rgba(16, 185, 129, 0.12)", border: "1px solid rgba(16, 185, 129, 0.35)", borderRadius: "8px", color: "#34d399", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircle2 size={16} style={{ color: "#34d399", flexShrink: 0 }} />
            <span>Homepage content successfully saved and revalidated! Live storefront is updated.</span>
          </div>
        )}

        {saveStatus === "error" && (
          <div style={{ marginTop: "16px", padding: "12px 16px", background: "rgba(239, 68, 68, 0.12)", border: "1px solid rgba(239, 68, 68, 0.35)", borderRadius: "8px", color: "#f87171", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
            <AlertCircle size={16} style={{ color: "#f87171", flexShrink: 0 }} />
            <span>{errorMessage}</span>
          </div>
        )}

        {isDirty && saveStatus === "idle" && (
          <div style={{ marginTop: "16px", padding: "10px 14px", background: "rgba(245, 158, 11, 0.1)", border: "1px solid rgba(245, 158, 11, 0.3)", borderRadius: "8px", color: "var(--accent-amber)", fontSize: "12.5px", display: "flex", alignItems: "center", gap: "8px" }}>
            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--accent-amber)" }} />
            <span>You have unsaved changes. Click &quot;Save Changes&quot; to apply to the live storefront.</span>
          </div>
        )}
      </div>

      {/* Tabs Bar */}
      <div className="status-tabs" style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: 0 }}>
        {[
          { key: "hero", label: "Hero & Headlines", icon: Home },
          { key: "ticker", label: "Ticker & Announcements", icon: Radio },
          { key: "status", label: "Pre-Live Index & Live Metrics", icon: Activity },
          { key: "simulator", label: "Simulator Copy", icon: Sliders },
          { key: "seo", label: "SEO & Meta", icon: Globe },
          { key: "preview", label: "Live Visual Preview", icon: Eye },
        ].map((t) => {
          const Icon = t.icon;
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as any)}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                backgroundColor: isActive ? "#f59e0b" : "var(--bg-hover)",
                color: isActive ? "#090d16" : "var(--text-secondary)",
                border: isActive ? "1px solid #f59e0b" : "1px solid var(--border-subtle)",
                cursor: "pointer",
                transition: "all 0.15s ease",
              }}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB CONTENT */}

      {/* 1. HERO TAB */}
      {activeTab === "hero" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "24px", alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <FileText size={15} style={{ color: "var(--accent-amber)" }} />
                  <span>Main Hero Headlines</span>
                </h3>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={labelStyle}>Top Descriptor Badge</label>
                <input
                  type="text"
                  className="input-field"
                  value={content.hero.descriptor}
                  onChange={(e) => updateSection("hero", { descriptor: e.target.value })}
                  placeholder="The Global Trust Index"
                />
                <span style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px", display: "block" }}>
                  Appears above the main headline with the shield icon.
                </span>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={labelStyle}>Title Primary Text</label>
                  <input
                    type="text"
                    className="input-field"
                    value={content.hero.titlePrimary}
                    onChange={(e) => updateSection("hero", { titlePrimary: e.target.value })}
                    placeholder="Know before you"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={labelStyle}>Title Accent Word (Orange)</label>
                  <input
                    type="text"
                    className="input-field"
                    value={content.hero.titleAccent}
                    onChange={(e) => updateSection("hero", { titleAccent: e.target.value })}
                    placeholder="trust."
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={labelStyle}>Hero Lead Paragraph</label>
                <textarea
                  rows={4}
                  className="input-field"
                  value={content.hero.lead}
                  onChange={(e) => updateSection("hero", { lead: e.target.value })}
                  placeholder="TrustValue is where people rate and review brands..."
                  style={{ resize: "vertical", fontFamily: "inherit", fontSize: "13px", lineHeight: 1.45 }}
                />
              </div>
            </div>

            {/* Promises List */}
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Shield size={15} style={{ color: "var(--accent-amber)" }} />
                  <span>Trust Value Promises</span>
                </h3>
                <button
                  type="button"
                  onClick={handleAddPromise}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "4px 10px",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: "#030712",
                    backgroundColor: "#fbbf24",
                    borderRadius: "6px",
                    border: "none",
                    cursor: "pointer",
                  }}
                >
                  <Plus size={12} />
                  <span>Add Promise</span>
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {content.hero.promises.map((promise, index) => (
                  <div key={index} style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                    <span style={{ width: "24px", textAlign: "center", fontSize: "11px", color: "var(--text-muted)", fontFamily: "monospace" }}>
                      #{index + 1}
                    </span>
                    <input
                      type="text"
                      className="input-field"
                      value={promise}
                      onChange={(e) => handlePromiseChange(index, e.target.value)}
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      onClick={() => handleRemovePromise(index)}
                      className="btn btn-xs btn-outline-danger"
                      title="Remove Promise"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Preview column */}
          <div className="card" style={{ position: "sticky", top: "20px" }}>
            <div className="card-header" style={{ marginBottom: "14px" }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
                <Eye size={14} style={{ color: "var(--accent-amber)" }} />
                <span>Live Hero Preview</span>
              </h3>
            </div>
            <div style={{ padding: "16px", borderRadius: "10px", background: "#06132f", border: "1px solid #1e3a8a", display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "4px 10px", borderRadius: "20px", background: "rgba(255, 255, 255, 0.1)", color: "#fbbf24", fontSize: "11px", fontWeight: 600, alignSelf: "flex-start" }}>
                <Shield size={12} />
                <span>{content.hero.descriptor}</span>
              </div>
              <h2 style={{ fontSize: "20px", fontWeight: 800, color: "#fff", lineHeight: 1.25, margin: 0 }}>
                {content.hero.titlePrimary} <span style={{ color: "#ff5a0a" }}>{content.hero.titleAccent}</span>
              </h2>
              <p style={{ fontSize: "12.5px", color: "#cbd5e1", lineHeight: 1.5, margin: 0 }}>
                {content.hero.lead}
              </p>
              <div style={{ paddingTop: "10px", borderTop: "1px solid rgba(255, 255, 255, 0.1)", display: "flex", flexDirection: "column", gap: "6px" }}>
                {content.hero.promises.map((p, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11.5px", color: "#94a3b8" }}>
                    <span style={{ width: "5px", height: "5px", borderRadius: "50%", background: "#fbbf24" }} />
                    <span>{p}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. TICKER TAB */}
      {activeTab === "ticker" && (
        <div style={{ maxWidth: "780px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Radio size={15} style={{ color: "var(--accent-amber)" }} />
                <span>Live Marquee Ticker Settings</span>
              </h3>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={labelStyle}>Ticker Badge / State Label</label>
              <input
                type="text"
                className="input-field"
                value={content.ticker.stateLabel}
                onChange={(e) => updateSection("ticker", { stateLabel: e.target.value })}
                placeholder="Every-Sector Index"
              />
              <span style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px", display: "block" }}>
                Leftmost label on the live marquee strip.
              </span>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={labelStyle}>Highlighted Announcement Note</label>
              <input
                type="text"
                className="input-field"
                value={content.ticker.highlightNote}
                onChange={(e) => updateSection("ticker", { highlightNote: e.target.value })}
                placeholder="Insurance opens first, then banking, telecom and automobiles · 183 brands listed"
              />
            </div>
          </div>

          {/* Ticker Preview */}
          <div className="card">
            <h3 style={{ fontSize: "12px", textTransform: "uppercase", fontWeight: 700, color: "var(--text-muted)", marginBottom: "12px" }}>
              Live Ticker Strip Preview
            </h3>
            <div style={{ padding: "12px 16px", background: "var(--bg-main)", border: "1px solid var(--border-subtle)", borderRadius: "8px", display: "flex", alignItems: "center", gap: "14px", fontSize: "13px" }}>
              <div style={{ padding: "4px 10px", borderRadius: "6px", background: "rgba(245, 158, 11, 0.15)", border: "1px solid rgba(245, 158, 11, 0.3)", color: "var(--accent-amber)", fontWeight: 700, display: "flex", alignItems: "center", gap: "6px", flexShrink: 0 }}>
                <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--accent-amber)" }} />
                <span>{content.ticker.stateLabel}</span>
              </div>
              <div style={{ color: "var(--text-secondary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                <strong style={{ color: "var(--text-primary)" }}>{content.ticker.highlightNote}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. STATUS & COUNTERS TAB */}
      {activeTab === "status" && (
        <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "24px", alignItems: "start" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Activity size={15} style={{ color: "var(--accent-amber)" }} />
                  <span>Pre-Live Index Card Copy</span>
                </h3>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={labelStyle}>Tag / Pill Label</label>
                <input
                  type="text"
                  className="input-field"
                  value={content.statusCard.tagLabel}
                  onChange={(e) => updateSection("statusCard", { tagLabel: e.target.value })}
                  placeholder="Trust Index, pre-live"
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={labelStyle}>Card Heading</label>
                <input
                  type="text"
                  className="input-field"
                  value={content.statusCard.title}
                  onChange={(e) => updateSection("statusCard", { title: e.target.value })}
                  placeholder="Goes live at 1,000 reviews."
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={labelStyle}>Description</label>
                <textarea
                  rows={3}
                  className="input-field"
                  value={content.statusCard.description}
                  onChange={(e) => updateSection("statusCard", { description: e.target.value })}
                  style={{ resize: "vertical", fontFamily: "inherit" }}
                />
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", paddingTop: "10px", borderTop: "1px solid var(--border-subtle)" }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={labelStyle}>Locked Reviews (Current)</label>
                  <input
                    type="number"
                    min={0}
                    className="input-field"
                    value={content.statusCard.lockedReviews}
                    onChange={(e) => updateSection("statusCard", { lockedReviews: parseInt(e.target.value, 10) || 0 })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label style={labelStyle}>Target Reviews to Go Live</label>
                  <input
                    type="number"
                    min={1}
                    className="input-field"
                    value={content.statusCard.targetReviews}
                    onChange={(e) => updateSection("statusCard", { targetReviews: parseInt(e.target.value, 10) || 1000 })}
                  />
                </div>
              </div>
            </div>

            {/* Metrics Counters */}
            <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              <div className="card-header" style={{ marginBottom: 0 }}>
                <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <Layers size={15} style={{ color: "var(--accent-amber)" }} />
                  <span>Live Index Metrics Counters</span>
                </h3>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "10px" }}>
                {[
                  { key: "articlesPublished", label: "Articles" },
                  { key: "brandsListed", label: "Brands" },
                  { key: "productsListed", label: "Products" },
                  { key: "sectorsMapped", label: "Sectors" },
                ].map((item) => (
                  <div key={item.key} style={{ padding: "10px", background: "var(--bg-main)", border: "1px solid var(--border-subtle)", borderRadius: "8px" }}>
                    <label style={{ display: "block", fontSize: "10.5px", color: "var(--text-muted)", marginBottom: "4px", fontWeight: 600 }}>
                      {item.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      className="input-field"
                      style={{ padding: "6px 8px", fontFamily: "monospace", fontWeight: 700, fontSize: "14px" }}
                      value={(content.statusCard.counts as any)[item.key]}
                      onChange={(e) => updateCounts(item.key as any, parseInt(e.target.value, 10) || 0)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Status Preview Card */}
          <div className="card" style={{ position: "sticky", top: "20px" }}>
            <div className="card-header" style={{ marginBottom: "14px" }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px" }}>
                <Eye size={14} style={{ color: "var(--accent-amber)" }} />
                <span>Live Status Card Preview</span>
              </h3>
            </div>
            <div style={{ padding: "16px", borderRadius: "12px", background: "#06132f", border: "1px solid #1e3a8a", display: "flex", flexDirection: "column", gap: "14px" }}>
              <div>
                <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "4px", fontSize: "10.5px", fontWeight: 700, background: "rgba(59, 130, 246, 0.2)", color: "#93c5fd", border: "1px solid rgba(59, 130, 246, 0.4)", marginBottom: "8px" }}>
                  {content.statusCard.tagLabel}
                </span>
                <h4 style={{ fontSize: "16px", fontWeight: 700, color: "#fff", margin: "0 0 6px 0" }}>
                  {content.statusCard.title}
                </h4>
                <p style={{ fontSize: "12px", color: "#cbd5e1", lineHeight: 1.45, margin: 0 }}>
                  {content.statusCard.description}
                </p>
              </div>

              {/* Progress bar */}
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ width: "100%", height: "8px", borderRadius: "999px", background: "var(--border-subtle)", overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${progressPct}%`, background: "linear-gradient(90deg, #f59e0b, #ff5a0a)", transition: "width 0.3s ease" }} />
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-muted)" }}>
                  <span><strong style={{ color: "#fff" }}>{content.statusCard.lockedReviews.toLocaleString()}</strong> locked</span>
                  <span><strong style={{ color: "#fff" }}>{content.statusCard.targetReviews.toLocaleString()}</strong> target</span>
                </div>
              </div>

              {/* Metrics Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", paddingTop: "10px", borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
                {[
                  { label: "Articles", val: content.statusCard.counts.articlesPublished },
                  { label: "Brands", val: content.statusCard.counts.brandsListed },
                  { label: "Products", val: content.statusCard.counts.productsListed },
                  { label: "Sectors", val: content.statusCard.counts.sectorsMapped },
                ].map((m, idx) => (
                  <div key={idx} style={{ padding: "8px", background: "rgba(0, 0, 0, 0.25)", borderRadius: "6px" }}>
                    <div style={{ fontSize: "10px", color: "#94a3b8" }}>{m.label}</div>
                    <div style={{ fontSize: "14px", fontWeight: 800, color: "#fff", fontFamily: "monospace" }}>{m.val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 4. SIMULATOR COPY TAB */}
      {activeTab === "simulator" && (
        <div style={{ maxWidth: "780px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Sliders size={15} style={{ color: "var(--accent-amber)" }} />
                <span>Section 2: Interactive Simulator Copy</span>
              </h3>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={labelStyle}>Section Heading</label>
              <input
                type="text"
                className="input-field"
                value={content.simulator.title}
                onChange={(e) => updateSection("simulator", { title: e.target.value })}
                placeholder="One gesture. One truth. Then move on."
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={labelStyle}>Section Subtitle / Lead</label>
              <textarea
                rows={3}
                className="input-field"
                value={content.simulator.lead}
                onChange={(e) => updateSection("simulator", { lead: e.target.value })}
                style={{ resize: "vertical", fontFamily: "inherit" }}
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={labelStyle}>Top Pill Badge</label>
                <input
                  type="text"
                  className="input-field"
                  value={content.simulator.tag}
                  onChange={(e) => updateSection("simulator", { tag: e.target.value })}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={labelStyle}>Question Prompt</label>
                <input
                  type="text"
                  className="input-field"
                  value={content.simulator.question}
                  onChange={(e) => updateSection("simulator", { question: e.target.value })}
                />
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={labelStyle}>Prompt Hint</label>
              <input
                type="text"
                className="input-field"
                value={content.simulator.hint}
                onChange={(e) => updateSection("simulator", { hint: e.target.value })}
              />
            </div>
          </div>
        </div>
      )}

      {/* 5. SEO & METADATA TAB */}
      {activeTab === "seo" && (
        <div style={{ maxWidth: "780px", display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div className="card-header" style={{ marginBottom: 0 }}>
              <h3 style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Globe size={15} style={{ color: "var(--accent-amber)" }} />
                <span>Storefront Home Page SEO &amp; Open Graph</span>
              </h3>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={labelStyle}>Meta Title</label>
              <input
                type="text"
                className="input-field"
                value={content.seo.title}
                onChange={(e) => updateSection("seo", { title: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={labelStyle}>Meta Description</label>
              <textarea
                rows={3}
                className="input-field"
                value={content.seo.description}
                onChange={(e) => updateSection("seo", { description: e.target.value })}
                style={{ resize: "vertical", fontFamily: "inherit" }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={labelStyle}>Primary Focus Keyword</label>
              <input
                type="text"
                className="input-field"
                value={content.seo.focusKeyword || ""}
                onChange={(e) => handleFocusKeywordChange(e.target.value)}
              />
            </div>
          </div>
        </div>
      )}

      {/* 6. FULL VISUAL PREVIEW TAB */}
      {activeTab === "preview" && (
        <div className="card" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h3 style={{ fontSize: "16px" }}>Storefront Visual Composition</h3>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "4px 0 0 0" }}>
                Real-time preview of how Section 1 (Hero) and the Pre-Live Status card render together.
              </p>
            </div>
            <a
              href={`${FRONTEND_URL}/`}
              target="_blank"
              rel="noreferrer"
              className="btn btn-secondary"
            >
              <ExternalLink size={14} /> Open Storefront
            </a>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1.3fr 1fr", gap: "24px", padding: "24px", background: "#040814", border: "1px solid var(--border-subtle)", borderRadius: "12px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", padding: "4px 10px", borderRadius: "20px", background: "rgba(255, 255, 255, 0.1)", color: "#fbbf24", fontSize: "11px", fontWeight: 700, alignSelf: "flex-start" }}>
                <Shield size={12} />
                <span>{content.hero.descriptor}</span>
              </div>
              <h1 style={{ fontSize: "26px", fontWeight: 900, color: "#fff", lineHeight: 1.25, margin: 0 }}>
                {content.hero.titlePrimary} <span style={{ color: "#ff5a0a" }}>{content.hero.titleAccent}</span>
              </h1>
              <p style={{ fontSize: "13px", color: "#cbd5e1", lineHeight: 1.5, margin: 0 }}>
                {content.hero.lead}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", paddingTop: "12px" }}>
                {content.hero.promises.map((p, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: "#34d399", fontWeight: 600 }}>
                    <CheckCircle2 size={13} />
                    <span>{p}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ padding: "18px", borderRadius: "12px", background: "#06132f", border: "1px solid #1e3a8a", display: "flex", flexDirection: "column", gap: "12px" }}>
              <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: "4px", fontSize: "10.5px", fontWeight: 700, background: "rgba(59, 130, 246, 0.2)", color: "#93c5fd", border: "1px solid rgba(59, 130, 246, 0.4)", alignSelf: "flex-start" }}>
                {content.statusCard.tagLabel}
              </span>
              <h3 style={{ fontSize: "16px", fontWeight: 700, color: "#fff", margin: 0 }}>
                {content.statusCard.title}
              </h3>
              <p style={{ fontSize: "12px", color: "#cbd5e1", margin: 0 }}>
                {content.statusCard.description}
              </p>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", paddingTop: "8px", borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
                <div>
                  <div style={{ fontSize: "10px", color: "#94a3b8" }}>Articles</div>
                  <div style={{ fontSize: "15px", fontWeight: 800, color: "#fff", fontFamily: "monospace" }}>{content.statusCard.counts.articlesPublished}</div>
                </div>
                <div>
                  <div style={{ fontSize: "10px", color: "#94a3b8" }}>Brands</div>
                  <div style={{ fontSize: "15px", fontWeight: 800, color: "#fff", fontFamily: "monospace" }}>{content.statusCard.counts.brandsListed}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
