"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { FolderTree, Search, ExternalLink, Package, ArrowRight, Layers, Plus, X, Check, Trash2, Edit3 } from "lucide-react";
import { ResolvedCategory } from "../../../lib/types";

interface SectorSummary {
  slug: string;
  name: string;
  categories: { slug: string; name: string }[];
}

interface Props {
  initialCategories: ResolvedCategory[];
  availableSectors?: SectorSummary[];
  initialSearch?: string;
  highlightMissing?: boolean;
  missingKeys?: string[];
}

export function SectorCategoriesClient({
  initialCategories,
  availableSectors = [],
  initialSearch = "",
  highlightMissing = false,
  missingKeys = [],
}: Props) {
  const [categories, setCategories] = useState<ResolvedCategory[]>(initialCategories);
  const [selectedSector, setSelectedSector] = useState<string>("all");
  const [dismissNotice, setDismissNotice] = useState(false);
  const [isHighlightActive, setIsHighlightActive] = useState(() => {
    if (highlightMissing) return true;
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("highlightMissing") === "true";
    }
    return false;
  });

  const activeSearchQuery = useMemo(() => {
    if (initialSearch) return initialSearch;
    if (typeof window !== "undefined") {
      return new URLSearchParams(window.location.search).get("search") || "";
    }
    return "";
  }, [initialSearch]);

  const [searchQuery, setSearchQuery] = useState<string>(initialSearch || activeSearchQuery);
  const shouldHighlight = Boolean(isHighlightActive && !dismissNotice);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ResolvedCategory | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formSector, setFormSector] = useState(availableSectors[0]?.slug || "insurance");
  const [formParent, setFormParent] = useState("");
  const [formName, setFormName] = useState("");
  const [formSlug, setFormSlug] = useState("");
  const [formIntro, setFormIntro] = useState("");
  const [statusMsg, setStatusMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormSector(availableSectors[0]?.slug || "insurance");
    setFormParent("");
    setFormName("");
    setFormSlug("");
    setFormIntro("");
    setStatusMsg(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (cat: ResolvedCategory) => {
    setEditingCategory(cat);
    setFormSector(cat.sectorSlug);
    setFormParent(cat.path.length > 1 ? cat.path[0] : "");
    setFormName(cat.name);
    setFormSlug(cat.slug);
    setFormIntro("");
    setStatusMsg(null);
    setIsModalOpen(true);
  };

  // Available parent categories for currently selected sector in modal
  const currentSectorParents = useMemo(() => {
    const s = availableSectors.find((sec) => sec.slug === formSector);
    return s?.categories || [];
  }, [availableSectors, formSector]);

  const sectors = useMemo(() => {
    if (availableSectors.length > 0) {
      return availableSectors.map((s) => ({ slug: s.slug, name: s.name }));
    }
    const map = new Map<string, string>();
    categories.forEach((c) => {
      map.set(c.sectorSlug, c.sectorName);
    });
    return Array.from(map.entries()).map(([slug, name]) => ({ slug, name }));
  }, [availableSectors, categories]);

  const filtered = useMemo(() => {
    return categories.filter((c) => {
      const matchSector = selectedSector === "all" || c.sectorSlug === selectedSector;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.sectorName.toLowerCase().includes(q) ||
        c.path.join("/").toLowerCase().includes(q);

      return matchSector && matchSearch;
    });
  }, [categories, selectedSector, searchQuery]);

  const handleNameChange = (val: string) => {
    setFormName(val);
    if (!editingCategory) {
      const autoSlug = val.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
      setFormSlug(autoSlug);
    }
  };

  const handleSubmitCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSector || !formName || !formSlug) {
      setStatusMsg({ type: "error", text: "Sector, name, and slug are required." });
      return;
    }

    setIsSubmitting(true);
    setStatusMsg(null);

    try {
      if (editingCategory) {
        // Edit existing category
        const res = await fetch(`/api/v1/categories/${editingCategory.slug}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sectorSlug: formSector,
            name: formName.trim(),
            intro: formIntro.trim() || undefined,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to update category");
        }

        setCategories((prev) =>
          prev.map((c) =>
            c.slug === editingCategory.slug && c.sectorSlug === editingCategory.sectorSlug
              ? { ...c, name: formName.trim() }
              : c
          )
        );
        setStatusMsg({ type: "success", text: `Category "${formName}" updated successfully!` });
      } else {
        // Create new category
        const res = await fetch("/api/v1/categories", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sectorSlug: formSector,
            name: formName.trim(),
            slug: formSlug.trim(),
            parentCategorySlug: formParent || undefined,
            intro: formIntro.trim() || undefined,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to create category");
        }

        // Add to local state immediately
        const secObj = availableSectors.find((s) => s.slug === formSector);
        const parentPath = formParent ? [formParent, formSlug] : [formSlug];
        const newResolved: ResolvedCategory = {
          sectorSlug: formSector,
          sectorName: secObj ? secObj.name : formSector,
          slug: formSlug,
          name: formName,
          path: parentPath,
          level: formParent ? 2 : 1,
          offeringsCount: 0,
        };

        setCategories((prev) => [newResolved, ...prev]);
        setStatusMsg({ type: "success", text: `Category "${formName}" created successfully!` });
      }

      setTimeout(() => {
        setIsModalOpen(false);
        setEditingCategory(null);
        setFormName("");
        setFormSlug("");
        setFormIntro("");
        setFormParent("");
        setStatusMsg(null);
      }, 700);
    } catch (err: any) {
      setStatusMsg({ type: "error", text: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteCategory = async (sectorSlug: string, categorySlug: string, categoryName: string) => {
    const confirmed = window.confirm(
      `⚠️ Delete category "${categoryName}" from sector "${sectorSlug}"?\n\nThis cannot be undone.`
    );
    if (!confirmed) return;

    try {
      const res = await fetch(`/api/v1/categories/${categorySlug}?sectorSlug=${sectorSlug}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCategories((prev) => prev.filter(
          (c) => !(c.slug === categorySlug && c.sectorSlug === sectorSlug)
        ));
      } else {
        alert(`Failed to delete: ${data.error || "Unknown error"}`);
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Toolbar: Sector filter, Search & Add Category (Sticky Pinned) */}
      <div
        className="sticky-filter-bar"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "14px",
          padding: "16px 20px",
        }}
      >
        {/* Sector Pills */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px", alignItems: "center" }}>
          <button
            onClick={() => setSelectedSector("all")}
            style={{
              padding: "5px 12px",
              borderRadius: "6px",
              fontSize: "12px",
              fontWeight: 600,
              cursor: "pointer",
              background: selectedSector === "all" ? "var(--accent-blue)" : "var(--bg-main)",
              color: selectedSector === "all" ? "#fff" : "var(--text-secondary)",
              border: selectedSector === "all" ? "1px solid #3b82f6" : "1px solid var(--border-subtle)",
            }}
          >
            All Sectors ({categories.length})
          </button>
          {sectors.map((s) => {
            const count = categories.filter((c) => c.sectorSlug === s.slug).length;
            const active = selectedSector === s.slug;
            return (
              <button
                key={s.slug}
                onClick={() => setSelectedSector(s.slug)}
                style={{
                  padding: "5px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  fontWeight: 600,
                  cursor: "pointer",
                  background: active ? "var(--accent-blue)" : "var(--bg-main)",
                  color: active ? "#fff" : "var(--text-secondary)",
                  border: active ? "1px solid #3b82f6" : "1px solid var(--border-subtle)",
                }}
              >
                {s.name} ({count})
              </button>
            );
          })}
        </div>

        {/* Search & Add Button (Centered) */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "12px", width: "100%", paddingTop: "2px" }}>
          <div style={{ position: "relative", width: "100%", maxWidth: "440px" }}>
            <Search size={15} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
            <input
              type="text"
              placeholder="Search category name, path, or sector..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: "100%",
                padding: "8px 12px 8px 36px",
                borderRadius: "8px",
                background: "var(--bg-main)",
                border: "1px solid var(--border-subtle)",
                color: "var(--text-primary)",
                fontSize: "13px",
                outline: "none",
              }}
            />
          </div>

          <button
            onClick={handleOpenCreate}
            className="btn btn-primary"
            style={{
              whiteSpace: "nowrap",
              padding: "8px 16px",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "13px",
              borderRadius: "8px",
            }}
          >
            <Plus size={15} /> Add Category
          </button>
        </div>
      </div>

      {/* SEO Blueprint Audit Fix Banner */}
      {shouldHighlight && (
        <div
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.12)",
            border: "2px solid #ef4444",
            borderRadius: "10px",
            padding: "14px 18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            boxShadow: "0 4px 14px rgba(239, 68, 68, 0.15)",
          }}
        >
          <div style={{ display: "flex", alignItems: "flex-start", gap: "10px" }}>
            <span style={{ fontSize: "20px", lineHeight: 1 }}>🚨</span>
            <div>
              <div style={{ fontSize: "14px", fontWeight: 700, color: "#fca5a5" }}>
                On-Page SEO Blueprint: Category Filtered &amp; Highlighted for Review
              </div>
              <div style={{ fontSize: "12px", color: "#fecaca", marginTop: "2px" }}>
                Categories highlighted below require structured description, canonical review, or breadcrumb schema verification to achieve Index-Ready status.
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setDismissNotice(true);
              setIsHighlightActive(false);
            }}
            style={{
              background: "rgba(239, 68, 68, 0.2)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#fecaca",
              padding: "5px 10px",
              borderRadius: "6px",
              cursor: "pointer",
              fontSize: "12px",
              fontWeight: 600,
            }}
          >
            Dismiss Alert ✕
          </button>
        </div>
      )}

      {/* Table of Relational Categories */}
      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border-subtle)", background: "var(--bg-main)" }}>
              <th style={{ padding: "12px 16px", color: "var(--text-muted)", fontWeight: 600 }}>Category Name</th>
              <th style={{ padding: "12px 16px", color: "var(--text-muted)", fontWeight: 600 }}>Parent Sector</th>
              <th style={{ padding: "12px 16px", color: "var(--text-muted)", fontWeight: 600 }}>Taxonomy Depth</th>
              <th style={{ padding: "12px 16px", color: "var(--text-muted)", fontWeight: 600 }}>Canonical Path</th>
              <th style={{ padding: "12px 16px", color: "var(--text-muted)", fontWeight: 600 }}>Audited Products</th>
              <th style={{ padding: "12px 16px", color: "var(--text-muted)", fontWeight: 600, textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((cat, idx) => {
              const liveUrl = `http://localhost:3000/${cat.sectorSlug}/${cat.path.join("/")}`;
              const isRowTargeted = shouldHighlight && searchQuery && (
                cat.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
                cat.name.toLowerCase().includes(searchQuery.toLowerCase())
              );
              return (
                <tr
                  key={idx}
                  style={{
                    borderBottom: "1px solid var(--border-subtle)",
                    backgroundColor: isRowTargeted ? "rgba(239, 68, 68, 0.08)" : undefined,
                    outline: isRowTargeted ? "2px solid #ef4444" : undefined,
                  }}
                >
                  <td style={{ padding: "12px 16px", fontWeight: 600, color: "var(--text-primary)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px", paddingLeft: `${(cat.level - 1) * 16}px` }}>
                      <FolderTree size={14} style={{ color: cat.level === 1 ? "var(--accent-blue)" : "#a855f7" }} />
                      <span>{cat.name}</span>
                      {isRowTargeted && (
                        <span style={{ backgroundColor: "#ef4444", color: "#fff", fontSize: "10px", fontWeight: 700, padding: "1px 6px", borderRadius: "99px" }}>
                          Audit Target
                        </span>
                      )}
                    </div>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{
                      padding: "3px 8px",
                      borderRadius: "4px",
                      fontSize: "11px",
                      fontWeight: 600,
                      background: "rgba(59,130,246,0.1)",
                      color: "#60a5fa",
                      border: "1px solid rgba(59,130,246,0.2)"
                    }}>
                      {cat.sectorName}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "11px",
                      color: "var(--text-secondary)",
                      fontFamily: "var(--font-mono, monospace)"
                    }}>
                      <Layers size={12} /> Level {cat.level}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px", fontFamily: "var(--font-mono, monospace)", color: "#38bdf8", fontSize: "12px" }}>
                    /{cat.sectorSlug}/{cat.path.join("/")}
                  </td>
                  <td style={{ padding: "12px 16px" }}>
                    <span style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "12px",
                      color: cat.offeringsCount > 0 ? "var(--accent-emerald)" : "var(--text-muted)",
                      fontWeight: 600
                    }}>
                      <Package size={13} /> {cat.offeringsCount} plan{cat.offeringsCount === 1 ? "" : "s"}
                    </span>
                  </td>
                  <td style={{ padding: "12px 16px", textAlign: "right" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "8px" }}>
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(cat)}
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          background: "rgba(59, 130, 246, 0.12)",
                          border: "1px solid rgba(59, 130, 246, 0.3)",
                          color: "#60a5fa",
                          fontSize: "11px",
                          fontWeight: 600,
                          cursor: "pointer",
                          transition: "all 0.15s ease",
                        }}
                        title={`Edit category "${cat.name}"`}
                      >
                        <Edit3 size={11} /> Edit
                      </button>
                      <a
                        href={liveUrl}
                        target="_blank"
                        rel="noreferrer"
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "12px",
                          color: "var(--accent-blue)",
                          textDecoration: "none",
                          fontWeight: 600,
                        }}
                      >
                        View Live <ExternalLink size={12} />
                      </a>
                      <button
                        onClick={() => handleDeleteCategory(cat.sectorSlug, cat.slug, cat.name)}
                        style={{
                          padding: "4px 8px",
                          borderRadius: "6px",
                          background: "rgba(239, 68, 68, 0.1)",
                          border: "1px solid rgba(239, 68, 68, 0.3)",
                          color: "#f87171",
                          cursor: "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "11px",
                          fontWeight: 600,
                          transition: "all 0.15s ease",
                        }}
                        title={`Delete category "${cat.name}"`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={6} style={{ padding: "40px", textAlign: "center", color: "var(--text-muted)" }}>
                  No categories match your search filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Create Category Modal */}
      {isModalOpen && (
        <div style={{
          position: "fixed",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: "rgba(0,0,0,0.75)",
          backdropFilter: "blur(4px)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          zIndex: 9999,
          padding: "20px",
        }}>
          <div style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "14px",
            width: "100%",
            maxWidth: "520px",
            padding: "24px 28px",
            boxShadow: "0 20px 40px rgba(0,0,0,0.5)",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "18px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <FolderTree size={20} style={{ color: "var(--accent-blue)" }} />
                <h3 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>
                  {editingCategory ? `Edit Category: ${editingCategory.name}` : "Create Sector Category"}
                </h3>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingCategory(null);
                }}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", padding: "4px" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitCategory} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
              {/* Sector Selection */}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "6px" }}>
                  Parent Sector Hub * {editingCategory && "(Locked during edit)"}
                </label>
                <select
                  value={formSector}
                  disabled={Boolean(editingCategory)}
                  onChange={(e) => {
                    setFormSector(e.target.value);
                    setFormParent("");
                  }}
                  className="input-field"
                  style={{ width: "100%", padding: "8px 12px", opacity: editingCategory ? 0.7 : 1 }}
                >
                  {sectors.map((s) => (
                    <option key={s.slug} value={s.slug}>
                      {s.name} ({s.slug})
                    </option>
                  ))}
                </select>
              </div>

              {/* Parent Category (Optional) */}
              {!editingCategory && (
                <div>
                  <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "6px" }}>
                    Parent Category (Optional - for Level 2 nesting)
                  </label>
                  <select
                    value={formParent}
                    onChange={(e) => setFormParent(e.target.value)}
                    className="input-field"
                    style={{ width: "100%", padding: "8px 12px" }}
                  >
                    <option value="">-- None (Top-Level Category) --</option>
                    {currentSectorParents.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name} ({c.slug})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category Name */}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "6px" }}>
                  Category Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Critical Illness Insurance"
                  value={formName}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="input-field"
                  style={{ width: "100%", padding: "8px 12px" }}
                  required
                />
              </div>

              {/* Slug */}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "6px" }}>
                  URL Slug * {editingCategory && "(Immutable canonical identifier)"}
                </label>
                <input
                  type="text"
                  placeholder="e.g. critical-illness-insurance"
                  value={formSlug}
                  disabled={Boolean(editingCategory)}
                  onChange={(e) => setFormSlug(e.target.value)}
                  className="input-field"
                  style={{ width: "100%", padding: "8px 12px", fontFamily: "var(--font-mono, monospace)", opacity: editingCategory ? 0.7 : 1 }}
                  required
                />
                <span style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px", display: "block" }}>
                  Canonical URL: /{formSector}/{formParent ? `${formParent}/` : ""}{formSlug || "..."}
                </span>
              </div>

              {/* Intro / Description */}
              <div>
                <label style={{ display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "6px" }}>
                  Description / Intro (Optional)
                </label>
                <textarea
                  placeholder="Brief summary explaining what this category covers..."
                  value={formIntro}
                  onChange={(e) => setFormIntro(e.target.value)}
                  className="input-field"
                  style={{ width: "100%", minHeight: "60px", padding: "8px 12px" }}
                />
              </div>

              {/* Status Message */}
              {statusMsg && (
                <div style={{
                  padding: "8px 12px",
                  borderRadius: "6px",
                  fontSize: "12px",
                  background: statusMsg.type === "success" ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
                  color: statusMsg.type === "success" ? "var(--accent-emerald)" : "var(--accent-rose)",
                  border: `1px solid ${statusMsg.type === "success" ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
                }}>
                  {statusMsg.text}
                </div>
              )}

              {/* Actions */}
              <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "8px" }}>
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingCategory(null);
                  }}
                  className="btn btn-secondary"
                  disabled={isSubmitting}
                  style={{
                    padding: "8px 16px",
                    borderRadius: "6px",
                    background: "rgba(255,255,255,0.06)",
                    color: "var(--text-secondary)",
                    border: "1px solid var(--border-subtle)",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={isSubmitting}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                    padding: "8px 16px",
                    borderRadius: "6px",
                    background: "#2563eb",
                    color: "#ffffff",
                    border: "1px solid #3b82f6",
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {isSubmitting ? "Saving..." : editingCategory ? <><Check size={14} /> Update Category</> : <><Check size={14} /> Save Category</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default SectorCategoriesClient;
