"use client";

import { useState } from "react";
import {
  FileText,
  Save,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Search,
  Globe,
} from "lucide-react";
import type { BlogPageContent } from "../../../../lib/types";
import { FRONTEND_URL } from "../../../../lib/config";

interface Props {
  initialContent: BlogPageContent;
}

export function BlogPageEditorClient({ initialContent }: Props) {
  const [content, setContent] = useState<BlogPageContent>(initialContent);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [isDirty, setIsDirty] = useState(false);

  const updateField = (field: keyof BlogPageContent, value: any) => {
    setContent((prev) => ({
      ...prev,
      [field]: value,
    }));
    setIsDirty(true);
    setSaveStatus("idle");
  };

  const updateSeo = (field: "title" | "description", value: string) => {
    setContent((prev) => ({
      ...prev,
      seo: {
        ...(prev.seo || { title: "", description: "" }),
        [field]: value,
      },
    }));
    setIsDirty(true);
    setSaveStatus("idle");
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveStatus("idle");
    setErrorMessage("");

    try {
      const res = await fetch("/api/v1/static/blog", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to save blog page content");
      }

      setSaveStatus("success");
      setIsDirty(false);
      setTimeout(() => setSaveStatus("idle"), 4000);
    } catch (e: any) {
      setSaveStatus("error");
      setErrorMessage(e.message || "Failed to save");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div style={{ maxWidth: "1000px", margin: "0 auto", padding: "28px 20px" }}>
      {/* Header bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "24px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--text-muted)", marginBottom: "4px" }}>
            <FileText size={14} />
            <span>Static Content</span>
            <span>/</span>
            <span style={{ color: "var(--accent-blue)", fontWeight: 600 }}>2. Blog Page</span>
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)", margin: 0 }}>
            Blog Archive &amp; Hero Content
          </h1>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", margin: "4px 0 0 0" }}>
            Configure the main blog storefront hero title, badge, description, and search placeholder.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <a
            href={`${FRONTEND_URL}/blog`}
            target="_blank"
            rel="noopener noreferrer"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "9px 14px",
              borderRadius: "8px",
              border: "1px solid var(--border-subtle)",
              backgroundColor: "var(--bg-surface)",
              color: "var(--text-secondary)",
              fontSize: "13px",
              fontWeight: 600,
              textDecoration: "none",
            }}
          >
            <ExternalLink size={14} />
            <span>View Live /blog</span>
          </a>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "9px 20px",
              borderRadius: "8px",
              backgroundColor: isDirty ? "var(--accent-blue)" : "#2563eb",
              color: "#ffffff",
              fontSize: "13px",
              fontWeight: 700,
              border: "none",
              cursor: isSaving ? "not-allowed" : "pointer",
              boxShadow: "0 2px 8px rgba(37,99,235,0.35)",
            }}
          >
            {isSaving ? <RefreshCw size={15} className="animate-spin" /> : <Save size={15} />}
            <span>{isSaving ? "Publishing..." : isDirty ? "Save & Publish" : "Saved"}</span>
          </button>
        </div>
      </div>

      {/* Save Notification Banners */}
      {saveStatus === "success" && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 16px", borderRadius: "10px", backgroundColor: "#ECFDF5", border: "1px solid #A7F3D0", color: "#065F46", marginBottom: "20px", fontSize: "13px" }}>
          <CheckCircle2 size={16} />
          <span>Blog page hero content successfully published. Storefront cache revalidated.</span>
        </div>
      )}
      {saveStatus === "error" && (
        <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "12px 16px", borderRadius: "10px", backgroundColor: "#FEF2F2", border: "1px solid #FECACA", color: "#991B1B", marginBottom: "20px", fontSize: "13px" }}>
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* Editor Form Card */}
      <div style={{ backgroundColor: "var(--bg-surface)", border: "1px solid var(--border-subtle)", borderRadius: "14px", padding: "24px", marginBottom: "24px" }}>
        <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--text-primary)", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
          <Sparkles size={16} className="text-amber-400" />
          <span>Hero Banner Content</span>
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {/* Badge Tag */}
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "6px" }}>
              Hero Top Badge Tag
            </label>
            <input
              type="text"
              value={content.badge || ""}
              onChange={(e) => updateField("badge", e.target.value)}
              placeholder="e.g. TrustValue Knowledge Hub"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)",
                fontSize: "13.5px",
              }}
            />
          </div>

          {/* Main Headline */}
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "6px" }}>
              Hero Main Headline (H1)
            </label>
            <input
              type="text"
              value={content.title || ""}
              onChange={(e) => updateField("title", e.target.value)}
              placeholder="e.g. Articles, Insights & Regulatory Guides"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)",
                fontSize: "14px",
                fontWeight: 700,
              }}
            />
          </div>

          {/* Hero Subtitle / Description */}
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "6px" }}>
              Hero Lead Paragraph / Description
            </label>
            <textarea
              rows={3}
              value={content.description || ""}
              onChange={(e) => updateField("description", e.target.value)}
              placeholder="Evidence-backed consumer guides, statutory explainers, and regulatory circular breakdowns..."
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)",
                fontSize: "13.5px",
                lineHeight: "1.5",
              }}
            />
          </div>

          {/* Search Placeholder */}
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "6px" }}>
              Search Bar Placeholder
            </label>
            <div style={{ position: "relative" }}>
              <Search size={15} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                value={content.searchPlaceholder || ""}
                onChange={(e) => updateField("searchPlaceholder", e.target.value)}
                placeholder="Search all research guides, statutory circulars, laws..."
                style={{
                  width: "100%",
                  padding: "10px 12px 10px 36px",
                  borderRadius: "8px",
                  border: "1px solid var(--border-subtle)",
                  backgroundColor: "var(--bg-main)",
                  color: "var(--text-primary)",
                  fontSize: "13.5px",
                }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* SEO Metadata Card */}
      <div style={{ backgroundColor: "var(--bg-surface)", border: "1px solid var(--border-subtle)", borderRadius: "14px", padding: "24px" }}>
        <h2 style={{ fontSize: "16px", fontWeight: 700, color: "var(--text-primary)", margin: "0 0 18px 0", display: "flex", alignItems: "center", gap: "8px" }}>
          <Globe size={16} className="text-blue-500" />
          <span>SEO Metadata (Google &amp; AEO)</span>
        </h2>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "6px" }}>
              SEO Meta Title
            </label>
            <input
              type="text"
              value={content.seo?.title || ""}
              onChange={(e) => updateSeo("title", e.target.value)}
              placeholder="TrustValue | Articles, Insights & Regulatory Guides"
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)",
                fontSize: "13.5px",
              }}
            />
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-secondary)", marginBottom: "6px" }}>
              SEO Meta Description
            </label>
            <textarea
              rows={2}
              value={content.seo?.description || ""}
              onChange={(e) => updateSeo("description", e.target.value)}
              placeholder="Search evidence-backed statutory explainers, circular breakdowns..."
              style={{
                width: "100%",
                padding: "10px 12px",
                borderRadius: "8px",
                border: "1px solid var(--border-subtle)",
                backgroundColor: "var(--bg-main)",
                color: "var(--text-primary)",
                fontSize: "13.5px",
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
