"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Plus,
  Search,
  ArrowRight,
  Sparkles,
  FileSpreadsheet,
  Download,
  Clock,
  Trash2,
  CheckCircle2,
  X,
  Calendar,
  Eye,
  MessageSquare,
  ExternalLink,
  EyeOff,
  Globe,
  Zap,
  RotateCcw,
  Layers,
  FileText,
} from "lucide-react";
import { BlogPost, ContentStatus } from "../../../lib/types";
import { analyzeSEO } from "../../../lib/seo-engine";
import { FRONTEND_URL } from "../../../lib/config";

interface Props {
  initialBlogs: BlogPost[];
}

type StatusTab = "all" | "published" | "scheduled" | "draft";

export function BlogsClient({ initialBlogs }: Props) {
  const router = useRouter();
  const [blogs, setBlogs] = useState<BlogPost[]>(initialBlogs);
  const [query, setQuery] = useState("");
  const [selectedSector, setSelectedSector] = useState("all");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(25);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const availableSectors = useMemo(() => {
    const base = new Set(["insurance", "real-estate", "healthcare", "banking", "investments", "universal", "general"]);
    for (const b of blogs) {
      if (b.sector) base.add(b.sector);
    }
    return [...base].sort();
  }, [blogs]);

  // Status counts
  const counts = useMemo(() => {
    const all = blogs.length;
    const published = blogs.filter((b) => b.status === "published").length;
    const scheduled = blogs.filter((b) => b.status === "scheduled").length;
    const drafts = blogs.filter((b) => b.status === "draft" || b.status === "in_review").length;
    return { all, published, scheduled, drafts };
  }, [blogs]);

  // Filter articles
  const filtered = useMemo(() => {
    return blogs.filter((b) => {
      const matchesQuery =
        !query ||
        b.title.toLowerCase().includes(query.toLowerCase()) ||
        b.summary.toLowerCase().includes(query.toLowerCase()) ||
        b.slug.toLowerCase().includes(query.toLowerCase()) ||
        b.author.toLowerCase().includes(query.toLowerCase());
      const matchesSector = selectedSector === "all" || b.sector === selectedSector;
      const matchesCategory = selectedCategory === "all" || b.categorySlug === selectedCategory || b.sector === selectedCategory;
      const matchesStatus =
        statusTab === "all" ||
        (statusTab === "published" && b.status === "published") ||
        (statusTab === "scheduled" && b.status === "scheduled") ||
        (statusTab === "draft" && (b.status === "draft" || b.status === "in_review"));
      return matchesQuery && matchesSector && matchesCategory && matchesStatus;
    });
  }, [blogs, query, selectedSector, selectedCategory, statusTab]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginatedBlogs = filtered.slice((page - 1) * perPage, page * perPage);

  // Scheduled articles info
  const scheduledBlogs = blogs
    .filter((b) => b.status === "scheduled")
    .sort((a, b) => (a.publishedAt || "").localeCompare(b.publishedAt || ""));
  const nextScheduled = scheduledBlogs[0];

  const handleDeleteOne = async (slug: string, title: string) => {
    if (!confirm(`Are you sure you want to delete article "${title}"?`)) return;
    try {
      await fetch(`/api/v1/blogs/${slug}`, { method: "DELETE" });
      setBlogs((prev) => prev.filter((b) => b.slug !== slug));
    } catch (e: any) {
      alert("Failed to delete article: " + e.message);
    }
  };

  const handleToggleStatus = async (blog: BlogPost) => {
    const nextStatus = blog.status === "published" ? "draft" : "published";
    const updated = {
      ...blog,
      status: nextStatus,
      publishedAt: nextStatus === "published" ? blog.publishedAt || new Date().toISOString() : blog.publishedAt,
    };
    try {
      await fetch(`/api/v1/blogs/${blog.slug}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updated),
      });
      setBlogs((prev) => prev.map((b) => (b.slug === blog.slug ? { ...b, status: nextStatus } : b)));
    } catch (e: any) {
      alert("Failed to update status: " + e.message);
    }
  };
  const dueCount = scheduledBlogs.filter(
    (b) => b.publishedAt && new Date(b.publishedAt) <= new Date()
  ).length;

  // Selection handlers
  const toggleSelect = (slug: string) => {
    const next = new Set(selectedIds);
    if (next.has(slug)) next.delete(slug);
    else next.add(slug);
    setSelectedIds(next);
  };

  const allPageSelected =
    paginatedBlogs.length > 0 && paginatedBlogs.every((b) => selectedIds.has(b.slug));

  const toggleSelectAll = () => {
    if (allPageSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(paginatedBlogs.map((b) => b.slug)));
    }
  };

  const clearSelection = () => setSelectedIds(new Set());

  const handleBulkDelete = async () => {
    if (selectedIds.size === 0 || bulkBusy) return;
    if (!confirm(`Permanently delete ${selectedIds.size} selected article(s)?`)) return;

    setBulkBusy(true);
    setBulkNotice(null);
    const targets = [...selectedIds];
    const deletedSlugs = new Set<string>();
    const failed: string[] = [];

    for (let i = 0; i < targets.length; i += 4) {
      const chunk = targets.slice(i, i + 4);
      const results = await Promise.allSettled(
        chunk.map(async (slug) => {
          const res = await fetch(`/api/v1/blogs/${slug}`, { method: "DELETE" });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return slug;
        }),
      );
      results.forEach((r, idx) => {
        if (r.status === "fulfilled") deletedSlugs.add(r.value);
        else failed.push(chunk[idx]);
      });
    }

    if (deletedSlugs.size > 0) {
      setBlogs((prev) => prev.filter((b) => !deletedSlugs.has(b.slug)));
      clearSelection();
      router.refresh();
    }

    setBulkNotice(
      failed.length === 0
        ? { type: "success", text: `Deleted ${deletedSlugs.size} article(s) from SQL.` }
        : {
            type: "error",
            text: `Deleted ${deletedSlugs.size} article(s); ${failed.length} failed.`,
          },
    );
    setBulkBusy(false);
  };

  const handleBulkStatusChange = async (targetStatus: "published" | "draft") => {
    if (selectedIds.size === 0 || bulkBusy) return;
    const actionLabel = targetStatus === "published" ? "Publish" : "Move to Draft";
    if (!confirm(`${actionLabel} ${selectedIds.size} selected article(s)?`)) return;

    setBulkBusy(true);
    setBulkNotice(null);
    const targetBlogs = blogs.filter((b) => selectedIds.has(b.slug));
    const updatedMap = new Map<string, BlogPost>();
    const failed: string[] = [];

    for (let i = 0; i < targetBlogs.length; i += 4) {
      const chunk = targetBlogs.slice(i, i + 4);
      const results = await Promise.allSettled(
        chunk.map(async (blog) => {
          const nextBlog: BlogPost = {
            ...blog,
            status: targetStatus,
            publishedAt:
              targetStatus === "published"
                ? blog.publishedAt || new Date().toISOString()
                : blog.publishedAt,
            updatedAt: new Date().toISOString(),
          };
          const res = await fetch(`/api/v1/blogs/${blog.slug}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(nextBlog),
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return nextBlog;
        }),
      );
      results.forEach((r, idx) => {
        if (r.status === "fulfilled") updatedMap.set(r.value.slug, r.value);
        else failed.push(chunk[idx].slug);
      });
    }

    if (updatedMap.size > 0) {
      setBlogs((prev) => prev.map((b) => updatedMap.get(b.slug) ?? b));
      clearSelection();
      router.refresh();
    }

    setBulkNotice(
      failed.length === 0
        ? {
            type: "success",
            text:
              targetStatus === "published"
                ? `Published ${updatedMap.size} article(s) to SQL and synced frontend.`
                : `Moved ${updatedMap.size} article(s) to Draft.`,
          }
        : {
            type: "error",
            text: `Updated ${updatedMap.size} article(s); ${failed.length} failed.`,
          },
    );
    setBulkBusy(false);
  };

  const formatRelativeTime = (dateStr: string) => {
    const diff = new Date(dateStr).getTime() - Date.now();
    if (diff <= 0) return "Due now";
    const hours = Math.round(diff / 3600000);
    const days = Math.round(diff / 86400000);
    if (hours < 24) return `In ${Math.max(1, hours)} hr${hours > 1 ? "s" : ""}`;
    return `In ${days} day${days > 1 ? "s" : ""}`;
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Page Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <h2
            style={{
              fontSize: "22px",
              fontWeight: 700,
              letterSpacing: "-0.4px",
              marginBottom: "4px",
            }}
          >
            All Articles & Research
          </h2>
          <p
            style={{
              color: "var(--text-muted)",
              fontSize: "13px",
            }}
          >
            Manage, edit, schedule, or bulk upload content via Excel
            spreadsheets.
          </p>
        </div>
        <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
          <Link
            href="/dashboard/blogs/import"
            className="btn btn-secondary btn-sm"
          >
            <FileSpreadsheet size={14} /> Bulk Import & Scheduler
          </Link>
          <button className="btn btn-secondary btn-sm">
            <Download size={14} /> Export to CSV
          </button>
          <Link href="/dashboard/blogs/new" className="btn btn-primary btn-sm">
            <Plus size={14} /> New Article
          </Link>
        </div>
      </div>

      {/* Sticky Filter Toolbar (Status Tabs + Search & Sector Controls) */}
      <div
        className="sticky-filter-bar"
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          padding: "14px 18px",
        }}
      >
        {/* Status Filter Tabs Row */}
        <div className="status-tabs" style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: 0 }}>
          {/* Tab: All */}
          <button
            className={`tab-btn ${statusTab === "all" ? "active" : ""}`}
            onClick={() => { setStatusTab("all"); setPage(1); }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease",
              background: statusTab === "all" ? "linear-gradient(135deg, #2563eb, #1d4ed8)" : "rgba(255, 255, 255, 0.04)",
              color: statusTab === "all" ? "#ffffff" : "var(--text-secondary)",
              border: statusTab === "all" ? "1px solid #3b82f6" : "1px solid var(--border-subtle)",
              boxShadow: statusTab === "all" ? "0 2px 10px rgba(37, 99, 235, 0.35)" : "none",
            }}
          >
            <Layers size={13} />
            <span>All</span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "1px 7px",
                borderRadius: "10px",
                background: statusTab === "all" ? "rgba(255, 255, 255, 0.22)" : "rgba(255, 255, 255, 0.08)",
                color: statusTab === "all" ? "#ffffff" : "var(--text-muted)",
              }}
            >
              {counts.all}
            </span>
          </button>

          {/* Tab: Published */}
          <button
            className={`tab-btn ${statusTab === "published" ? "active" : ""}`}
            onClick={() => { setStatusTab("published"); setPage(1); }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease",
              background: statusTab === "published" ? "linear-gradient(135deg, #059669, #047857)" : "rgba(16, 185, 129, 0.08)",
              color: statusTab === "published" ? "#ffffff" : "#34d399",
              border: statusTab === "published" ? "1px solid #10b981" : "1px solid rgba(16, 185, 129, 0.25)",
              boxShadow: statusTab === "published" ? "0 2px 10px rgba(16, 185, 129, 0.35)" : "none",
            }}
          >
            <CheckCircle2 size={13} />
            <span>Published</span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "1px 7px",
                borderRadius: "10px",
                background: statusTab === "published" ? "rgba(255, 255, 255, 0.22)" : "rgba(16, 185, 129, 0.18)",
                color: statusTab === "published" ? "#ffffff" : "#34d399",
              }}
            >
              {counts.published}
            </span>
          </button>

          {/* Tab: Scheduled */}
          <button
            className={`tab-btn ${statusTab === "scheduled" ? "active active-scheduled" : ""}`}
            onClick={() => { setStatusTab("scheduled"); setPage(1); }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease",
              background: statusTab === "scheduled" ? "linear-gradient(135deg, #7c3aed, #6d28d9)" : "rgba(168, 85, 247, 0.08)",
              color: statusTab === "scheduled" ? "#ffffff" : "#c084fc",
              border: statusTab === "scheduled" ? "1px solid #a855f7" : "1px solid rgba(168, 85, 247, 0.25)",
              boxShadow: statusTab === "scheduled" ? "0 2px 10px rgba(168, 85, 247, 0.35)" : "none",
            }}
          >
            <Clock size={13} />
            <span>Scheduled</span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "1px 7px",
                borderRadius: "10px",
                background: statusTab === "scheduled" ? "rgba(255, 255, 255, 0.22)" : "rgba(168, 85, 247, 0.18)",
                color: statusTab === "scheduled" ? "#ffffff" : "#c084fc",
              }}
            >
              {counts.scheduled}
            </span>
          </button>

          {/* Tab: Drafts */}
          <button
            className={`tab-btn ${statusTab === "draft" ? "active" : ""}`}
            onClick={() => { setStatusTab("draft"); setPage(1); }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              padding: "6px 14px",
              borderRadius: "8px",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
              transition: "all 0.15s ease",
              background: statusTab === "draft" ? "linear-gradient(135deg, #d97706, #b45309)" : "rgba(245, 158, 11, 0.08)",
              color: statusTab === "draft" ? "#ffffff" : "#fbbf24",
              border: statusTab === "draft" ? "1px solid #f59e0b" : "1px solid rgba(245, 158, 11, 0.25)",
              boxShadow: statusTab === "draft" ? "0 2px 10px rgba(245, 158, 11, 0.35)" : "none",
            }}
          >
            <FileText size={13} />
            <span>Drafts</span>
            <span
              style={{
                fontSize: "11px",
                fontWeight: 700,
                padding: "1px 7px",
                borderRadius: "10px",
                background: statusTab === "draft" ? "rgba(255, 255, 255, 0.22)" : "rgba(245, 158, 11, 0.18)",
                color: statusTab === "draft" ? "#ffffff" : "#fbbf24",
              }}
            >
              {counts.drafts}
            </span>
          </button>

          {dueCount > 0 && (
            <button
              className="btn btn-sm"
              style={{
                background: "#10B981",
                borderColor: "#10B981",
                color: "#fff",
                marginLeft: "auto",
                fontWeight: 600,
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                padding: "6px 14px",
                borderRadius: "8px",
              }}
            >
              <Zap size={13} /> Publish {dueCount} Due Now &amp; Sync GSC
            </button>
          )}
        </div>

        {/* Search & Sector Filters Row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            flexWrap: "wrap",
          }}
        >
          <div style={{ position: "relative", flex: 1, minWidth: "250px" }}>
            <Search
              size={16}
              style={{
                position: "absolute",
                left: "12px",
                top: "12px",
                color: "var(--text-muted)",
              }}
            />
            <input
              type="text"
              placeholder="Search articles by title, slug, excerpt, or author..."
              value={query}
              onChange={(e) => { setQuery(e.target.value); setPage(1); }}
              className="input-field"
              style={{ paddingLeft: "36px" }}
            />
          </div>

          <select
            value={selectedSector}
            onChange={(e) => { setSelectedSector(e.target.value); setPage(1); }}
            className="input-field"
            style={{ width: "180px" }}
          >
            <option value="all">All Sectors</option>
            {availableSectors.map((sec) => (
              <option key={sec} value={sec}>
                {sec}
              </option>
            ))}
          </select>

          <select
            value={statusTab}
            onChange={(e) => { setStatusTab(e.target.value as StatusTab); setPage(1); }}
            className="input-field"
            style={{ width: "160px" }}
            aria-label="Filter by status"
          >
            <option value="all">All Status ({counts.all})</option>
            <option value="published">Published ({counts.published})</option>
            <option value="draft">Drafts ({counts.drafts})</option>
            <option value="scheduled">Scheduled ({counts.scheduled})</option>
          </select>

          <div className="per-page-selector">
            <span>Show</span>
            <select
              value={perPage}
              onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
            >
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
              <option value={200}>200</option>
              <option value={500}>All</option>
            </select>
            <span>per page</span>
          </div>
        </div>
      </div>

      {bulkNotice && (
        <div
          style={{
            padding: "10px 14px",
            borderRadius: "8px",
            backgroundColor:
              bulkNotice.type === "success"
                ? "rgba(16, 185, 129, 0.12)"
                : "rgba(244, 63, 94, 0.12)",
            border:
              bulkNotice.type === "success"
                ? "1px solid rgba(16, 185, 129, 0.35)"
                : "1px solid rgba(244, 63, 94, 0.35)",
            color: bulkNotice.type === "success" ? "#6ee7b7" : "#fda4af",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <span>{bulkNotice.text}</span>
          <button
            type="button"
            onClick={() => setBulkNotice(null)}
            style={{
              backgroundColor: "transparent",
              color: "inherit",
              border: "none",
              cursor: "pointer",
              fontWeight: 700,
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Bulk Actions Toolbar */}
      {selectedIds.size > 0 && (
        <div className="bulk-toolbar visible">
          <span className="count">{selectedIds.size} selected</span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            disabled={bulkBusy}
            onClick={clearSelection}
          >
            <X size={13} /> Clear
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => handleBulkStatusChange("published")}
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: 700,
              backgroundColor: "#059669",
              color: "#ffffff",
              border: "1px solid #10b981",
              cursor: bulkBusy ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Globe size={13} /> {bulkBusy ? "Publishing..." : `Publish (${selectedIds.size})`}
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => handleBulkStatusChange("draft")}
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              fontSize: "13px",
              fontWeight: 600,
              backgroundColor: "rgba(245, 158, 11, 0.16)",
              color: "#fbbf24",
              border: "1px solid rgba(245, 158, 11, 0.4)",
              cursor: bulkBusy ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <EyeOff size={13} /> Move to Draft ({selectedIds.size})
          </button>
          <button
            type="button"
            className="btn btn-sm btn-outline-danger"
            disabled={bulkBusy}
            onClick={handleBulkDelete}
          >
            <Trash2 size={13} /> Delete ({selectedIds.size})
          </button>
        </div>
      )}

      {/* Articles Table */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th className="col-check">
                <input
                  type="checkbox"
                  checked={allPageSelected}
                  onChange={toggleSelectAll}
                />
              </th>
              <th>Article Title & Excerpt</th>
              <th>Category</th>
              <th>Status</th>
              <th>Views</th>
              <th>Comments</th>
              <th>Date</th>
              <th>SEO</th>
              <th style={{ textAlign: "right" }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {paginatedBlogs.length > 0 ? (
              paginatedBlogs.map((blog, idx) => {
                const seoAnalysis = analyzeSEO(blog.seo || { title: blog.title, description: blog.summary }, blog.body || "");
                const scoreColor =
                  seoAnalysis.score >= 80
                    ? "var(--accent-emerald)"
                    : seoAnalysis.score >= 50
                    ? "var(--accent-amber)"
                    : "var(--accent-rose)";

                return (
                  <tr key={blog.slug}>
                    <td className="col-check">
                      <input
                        type="checkbox"
                        checked={selectedIds.has(blog.slug)}
                        onChange={() => toggleSelect(blog.slug)}
                      />
                    </td>

                    {/* Title & Slug */}
                    <td style={{ maxWidth: "400px" }}>
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "8px",
                        }}
                      >
                        {blog.status === "scheduled" && (
                          <span
                            style={{
                              background: "#f3e8ff",
                              color: "#7e22ce",
                              fontSize: "10px",
                              fontWeight: 700,
                              padding: "1px 6px",
                              borderRadius: "4px",
                              flexShrink: 0,
                            }}
                          >
                            #{(page - 1) * perPage + idx + 1}
                          </span>
                        )}
                        <Link
                          href={`/dashboard/blogs/${blog.slug}`}
                          style={{ color: "var(--text-primary)", fontWeight: 600, fontSize: "14px" }}
                        >
                          {blog.title}
                        </Link>
                      </div>
                      <div
                        style={{
                          fontSize: "12px",
                          color: "var(--text-muted)",
                          marginTop: "3px",
                          fontFamily: "monospace",
                        }}
                      >
                        /blog/{blog.sector || "general"}/{blog.slug}
                      </div>
                    </td>

                    {/* Category */}
                    <td>
                      <span className="category-tag">
                        {blog.sector}
                      </span>
                    </td>

                    {/* Status */}
                    <td>
                      {blog.status === "scheduled" ? (
                        <>
                          <span className="badge badge-scheduled">
                            <Clock size={11} /> Scheduled
                          </span>
                          {blog.publishedAt && (
                            <div
                              style={{
                                fontSize: "11px",
                                color: "#c084fc",
                                fontWeight: 600,
                                marginTop: "4px",
                              }}
                            >
                              <Calendar size={10} />{" "}
                              {new Date(blog.publishedAt).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric", year: "numeric" }
                              )}{" "}
                              ({formatRelativeTime(blog.publishedAt)})
                            </div>
                          )}
                        </>
                      ) : (
                        <>
                          <span
                            className={`badge badge-${blog.status}`}
                          >
                            {blog.status === "published"
                              ? "Published"
                              : blog.status === "draft"
                              ? "Draft"
                              : blog.status.replace("_", " ")}
                          </span>
                          {blog.status === "published" && (
                            <div style={{ marginTop: "4px" }}>
                              <span className="indexed-tag indexed">
                                ✅ Live
                              </span>
                            </div>
                          )}
                        </>
                      )}
                    </td>

                    {/* Views */}
                    <td>
                      <span style={{ fontSize: "13px" }}>
                        {(blog.views || 0).toLocaleString()}
                      </span>
                    </td>

                    {/* Comments */}
                    <td>
                      <Link
                        href={`/dashboard/blogs/comments?article=${blog.slug}`}
                        style={{
                          color: "var(--accent-teal)",
                          fontWeight: 600,
                          fontSize: "13px",
                        }}
                      >
                        {blog.commentsCount || 0}
                      </Link>
                    </td>

                    {/* Date */}
                    <td
                      style={{
                        fontSize: "12px",
                        color: "var(--text-muted)",
                      }}
                    >
                      {new Date(
                        blog.publishedAt || blog.createdAt
                      ).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                    </td>

                    {/* SEO Score */}
                    <td>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px",
                          fontSize: "12px",
                          fontWeight: 700,
                          color: scoreColor,
                          backgroundColor: "var(--bg-main)",
                          padding: "4px 8px",
                          borderRadius: "6px",
                          border: `1px solid ${scoreColor}`,
                        }}
                      >
                        <Sparkles size={12} /> {seoAnalysis.score}%
                      </span>
                    </td>

                    {/* Actions */}
                    <td>
                      <div className="action-row">
                        {/* Publish / Unpublish Toggle */}
                        {blog.status === "published" ? (
                          <button
                            type="button"
                            className="btn btn-xs btn-secondary"
                            style={{
                              color: "var(--accent-amber)",
                              fontWeight: 600,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                            onClick={() => handleToggleStatus(blog)}
                            title="Unpublish (Move to Draft)"
                          >
                            <EyeOff size={11} /> Unpublish
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-xs btn-secondary"
                            style={{
                              color: "var(--accent-emerald)",
                              fontWeight: 600,
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "4px",
                            }}
                            onClick={() => handleToggleStatus(blog)}
                            title="Publish Live Immediately"
                          >
                            <Globe size={11} /> Publish
                          </button>
                        )}

                        {blog.status === "published" && (
                          <a
                            href={`${FRONTEND_URL}/blog/${blog.sector || "general"}/${blog.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-xs btn-secondary"
                            title="View on Frontend"
                          >
                            <ExternalLink size={11} />
                          </a>
                        )}

                        <Link
                          href={`/dashboard/blogs/${blog.slug}`}
                          className="btn btn-xs btn-secondary"
                          style={{ fontWeight: 600 }}
                        >
                          Edit
                        </Link>

                        <button
                          type="button"
                          className="btn btn-xs btn-outline-danger"
                          title="Delete Article"
                          onClick={() => handleDeleteOne(blog.slug, blog.title)}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={9}>
                  <div className="empty-state">
                    <div className="empty-icon">📄</div>
                    <h3>No articles found</h3>
                    <p>
                      {query
                        ? "Try adjusting your search query or filters."
                        : "Create your first article to get started."}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="pagination">
          <div className="page-info">
            Showing {(page - 1) * perPage + 1}–
            {Math.min(page * perPage, filtered.length)} of {filtered.length}{" "}
            articles
          </div>
          <div className="page-btns">
            {page > 1 && (
              <button
                className="page-btn"
                onClick={() => setPage(page - 1)}
              >
                ← Prev
              </button>
            )}
            {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 7) {
                pageNum = i + 1;
              } else if (page <= 4) {
                pageNum = i + 1;
              } else if (page >= totalPages - 3) {
                pageNum = totalPages - 6 + i;
              } else {
                pageNum = page - 3 + i;
              }
              return (
                <button
                  key={pageNum}
                  className={`page-btn ${page === pageNum ? "active" : ""}`}
                  onClick={() => setPage(pageNum)}
                >
                  {pageNum}
                </button>
              );
            })}
            {page < totalPages && (
              <button
                className="page-btn"
                onClick={() => setPage(page + 1)}
              >
                Next →
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
