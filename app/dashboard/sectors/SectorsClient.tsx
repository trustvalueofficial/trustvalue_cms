"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, ArrowRight, Plus, FolderTree, Building2, Package, ExternalLink, Trash2 } from "lucide-react";
import { SectorConfig } from "../../../lib/types";

interface EnrichedSector extends SectorConfig {
  providersCount?: number;
  offeringsCount?: number;
  categoriesCount?: number;
}

export function SectorsClient({ initialSectors }: { initialSectors: EnrichedSector[] }) {
  const [sectors, setSectors] = useState<EnrichedSector[]>(initialSectors);
  const [query, setQuery] = useState("");
  const [deletingSlug, setDeletingSlug] = useState<string | null>(null);

  const filtered = sectors.filter(
    (s) =>
      s.name.toLowerCase().includes(query.toLowerCase()) ||
      s.slug.toLowerCase().includes(query.toLowerCase()) ||
      (s.description || "").toLowerCase().includes(query.toLowerCase())
  );

  const handleDelete = async (slug: string, name: string) => {
    const confirmed = window.confirm(
      `⚠️ Permanently delete sector "${name}" (${slug})?\n\nThis will also remove its offerings file. This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeletingSlug(slug);
    try {
      const res = await fetch(`/api/v1/sectors/${slug}?force=true`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        setSectors((prev) => prev.filter((s) => s.slug !== slug));
      } else {
        alert(`Failed to delete: ${data.error || "Unknown error"}`);
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setDeletingSlug(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Search & Actions Bar (Sticky Pinned) */}
      <div
        className="sticky-filter-bar"
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "16px 20px",
          gap: "12px",
          width: "100%",
        }}
      >
        <div style={{ position: "relative", width: "100%", maxWidth: "440px" }}>
          <Search size={16} style={{ position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
          <input
            type="text"
            placeholder="Search sectors by name, slug, or description..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input-field"
            style={{ paddingLeft: "36px" }}
          />
        </div>

        <Link href="/dashboard/sectors/new" className="btn btn-primary" style={{ whiteSpace: "nowrap" }}>
          <Plus size={16} /> Add New Sector
        </Link>
      </div>

      {/* Sectors Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "16px" }}>
        {filtered.map((sector) => {
          const liveStorefrontUrl = `http://localhost:3000/${sector.slug}`;
          return (
            <div key={sector.slug} className="card" style={{ display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "12px" }}>
                  <span style={{ fontSize: "28px" }}>{sector.icon}</span>
                  <a
                    href={liveStorefrontUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      fontSize: "11px",
                      color: "var(--accent-blue)",
                      textDecoration: "none",
                      fontWeight: 600,
                    }}
                  >
                    Public Hub <ExternalLink size={11} />
                  </a>
                </div>

                <h3 style={{ fontSize: "16px", fontWeight: 700, marginBottom: "4px" }}>
                  {sector.name}
                </h3>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", lineHeight: "1.5", minHeight: "36px" }}>
                  {sector.description}
                </p>

                {/* Relational Chain Metrics */}
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", marginTop: "14px" }}>
                  <Link
                    href={`/dashboard/categories?search=${sector.slug}`}
                    style={{
                      padding: "8px 6px",
                      borderRadius: "6px",
                      background: "var(--bg-main)",
                      border: "1px solid var(--border-subtle)",
                      textAlign: "center",
                      textDecoration: "none",
                    }}
                  >
                    <FolderTree size={14} style={{ color: "#38bdf8", margin: "0 auto 4px auto" }} />
                    <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-primary)" }}>
                      {sector.categoriesCount ?? (sector.categories || []).length}
                    </div>
                    <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>Categories</div>
                  </Link>

                  <Link
                    href={`/dashboard/providers?search=${sector.slug}`}
                    style={{
                      padding: "8px 6px",
                      borderRadius: "6px",
                      background: "var(--bg-main)",
                      border: "1px solid var(--border-subtle)",
                      textAlign: "center",
                      textDecoration: "none",
                    }}
                  >
                    <Building2 size={14} style={{ color: "var(--accent-emerald)", margin: "0 auto 4px auto" }} />
                    <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-primary)" }}>
                      {sector.providersCount ?? 0}
                    </div>
                    <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>Brands</div>
                  </Link>

                  <Link
                    href={`/dashboard/offerings?search=${sector.slug}`}
                    style={{
                      padding: "8px 6px",
                      borderRadius: "6px",
                      background: "var(--bg-main)",
                      border: "1px solid var(--border-subtle)",
                      textAlign: "center",
                      textDecoration: "none",
                    }}
                  >
                    <Package size={14} style={{ color: "var(--accent-amber)", margin: "0 auto 4px auto" }} />
                    <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-primary)" }}>
                      {sector.offeringsCount ?? 0}
                    </div>
                    <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>Plans</div>
                  </Link>
                </div>
              </div>

              <div style={{ marginTop: "18px", paddingTop: "14px", borderTop: "1px solid var(--border-subtle)", display: "flex", gap: "8px" }}>
                <Link
                  href={`/dashboard/sectors/${sector.slug}`}
                  className="btn btn-secondary"
                  style={{ flex: 1, justifyContent: "center" }}
                >
                  Configure Sector &amp; Rules <ArrowRight size={14} />
                </Link>
                <button
                  onClick={() => handleDelete(sector.slug, sector.name)}
                  disabled={deletingSlug === sector.slug}
                  style={{
                    padding: "8px 12px",
                    borderRadius: "8px",
                    background: "rgba(239, 68, 68, 0.1)",
                    border: "1px solid rgba(239, 68, 68, 0.3)",
                    color: "#f87171",
                    cursor: deletingSlug === sector.slug ? "wait" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    fontSize: "12px",
                    fontWeight: 600,
                    opacity: deletingSlug === sector.slug ? 0.5 : 1,
                    transition: "all 0.15s ease",
                  }}
                  title={`Delete sector "${sector.name}"`}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
