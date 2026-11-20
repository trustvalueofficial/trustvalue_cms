"use client";

import { useState, useEffect, useMemo } from "react";
import { AuditedPage, SeoAuditStats } from "../../lib/types";
import { SeoStatsSummary } from "./SeoStatsSummary";
import { SeoFilterBar } from "./SeoFilterBar";
import { PageSeoCard } from "./PageSeoCard";
import { PageSeoDrawer } from "./PageSeoDrawer";
import { RefreshCw, Search, Sparkles, Filter, AlertCircle } from "lucide-react";

export function PageSeoAuditor() {
  const [pages, setPages] = useState<AuditedPage[]>([]);
  const [stats, setStats] = useState<SeoAuditStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter States
  const [selectedType, setSelectedType] = useState<string>("all");
  const [selectedSector, setSelectedSector] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedBrand, setSelectedBrand] = useState<string>("all");
  const [issueFilter, setIssueFilter] = useState<"all" | "missing_only" | "warn_only" | "ready_only">("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [sortBy, setSortBy] = useState<string>("missing_desc");

  // Selected Page for Drawer Inspection
  const [inspectedPage, setInspectedPage] = useState<AuditedPage | null>(null);

  // Pagination / Display limit
  const [visibleCount, setVisibleCount] = useState<number>(30);

  const fetchAuditData = async () => {
    try {
      setError(null);
      const res = await fetch("/api/v1/seo/audit");
      const json = await res.json();
      if (json.success && json.data) {
        setPages(json.data);
        setStats(json.stats);
      } else {
        setError(json.error || "Failed to load SEO audit data");
      }
    } catch (err: any) {
      setError(err?.message || "Network error loading audit");
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAuditData();
  }, []);

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchAuditData();
  };

  // Extract unique sectors, categories, and brands for the filter dropdowns
  const { sectorsList, categoriesList, brandsList } = useMemo(() => {
    const sMap = new Map<string, string>();
    const cMap = new Map<string, { slug: string; name: string; sectorSlug: string }>();
    const bMap = new Map<string, string>();

    for (const p of pages) {
      if (p.sectorSlug && p.sectorName) {
        sMap.set(p.sectorSlug, p.sectorName);
      }
      if (p.categorySlug && p.categoryName && p.sectorSlug) {
        const key = `${p.sectorSlug}/${p.categorySlug}`;
        if (!cMap.has(key)) {
          cMap.set(key, { slug: p.categorySlug, name: p.categoryName, sectorSlug: p.sectorSlug });
        }
      }
      if (p.brandSlug && p.brandName) {
        bMap.set(p.brandSlug, p.brandName);
      }
    }

    const sectorsList = Array.from(sMap.entries())
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const categoriesList = Array.from(cMap.values())
      .sort((a, b) => a.name.localeCompare(b.name));

    const brandsList = Array.from(bMap.entries())
      .map(([slug, name]) => ({ slug, name }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { sectorsList, categoriesList, brandsList };
  }, [pages]);

  // Counts by type for filter badges
  const countsByType = useMemo(() => {
    const counts: Record<string, number> = { total: pages.length };
    for (const p of pages) {
      counts[p.type] = (counts[p.type] || 0) + 1;
    }
    return counts;
  }, [pages]);

  // Filter and Sort Pages
  const filteredPages = useMemo(() => {
    let result = [...pages];

    // 1. Type Filter
    if (selectedType !== "all") {
      result = result.filter((p) => p.type === selectedType);
    }

    // 2. Sector Filter
    if (selectedSector !== "all") {
      result = result.filter((p) => p.sectorSlug === selectedSector);
    }

    // 3. Category Filter
    if (selectedCategory !== "all") {
      result = result.filter((p) => p.categorySlug === selectedCategory);
    }

    // 4. Brand Filter
    if (selectedBrand !== "all") {
      result = result.filter((p) => p.brandSlug === selectedBrand);
    }

    // 5. Issue Status Filter
    if (issueFilter === "missing_only") {
      result = result.filter((p) => p.missingItems.length > 0);
    } else if (issueFilter === "warn_only") {
      result = result.filter((p) => p.warningItems.length > 0 && p.missingItems.length === 0);
    } else if (issueFilter === "ready_only") {
      result = result.filter((p) => p.verdict === "Index it" && p.missingItems.length === 0);
    }

    // 6. Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.url.toLowerCase().includes(q) ||
          (p.sectorName && p.sectorName.toLowerCase().includes(q)) ||
          (p.brandName && p.brandName.toLowerCase().includes(q)) ||
          (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    }

    // 7. Sorting
    result.sort((a, b) => {
      if (sortBy === "missing_desc") {
        return b.missingItems.length - a.missingItems.length || a.score - b.score;
      }
      if (sortBy === "score_asc") {
        return a.score - b.score;
      }
      if (sortBy === "score_desc") {
        return b.score - a.score;
      }
      if (sortBy === "title_asc") {
        return a.title.localeCompare(b.title);
      }
      return 0;
    });

    return result;
  }, [
    pages,
    selectedType,
    selectedSector,
    selectedCategory,
    selectedBrand,
    issueFilter,
    searchQuery,
    sortBy,
  ]);

  const totalMissingCount = useMemo(() => {
    return pages.filter((p) => p.missingItems.length > 0).length;
  }, [pages]);

  if (isLoading) {
    return (
      <div style={{ padding: "48px 0", textAlign: "center", color: "var(--text-secondary)" }}>
        <RefreshCw size={24} className="animate-spin" style={{ margin: "0 auto 12px", color: "var(--accent-blue)" }} />
        <p style={{ fontSize: "14px", fontWeight: 500 }}>
          Calculating On-Page SEO &amp; AEO Blueprint scores across all directory and blog URLs...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div
        style={{
          padding: "24px",
          backgroundColor: "rgba(239, 68, 68, 0.1)",
          border: "1px solid rgba(239, 68, 68, 0.3)",
          borderRadius: "10px",
          color: "#f87171",
          margin: "20px 0",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, marginBottom: "8px" }}>
          <AlertCircle size={18} /> Error loading SEO Audit
        </div>
        <p style={{ fontSize: "13px" }}>{error}</p>
        <button
          type="button"
          onClick={handleRefresh}
          style={{
            marginTop: "12px",
            padding: "6px 14px",
            backgroundColor: "var(--accent-blue)",
            color: "#fff",
            border: "none",
            borderRadius: "6px",
            cursor: "pointer",
          }}
        >
          Retry Audit
        </button>
      </div>
    );
  }

  return (
    <div>
      {/* Top Action Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
        <div>
          <h2 style={{ fontSize: "18px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>
            On-Page SEO &amp; AEO Blueprint v2 Auditor
          </h2>
          <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: "4px 0 0" }}>
            Live inspection across all Sectors, Categories, Brands, Offerings, and Blogs with Red Box highlights for missing elements.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={isRefreshing}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "8px 16px",
            fontSize: "13px",
            fontWeight: 600,
            borderRadius: "8px",
            backgroundColor: "var(--bg-surface)",
            color: "var(--text-primary)",
            border: "1px solid var(--border-subtle)",
            cursor: isRefreshing ? "not-allowed" : "pointer",
          }}
        >
          <RefreshCw size={14} className={isRefreshing ? "animate-spin" : ""} color="var(--accent-blue)" />
          <span>{isRefreshing ? "Recalculating..." : "Recalculate All Pages"}</span>
        </button>
      </div>

      {/* Summary KPI Stats */}
      {stats && (
        <SeoStatsSummary
          stats={stats}
          onFilterMissingOnly={() =>
            setIssueFilter(issueFilter === "missing_only" ? "all" : "missing_only")
          }
          isFilterMissingActive={issueFilter === "missing_only"}
        />
      )}

      {/* Multi-Dimensional Filter Bar */}
      <SeoFilterBar
        selectedType={selectedType}
        onSelectType={setSelectedType}
        selectedSector={selectedSector}
        onSelectSector={setSelectedSector}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        selectedBrand={selectedBrand}
        onSelectBrand={setSelectedBrand}
        issueFilter={issueFilter}
        onSelectIssueFilter={setIssueFilter}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        sortBy={sortBy}
        onSortChange={setSortBy}
        sectorsList={sectorsList}
        categoriesList={categoriesList}
        brandsList={brandsList}
        countsByType={countsByType}
        totalMissingCount={totalMissingCount}
      />

      {/* Results Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px", fontSize: "13px", color: "var(--text-muted)" }}>
        <div>
          Showing <b style={{ color: "var(--text-primary)" }}>{Math.min(visibleCount, filteredPages.length)}</b> of{" "}
          <b style={{ color: "var(--text-primary)" }}>{filteredPages.length}</b> matching URLs
          {issueFilter === "missing_only" && (
            <span style={{ color: "#ef4444", fontWeight: 600, marginLeft: "6px" }}>
              (🚨 Red Box Highlight Active)
            </span>
          )}
        </div>
      </div>

      {/* Page List */}
      {filteredPages.length === 0 ? (
        <div
          style={{
            padding: "48px 24px",
            textAlign: "center",
            backgroundColor: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "12px",
            color: "var(--text-muted)",
          }}
        >
          <AlertCircle size={32} style={{ margin: "0 auto 12px", opacity: 0.5 }} />
          <h4 style={{ fontSize: "16px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "4px" }}>
            No pages match the active filter criteria
          </h4>
          <p style={{ fontSize: "13px", maxWidth: "400px", margin: "0 auto 16px" }}>
            Try resetting your sector, category, brand, or status filters to view all audited pages.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedType("all");
              setSelectedSector("all");
              setSelectedCategory("all");
              setSelectedBrand("all");
              setIssueFilter("all");
              setSearchQuery("");
            }}
            style={{
              padding: "8px 16px",
              backgroundColor: "var(--accent-blue)",
              color: "#fff",
              border: "none",
              borderRadius: "6px",
              fontSize: "13px",
              cursor: "pointer",
            }}
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div>
          {filteredPages.slice(0, visibleCount).map((page) => (
            <PageSeoCard
              key={page.id}
              page={page}
              onInspect={(p) => setInspectedPage(p)}
            />
          ))}

          {/* Load More Button */}
          {visibleCount < filteredPages.length && (
            <div style={{ textAlign: "center", marginTop: "24px" }}>
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + 30)}
                style={{
                  padding: "10px 24px",
                  fontSize: "13px",
                  fontWeight: 600,
                  backgroundColor: "var(--bg-surface)",
                  color: "var(--accent-blue)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "8px",
                  cursor: "pointer",
                }}
              >
                Load Next 30 Pages ({filteredPages.length - visibleCount} remaining)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Slide-out Inspector Drawer */}
      <PageSeoDrawer
        page={inspectedPage}
        onClose={() => setInspectedPage(null)}
      />
    </div>
  );
}
