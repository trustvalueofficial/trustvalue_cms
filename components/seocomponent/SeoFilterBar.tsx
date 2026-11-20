"use client";

import { Search, Filter, AlertCircle, X, SlidersHorizontal } from "lucide-react";
import { PageType } from "../../lib/types";

interface SeoFilterBarProps {
  selectedType: string;
  onSelectType: (type: string) => void;
  selectedSector: string;
  onSelectSector: (sector: string) => void;
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  selectedBrand: string;
  onSelectBrand: (brand: string) => void;
  issueFilter: "all" | "missing_only" | "warn_only" | "ready_only";
  onSelectIssueFilter: (filter: "all" | "missing_only" | "warn_only" | "ready_only") => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  sortBy: string;
  onSortChange: (sort: string) => void;
  sectorsList: { slug: string; name: string }[];
  categoriesList: { slug: string; name: string; sectorSlug: string }[];
  brandsList: { slug: string; name: string }[];
  countsByType: Record<string, number>;
  totalMissingCount: number;
}

export function SeoFilterBar({
  selectedType,
  onSelectType,
  selectedSector,
  onSelectSector,
  selectedCategory,
  onSelectCategory,
  selectedBrand,
  onSelectBrand,
  issueFilter,
  onSelectIssueFilter,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  sectorsList,
  categoriesList,
  brandsList,
  countsByType,
  totalMissingCount,
}: SeoFilterBarProps) {
  const TYPE_OPTIONS: { id: string; label: string }[] = [
    { id: "all", label: "All Pages" },
    { id: "blog", label: "Blogs & Articles" },
    { id: "sector", label: "Sectors (Hubs)" },
    { id: "category", label: "Categories" },
    { id: "brand", label: "Brands & Providers" },
    { id: "offering", label: "Products & Plans" },
  ];

  // Filter categories by selected sector if applicable
  const visibleCategories = selectedSector !== "all"
    ? categoriesList.filter((c) => c.sectorSlug === selectedSector)
    : categoriesList;

  const hasActiveFilters =
    selectedType !== "all" ||
    selectedSector !== "all" ||
    selectedCategory !== "all" ||
    selectedBrand !== "all" ||
    issueFilter !== "all" ||
    Boolean(searchQuery);

  const handleClearFilters = () => {
    onSelectType("all");
    onSelectSector("all");
    onSelectCategory("all");
    onSelectBrand("all");
    onSelectIssueFilter("all");
    onSearchChange("");
  };

  return (
    <div
      style={{
        backgroundColor: "var(--bg-surface)",
        border: "1px solid var(--border-subtle)",
        borderRadius: "12px",
        padding: "16px 20px",
        marginBottom: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      {/* Row 1: Type Tabs with Count Badges */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
          {TYPE_OPTIONS.map((opt) => {
            const count = opt.id === "all" ? countsByType.total : countsByType[opt.id] || 0;
            const isActive = selectedType === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onSelectType(opt.id)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                  padding: "6px 14px",
                  fontSize: "13px",
                  fontWeight: isActive ? 600 : 500,
                  borderRadius: "8px",
                  border: isActive ? "1px solid var(--accent-blue)" : "1px solid var(--border-subtle)",
                  backgroundColor: isActive ? "var(--accent-blue)" : "var(--bg-main)",
                  color: isActive ? "#ffffff" : "var(--text-secondary)",
                  cursor: "pointer",
                  transition: "all 0.15s ease",
                }}
              >
                <span>{opt.label}</span>
                <span
                  style={{
                    fontSize: "11px",
                    padding: "2px 6px",
                    borderRadius: "10px",
                    backgroundColor: isActive ? "rgba(255,255,255,0.25)" : "var(--border-subtle)",
                    color: isActive ? "#ffffff" : "var(--text-muted)",
                  }}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Quick Issue Highlight Toggle */}
        <button
          type="button"
          onClick={() => onSelectIssueFilter(issueFilter === "missing_only" ? "all" : "missing_only")}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "6px 14px",
            fontSize: "13px",
            fontWeight: 600,
            borderRadius: "8px",
            border: issueFilter === "missing_only" ? "1px solid #ef4444" : "1px solid rgba(239,68,68,0.3)",
            backgroundColor: issueFilter === "missing_only" ? "rgba(239,68,68,0.25)" : "rgba(239,68,68,0.08)",
            color: "#f87171",
            cursor: "pointer",
            transition: "all 0.15s ease",
          }}
        >
          <AlertCircle size={15} color="#ef4444" />
          <span>🚨 Missing Items Only ({totalMissingCount})</span>
        </button>
      </div>

      {/* Row 2: Search & Entity Dropdowns */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: "10px",
          alignItems: "center",
        }}
      >
        {/* Search Input */}
        <div style={{ position: "relative" }}>
          <Search
            size={16}
            color="var(--text-muted)"
            style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)" }}
          />
          <input
            type="text"
            placeholder="Search page title, slug, or path..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            style={{
              paddingLeft: "36px",
              paddingRight: "12px",
              paddingTop: "8px",
              paddingBottom: "8px",
              fontSize: "13px",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              width: "100%",
            }}
          />
        </div>

        {/* Sector Filter Dropdown */}
        <div>
          <select
            value={selectedSector}
            onChange={(e) => {
              onSelectSector(e.target.value);
              onSelectCategory("all");
            }}
            style={{
              padding: "8px 12px",
              fontSize: "13px",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              width: "100%",
              cursor: "pointer",
            }}
          >
            <option value="all">📁 All Sectors ({sectorsList.length})</option>
            {sectorsList.map((sec) => (
              <option key={sec.slug} value={sec.slug}>
                {sec.name}
              </option>
            ))}
          </select>
        </div>

        {/* Category Filter Dropdown */}
        <div>
          <select
            value={selectedCategory}
            onChange={(e) => onSelectCategory(e.target.value)}
            style={{
              padding: "8px 12px",
              fontSize: "13px",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              width: "100%",
              cursor: "pointer",
            }}
          >
            <option value="all">📂 All Categories ({visibleCategories.length})</option>
            {visibleCategories.map((cat) => (
              <option key={`${cat.sectorSlug}-${cat.slug}`} value={cat.slug}>
                {cat.name} ({cat.sectorSlug})
              </option>
            ))}
          </select>
        </div>

        {/* Brand / Provider Filter Dropdown */}
        <div>
          <select
            value={selectedBrand}
            onChange={(e) => onSelectBrand(e.target.value)}
            style={{
              padding: "8px 12px",
              fontSize: "13px",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              width: "100%",
              cursor: "pointer",
            }}
          >
            <option value="all">🏢 All Brands &amp; Providers ({brandsList.length})</option>
            {brandsList.map((b) => (
              <option key={b.slug} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* Sort Order Selector */}
        <div>
          <select
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value)}
            style={{
              padding: "8px 12px",
              fontSize: "13px",
              backgroundColor: "var(--bg-main)",
              color: "var(--text-primary)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              width: "100%",
              cursor: "pointer",
            }}
          >
            <option value="missing_desc">Sort: Most Missing Items First</option>
            <option value="score_asc">Sort: Lowest Score First (Fix Urgent)</option>
            <option value="score_desc">Sort: Highest Score First (Index-Ready)</option>
            <option value="title_asc">Sort: Title (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Row 3: Active Filter Status & Reset */}
      {hasActiveFilters && (
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", paddingTop: "4px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--text-muted)" }}>
            <SlidersHorizontal size={14} color="var(--accent-blue)" />
            <span>Active Filters:</span>
            {selectedType !== "all" && <span style={{ color: "var(--accent-blue)" }}>Type: {selectedType}</span>}
            {selectedSector !== "all" && <span style={{ color: "var(--accent-blue)" }}>Sector: {selectedSector}</span>}
            {selectedCategory !== "all" && <span style={{ color: "var(--accent-blue)" }}>Category: {selectedCategory}</span>}
            {selectedBrand !== "all" && <span style={{ color: "var(--accent-blue)" }}>Brand: {selectedBrand}</span>}
            {issueFilter !== "all" && <span style={{ color: "#ef4444" }}>Only Missing Items</span>}
            {searchQuery && <span style={{ color: "var(--text-primary)" }}>Search: &quot;{searchQuery}&quot;</span>}
          </div>

          <button
            type="button"
            onClick={handleClearFilters}
            style={{
              display: "flex",
              alignItems: "center",
              gap: "4px",
              background: "none",
              border: "none",
              color: "var(--accent-blue)",
              fontSize: "12px",
              cursor: "pointer",
            }}
          >
            <X size={13} /> Reset All Filters
          </button>
        </div>
      )}
    </div>
  );
}
