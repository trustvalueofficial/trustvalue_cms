"use client";

import { useState } from "react";
import { Zap, RefreshCw, CheckCircle2, AlertTriangle, Globe, Layers } from "lucide-react";

type CacheEntityType = "blog" | "sector" | "category" | "provider" | "offering" | "seo";

interface DispatchLogItem {
  id: string;
  entityType: string;
  slug: string;
  success: boolean;
  status: number;
  message: string;
  timestamp: string;
}

const TARGET_GROUPS: ReadonlyArray<{
  entityType: CacheEntityType;
  label: string;
  description: string;
}> = [
  { entityType: "blog", label: "Blogs & Articles", description: "Revalidates /blog, categories, and article tags" },
  { entityType: "sector", label: "Sectors Taxonomy", description: "Revalidates home and sector directory routes" },
  { entityType: "category", label: "Sector Categories", description: "Revalidates sector/category hierarchy pages" },
  { entityType: "provider", label: "Providers & Brands", description: "Revalidates brand listing and profile pages" },
  { entityType: "offering", label: "Products & Plans", description: "Revalidates product/offering detail views" },
  { entityType: "seo", label: "Global SEO & Sitemap", description: "Revalidates robots, llms, and SEO configs" },
];

export function CacheInvalidationClient({ frontendUrl }: { frontendUrl: string }) {
  const [customSlug, setCustomSlug] = useState("");
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [logs, setLogs] = useState<DispatchLogItem[]>([]);

  const dispatchRevalidation = async (entityType: CacheEntityType, slug?: string) => {
    const cleanSlug = (slug ?? "").trim() || undefined;
    const key = `${entityType}:${cleanSlug ?? "all"}`;
    setBusyKey(key);

    try {
      const res = await fetch("/api/v1/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          entityType,
          slug: cleanSlug,
          action: "update",
        }),
      });
      const data = await res.json();
      setLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          entityType,
          slug: cleanSlug ?? "(all)",
          success: Boolean(data.success),
          status: Number(data.status ?? res.status),
          message: String(data.message ?? data.error ?? "Completed"),
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev.slice(0, 14),
      ]);
    } catch (err: unknown) {
      setLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          entityType,
          slug: cleanSlug ?? "(all)",
          success: false,
          status: 0,
          message: err instanceof Error ? err.message : "Network error",
          timestamp: new Date().toLocaleTimeString(),
        },
        ...prev.slice(0, 14),
      ]);
    } finally {
      setBusyKey(null);
    }
  };

  const handlePurgeAll = async () => {
    setBusyKey("ALL");
    try {
      for (const item of TARGET_GROUPS) {
        await dispatchRevalidation(item.entityType, customSlug);
      }
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", flexWrap: "wrap" }}>
        <div>
          <h2 style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.4px", display: "flex", alignItems: "center", gap: "8px" }}>
            <Zap size={20} color="#f59e0b" /> Cache &amp; Edge Invalidation
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "4px" }}>
            Trigger on-demand Next.js ISR cache revalidation on the public TrustValue storefront.
          </p>
        </div>

        <button
          type="button"
          onClick={handlePurgeAll}
          disabled={busyKey !== null}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 16px",
            backgroundColor: "#2563eb",
            color: "#ffffff",
            border: "none",
            borderRadius: "8px",
            fontSize: "13px",
            fontWeight: 600,
            cursor: busyKey !== null ? "not-allowed" : "pointer",
            opacity: busyKey !== null ? 0.7 : 1,
          }}
        >
          <RefreshCw size={15} />
          {busyKey === "ALL" ? "Purging All..." : "Purge All Storefront Caches"}
        </button>
      </div>

      {/* Target Endpoint & Optional Slug */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", color: "var(--text-secondary)" }}>
          <Globe size={16} color="var(--accent-blue)" />
          <span>Target Webhook:</span>
          <code style={{ padding: "3px 8px", borderRadius: "6px", backgroundColor: "rgba(15, 23, 42, 0.7)", fontSize: "12px" }}>
            {frontendUrl}/api/revalidate
          </code>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxWidth: "460px" }}>
          <label style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: 600 }}>
            Optional Specific Slug (leave blank to purge entire entity group)
          </label>
          <input
            type="text"
            value={customSlug}
            onChange={(e) => setCustomSlug(e.target.value)}
            placeholder="e.g. insurance or irdai-3-year-incontestability-rule-explained"
            className="input"
            style={{ width: "100%" }}
          />
        </div>
      </div>

      {/* Entity Cache Purge Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))", gap: "16px" }}>
        {TARGET_GROUPS.map((group) => {
          const isBusy = busyKey === `${group.entityType}:${customSlug.trim() || "all"}` || busyKey === "ALL";
          return (
            <div
              key={group.entityType}
              className="card"
              style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "14px" }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 600, fontSize: "15px" }}>
                  <Layers size={16} color="#60a5fa" />
                  <span>{group.label}</span>
                </div>
                <p style={{ color: "var(--text-muted)", fontSize: "12.5px", marginTop: "6px" }}>
                  {group.description}
                </p>
              </div>

              <button
                type="button"
                disabled={busyKey !== null}
                onClick={() => dispatchRevalidation(group.entityType, customSlug)}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "6px",
                  padding: "8px 14px",
                  backgroundColor: "rgba(37, 99, 235, 0.16)",
                  color: "#93c5fd",
                  border: "1px solid rgba(59, 130, 246, 0.35)",
                  borderRadius: "8px",
                  fontSize: "12.5px",
                  fontWeight: 600,
                  cursor: busyKey !== null ? "not-allowed" : "pointer",
                }}
              >
                <Zap size={14} />
                {isBusy ? "Invalidating..." : `Invalidate ${group.entityType}`}
              </button>
            </div>
          );
        })}
      </div>

      {/* Dispatch Logs */}
      <div className="card" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <h3 style={{ fontSize: "15px", fontWeight: 600 }}>Recent Invalidation Dispatches</h3>
        {logs.length === 0 ? (
          <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>
            No invalidation requests dispatched in this session yet.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {logs.map((item) => (
              <div
                key={item.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  padding: "10px 12px",
                  borderRadius: "8px",
                  backgroundColor: item.success ? "rgba(16, 185, 129, 0.08)" : "rgba(239, 68, 68, 0.08)",
                  border: `1px solid ${item.success ? "rgba(16, 185, 129, 0.25)" : "rgba(239, 68, 68, 0.25)"}`,
                  fontSize: "12.5px",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  {item.success ? <CheckCircle2 size={15} color="#10b981" /> : <AlertTriangle size={15} color="#ef4444" />}
                  <span>
                    <strong>{item.entityType}</strong> ({item.slug}) — {item.message}
                  </span>
                </div>
                <span style={{ color: "var(--text-muted)", fontSize: "11.5px", whiteSpace: "nowrap" }}>
                  HTTP {item.status} · {item.timestamp}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
