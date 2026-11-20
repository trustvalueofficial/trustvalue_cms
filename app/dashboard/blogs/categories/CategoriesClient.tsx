"use client";

import { useState } from "react";
import {
  FolderTree,
  ExternalLink,
  Pencil,
  Save,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Search,
  Sparkles,
  Layers,
  FileText,
  Shield,
  ArrowRight,
} from "lucide-react";
import type { BlogCategory } from "../../../../lib/types";
import { FRONTEND_URL } from "../../../../lib/config";

interface Props {
  initialCategories: BlogCategory[];
}

export function CategoriesClient({ initialCategories }: Props) {
  const [categories, setCategories] = useState<BlogCategory[]>(initialCategories);
  const [editingCategory, setEditingCategory] = useState<BlogCategory | null>(
    initialCategories[0] || null
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "success" | "error">("idle");
  const [statusMessage, setStatusMessage] = useState("");

  // Edit form state
  const [formName, setFormName] = useState(editingCategory?.name || "");
  const [formSlug, setFormSlug] = useState(editingCategory?.slug || "");
  const [formHeroTitle, setFormHeroTitle] = useState(editingCategory?.heroTitle || "");
  const [formBadge, setFormBadge] = useState(editingCategory?.badge || "");
  const [formDesc, setFormDesc] = useState(editingCategory?.description || "");
  const [formSeoTitle, setFormSeoTitle] = useState(editingCategory?.seoTitle || "");
  const [formSeoDesc, setFormSeoDesc] = useState(editingCategory?.seoDescription || "");

  const startEdit = (cat: BlogCategory) => {
    setEditingCategory(cat);
    setFormName(cat.name);
    setFormSlug(cat.slug);
    setFormHeroTitle(cat.heroTitle || "");
    setFormBadge(cat.badge || "");
    setFormDesc(cat.description || "");
    setFormSeoTitle(cat.seoTitle || "");
    setFormSeoDesc(cat.seoDescription || "");
    setSaveStatus("idle");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formSlug.trim()) {
      setSaveStatus("error");
      setStatusMessage("Category name and slug are required.");
      return;
    }

    setIsSaving(true);
    setSaveStatus("idle");

    const payload: BlogCategory = {
      ...(editingCategory || { id: formSlug, slug: formSlug, name: formName }),
      name: formName.trim(),
      slug: formSlug.trim(),
      heroTitle: formHeroTitle.trim(),
      badge: formBadge.trim(),
      description: formDesc.trim(),
      seoTitle: formSeoTitle.trim(),
      seoDescription: formSeoDesc.trim(),
    };

    try {
      const res = await fetch("/api/v1/blogs/categories", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (!res.ok || !json.ok) {
        throw new Error(json.error || "Failed to update category.");
      }

      setCategories(json.data || categories);
      setEditingCategory(payload);
      setSaveStatus("success");
      setStatusMessage(`Category "${payload.name}" updated and revalidated successfully!`);
      setTimeout(() => setSaveStatus("idle"), 4000);
    } catch (err: any) {
      setSaveStatus("error");
      setStatusMessage(err.message || "An unexpected error occurred.");
    } finally {
      setIsSaving(false);
    }
  };

  const filteredCategories = categories.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      (c.heroTitle && c.heroTitle.toLowerCase().includes(q))
    );
  });

  const totalArticles = categories.reduce((sum, c) => sum + (c.articleCount || 0), 0);
  const activeCategoriesCount = categories.filter((c) => (c.articleCount || 0) > 0).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", paddingBottom: "60px" }}>
      {/* 1. Header Banner */}
      <div className="card" style={{ padding: "24px", background: "linear-gradient(135deg, #0d1527 0%, #080d1a 100%)", border: "1px solid var(--border-strong)" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "20px", flexWrap: "wrap" }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.5px", color: "var(--accent-amber)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                <Sparkles size={12} /> Research &amp; Content Publishing
              </span>
              <span style={{ color: "var(--text-muted)" }}>/</span>
              <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>Taxonomy Silos</span>
            </div>
            <h1 style={{ fontSize: "24px", fontWeight: 800, color: "var(--text-primary)", display: "flex", alignItems: "center", gap: "10px", margin: "0 0 6px 0", letterSpacing: "-0.3px" }}>
              <FolderTree size={24} style={{ color: "var(--accent-amber)" }} />
              Blog Categories &amp; Sector Silos
            </h1>
            <p style={{ fontSize: "13.5px", color: "var(--text-secondary)", maxWidth: "680px", lineHeight: 1.5, margin: 0 }}>
              Blog categories map directly to live sectors. Each category powers an independent storefront research hub at <code style={{ color: "var(--accent-amber)", fontFamily: "monospace", padding: "1px 6px", background: "rgba(245, 158, 11, 0.1)", borderRadius: "4px" }}>/blog/[slug]</code> with ecommerce-style side filters and article linking.
            </p>
          </div>

          {/* Quick Metrics Bar */}
          <div style={{ display: "flex", alignItems: "center", gap: "16px", padding: "12px 18px", background: "var(--bg-main)", border: "1px solid var(--border-subtle)", borderRadius: "10px" }}>
            <div>
              <span style={{ display: "block", fontSize: "10px", textTransform: "uppercase", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.5px" }}>Categories</span>
              <span style={{ fontSize: "18px", fontWeight: 800, color: "var(--accent-amber)", fontFamily: "monospace" }}>{categories.length}</span>
            </div>
            <div style={{ width: "1px", height: "24px", background: "var(--border-strong)" }} />
            <div>
              <span style={{ display: "block", fontSize: "10px", textTransform: "uppercase", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.5px" }}>Articles</span>
              <span style={{ fontSize: "18px", fontWeight: 800, color: "var(--text-primary)", fontFamily: "monospace" }}>{totalArticles}</span>
            </div>
            <div style={{ width: "1px", height: "24px", background: "var(--border-strong)" }} />
            <div>
              <span style={{ display: "block", fontSize: "10px", textTransform: "uppercase", fontWeight: 700, color: "var(--text-muted)", letterSpacing: "0.5px" }}>Active Silos</span>
              <span style={{ fontSize: "18px", fontWeight: 800, color: "var(--accent-emerald)", fontFamily: "monospace" }}>{activeCategoriesCount}</span>
            </div>
          </div>
        </div>

        {/* Feedback Banners */}
        {saveStatus === "success" && (
          <div style={{ marginTop: "16px", padding: "12px 16px", background: "rgba(16, 185, 129, 0.12)", border: "1px solid rgba(16, 185, 129, 0.35)", borderRadius: "8px", color: "#34d399", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
            <CheckCircle2 size={16} style={{ color: "#34d399", flexShrink: 0 }} />
            <span>{statusMessage}</span>
          </div>
        )}
        {saveStatus === "error" && (
          <div style={{ marginTop: "16px", padding: "12px 16px", background: "rgba(239, 68, 68, 0.12)", border: "1px solid rgba(239, 68, 68, 0.35)", borderRadius: "8px", color: "#f87171", fontSize: "13px", display: "flex", alignItems: "center", gap: "8px" }}>
            <AlertCircle size={16} style={{ color: "#f87171", flexShrink: 0 }} />
            <span>{statusMessage}</span>
          </div>
        )}
      </div>

      {/* 2. Main Two-Column Layout */}
      <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: "24px", alignItems: "start" }}>
        
        {/* LEFT COLUMN: EDIT FORM */}
        <div className="card" style={{ position: "sticky", top: "20px" }}>
          <div className="card-header" style={{ marginBottom: "16px", paddingBottom: "12px" }}>
            <h3 style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14.5px" }}>
              <Pencil size={15} style={{ color: "var(--accent-amber)" }} />
              <span>{editingCategory ? `Edit: ${editingCategory.name}` : "Edit Category Silo"}</span>
            </h3>
            {editingCategory && (
              <a
                href={`${FRONTEND_URL}/blog/${editingCategory.slug}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "4px 8px",
                  fontSize: "11px",
                  fontWeight: 600,
                  color: "var(--text-secondary)",
                  background: "var(--bg-hover)",
                  border: "1px solid var(--border-strong)",
                  borderRadius: "6px",
                  textDecoration: "none",
                }}
              >
                <ExternalLink size={11} /> Live Page
              </a>
            )}
          </div>

          <form onSubmit={handleSave} style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            {/* Category Name */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--text-secondary)", letterSpacing: "0.5px", marginBottom: "6px" }}>
                Category Name *
              </label>
              <input
                type="text"
                className="input-field"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                placeholder="e.g. Insurance & Risk Protection"
                required
              />
            </div>

            {/* Slug & Badge */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--text-secondary)", letterSpacing: "0.5px", marginBottom: "6px" }}>
                  Slug *
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={formSlug}
                  onChange={(e) => setFormSlug(e.target.value)}
                  placeholder="e.g. insurance"
                  style={{ fontFamily: "monospace", fontSize: "12px" }}
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ display: "block", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--text-secondary)", letterSpacing: "0.5px", marginBottom: "6px" }}>
                  Badge Tag
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={formBadge}
                  onChange={(e) => setFormBadge(e.target.value)}
                  placeholder="e.g. IRDAI Directives"
                  style={{ fontSize: "12px" }}
                />
              </div>
            </div>

            {/* Permalink preview */}
            <div style={{ fontSize: "11px", color: "var(--text-muted)", fontFamily: "monospace", padding: "4px 8px", background: "var(--bg-main)", borderRadius: "6px", border: "1px dashed var(--border-subtle)" }}>
              URL: /blog/{formSlug}
            </div>

            {/* Hero Headline */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--text-secondary)", letterSpacing: "0.5px", marginBottom: "6px" }}>
                Storefront Hero Headline
              </label>
              <input
                type="text"
                className="input-field"
                value={formHeroTitle}
                onChange={(e) => setFormHeroTitle(e.target.value)}
                placeholder="e.g. Insurance Consumer Research & Regulatory Claims Audits"
              />
            </div>

            {/* Description */}
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label style={{ display: "block", fontSize: "11px", fontWeight: 700, textTransform: "uppercase", color: "var(--text-secondary)", letterSpacing: "0.5px", marginBottom: "6px" }}>
                Editorial Scope &amp; Summary
              </label>
              <textarea
                rows={3}
                className="input-field"
                value={formDesc}
                onChange={(e) => setFormDesc(e.target.value)}
                placeholder="In-depth consumer analyses, statutory circular breakdowns, and claim settlement rights..."
                style={{ resize: "vertical", fontFamily: "inherit", fontSize: "13px", lineHeight: 1.45 }}
              />
            </div>

            {/* SEO section */}
            <div style={{ paddingTop: "10px", borderTop: "1px solid var(--border-subtle)", display: "flex", flexDirection: "column", gap: "10px" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                SEO Metadata (Google &amp; AEO)
              </span>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ display: "block", fontSize: "10.5px", color: "var(--text-secondary)", marginBottom: "4px" }}>
                  SEO Meta Title
                </label>
                <input
                  type="text"
                  className="input-field"
                  value={formSeoTitle}
                  onChange={(e) => setFormSeoTitle(e.target.value)}
                  placeholder="Insurance Consumer Research & Regulatory Audits | TrustValue"
                  style={{ fontSize: "12px", padding: "8px 10px" }}
                />
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label style={{ display: "block", fontSize: "10.5px", color: "var(--text-secondary)", marginBottom: "4px" }}>
                  SEO Meta Description
                </label>
                <textarea
                  rows={2}
                  className="input-field"
                  value={formSeoDesc}
                  onChange={(e) => setFormSeoDesc(e.target.value)}
                  placeholder="Independent regulatory analysis of Indian insurance providers and claim settlement SLAs..."
                  style={{ resize: "vertical", fontFamily: "inherit", fontSize: "12px", padding: "8px 10px" }}
                />
              </div>
            </div>

            {/* Submit Button */}
            <div style={{ paddingTop: "6px" }}>
              <button
                type="submit"
                disabled={isSaving}
                style={{
                  width: "100%",
                  padding: "10px 18px",
                  fontSize: "13.5px",
                  fontWeight: 700,
                  color: "#030712",
                  background: isSaving ? "#f59e0b" : "#fbbf24",
                  borderRadius: "8px",
                  border: "none",
                  cursor: isSaving ? "not-allowed" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  boxShadow: "0 4px 12px rgba(251, 191, 36, 0.25)",
                }}
              >
                {isSaving ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Saving Category...</span>
                  </>
                ) : (
                  <>
                    <Save size={14} />
                    <span>Save &amp; Revalidate Category</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* RIGHT COLUMN: SEARCH & CATEGORY DIRECTORY TABLE */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          
          {/* Search toolbar */}
          <div className="card" style={{ padding: "14px 18px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "16px" }}>
            <div style={{ position: "relative", flex: 1 }}>
              <Search size={15} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <input
                type="text"
                placeholder="Search categories by name, slug, or sector..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field"
                style={{ paddingLeft: "36px", fontSize: "13px" }}
              />
            </div>
            <span style={{ fontSize: "12px", color: "var(--text-muted)", whiteSpace: "nowrap", fontWeight: 600 }}>
              Showing {filteredCategories.length} of {categories.length}
            </span>
          </div>

          {/* Table */}
          <div className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div className="table-container" style={{ border: "none", borderRadius: 0 }}>
              <table>
                <thead>
                  <tr>
                    <th>Category &amp; Silo</th>
                    <th>Permalinks</th>
                    <th style={{ textAlign: "center" }}>Articles</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCategories.map((cat) => {
                    const isSelected = editingCategory?.slug === cat.slug;
                    return (
                      <tr
                        key={cat.slug}
                        style={{
                          backgroundColor: isSelected ? "rgba(245, 158, 11, 0.08)" : undefined,
                          transition: "background-color 0.15s ease",
                        }}
                      >
                        <td>
                          <div style={{ fontWeight: 700, color: isSelected ? "var(--accent-amber)" : "var(--text-primary)", display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: isSelected ? "var(--accent-amber)" : "var(--border-strong)", flexShrink: 0 }} />
                            <span>{cat.name}</span>
                          </div>
                          {cat.heroTitle && (
                            <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px", maxWidth: "340px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                              {cat.heroTitle}
                            </div>
                          )}
                        </td>
                        <td style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--text-secondary)" }}>
                          /blog/{cat.slug}
                        </td>
                        <td style={{ textAlign: "center" }}>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "2px 8px",
                              borderRadius: "12px",
                              fontSize: "11px",
                              fontWeight: 700,
                              fontFamily: "monospace",
                              backgroundColor: (cat.articleCount || 0) > 0 ? "rgba(16, 185, 129, 0.15)" : "var(--bg-hover)",
                              color: (cat.articleCount || 0) > 0 ? "#34d399" : "var(--text-muted)",
                              border: (cat.articleCount || 0) > 0 ? "1px solid rgba(16, 185, 129, 0.3)" : "1px solid var(--border-subtle)",
                            }}
                          >
                            {cat.articleCount || 0}
                          </span>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                            <a
                              href={`${FRONTEND_URL}/blog/${cat.slug}`}
                              target="_blank"
                              rel="noreferrer"
                              className="btn btn-xs btn-secondary"
                              style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}
                            >
                              <ExternalLink size={11} /> View
                            </a>
                            <button
                              type="button"
                              onClick={() => startEdit(cat)}
                              style={{
                                padding: "4px 10px",
                                fontSize: "12px",
                                fontWeight: 600,
                                borderRadius: "6px",
                                border: isSelected ? "1px solid #f59e0b" : "1px solid var(--border-strong)",
                                background: isSelected ? "#f59e0b" : "var(--bg-hover)",
                                color: isSelected ? "#000" : "var(--text-primary)",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "4px",
                              }}
                            >
                              <Pencil size={11} /> Edit
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredCategories.length === 0 && (
                    <tr>
                      <td colSpan={4} style={{ textAlign: "center", padding: "32px 16px", color: "var(--text-muted)" }}>
                        No categories found matching &quot;{searchQuery}&quot;.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
