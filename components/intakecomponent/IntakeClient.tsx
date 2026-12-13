"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  CheckSquare,
  Database,
  GitMerge,
  KeyRound,
  Layers,
  Lock,
  Search,
  Shield,
  Square,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { BlogPreviewModal } from "./BlogPreviewModal";
import { ContributorGroupCard } from "./ContributorGroupCard";
import { IntakeBlogCard } from "./IntakeBlogCard";
import { MergeBlogsModal } from "./MergeBlogsModal";
import { PasscodeModal } from "./PasscodeModal";
import type {
  ContributorRole,
  ContributorSummary,
  ImportedBlogRecord,
  IntakeDecisionStatus,
  MasterAgentBlog,
} from "./types";

interface IntakeClientProps {
  existingSlugs: string[];
  frontendUrl: string;
  defaultWorkspaceId?: string;
}

interface ContributorGroup {
  key: string;
  userName: string;
  userRole: ContributorRole;
  blogs: MasterAgentBlog[];
}

const REJECTED_STORAGE_KEY = "tv_cms_intake_rejected_v1";
const IMPORTED_STORAGE_KEY = "tv_cms_intake_imported_v1";

export function IntakeClient({
  existingSlugs,
  frontendUrl,
  defaultWorkspaceId = "",
}: IntakeClientProps) {
  const router = useRouter();
  const [blogs, setBlogs] = useState<MasterAgentBlog[]>([]);
  const [serverSummary, setServerSummary] = useState<ContributorSummary[]>([]);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isPasscodeOpen, setIsPasscodeOpen] = useState(true);

  const [viewMode, setViewMode] = useState<"grouped" | "flat">("grouped");
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const [roleFilter, setRoleFilter] = useState<"all" | ContributorRole>("all");
  const [selectedAuthor, setSelectedAuthor] = useState<string>("all");
  const [queueFilter, setQueueFilter] = useState<"waiting" | "all" | "taken" | "rejected">("waiting");
  const [searchQuery, setSearchQuery] = useState("");

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [rejectedIds, setRejectedIds] = useState<Set<string>>(new Set());
  const [importedMap, setImportedMap] = useState<Record<string, ImportedBlogRecord>>({});
  const [existingSlugSet, setExistingSlugSet] = useState<Set<string>>(() => new Set(existingSlugs));

  const [busyId, setBusyId] = useState<string | null>(null);
  const [bulkBusy, setBulkBusy] = useState(false);
  const [notice, setNotice] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [previewBlog, setPreviewBlog] = useState<MasterAgentBlog | null>(null);
  const [isMergeOpen, setIsMergeOpen] = useState(false);

  useEffect(() => {
    try {
      const rejRaw = localStorage.getItem(REJECTED_STORAGE_KEY);
      if (rejRaw) setRejectedIds(new Set(JSON.parse(rejRaw) as string[]));
      const impRaw = localStorage.getItem(IMPORTED_STORAGE_KEY);
      if (impRaw) setImportedMap(JSON.parse(impRaw) as Record<string, ImportedBlogRecord>);
    } catch {
      // ignore storage parse failure
    }
  }, []);

  const persistRejected = (next: Set<string>) => {
    setRejectedIds(next);
    try {
      localStorage.setItem(REJECTED_STORAGE_KEY, JSON.stringify([...next]));
    } catch {
      // ignore
    }
  };

  const persistImported = (next: Record<string, ImportedBlogRecord>) => {
    setImportedMap(next);
    try {
      localStorage.setItem(IMPORTED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const getBlogStatus = (blog: MasterAgentBlog): IntakeDecisionStatus => {
    if (rejectedIds.has(blog.id)) return "rejected";
    if (importedMap[blog.id] || existingSlugSet.has(blog.slug)) return "taken";
    return "waiting";
  };

  const contributors = useMemo<ContributorSummary[]>(() => {
    if (blogs.length === 0) return serverSummary;
    const map = new Map<string, ContributorSummary>();
    for (const b of blogs) {
      if (roleFilter !== "all" && b.authorRole !== roleFilter) continue;
      const key = `${b.authorRole}::${b.authorName.toLowerCase()}`;
      const cur = map.get(key);
      if (cur) {
        cur.blogCount += 1;
      } else {
        map.set(key, {
          userName: b.authorName,
          userRole: b.authorRole,
          blogCount: 1,
        });
      }
    }
    return [...map.values()].sort(
      (a, b) => b.blogCount - a.blogCount || a.userName.localeCompare(b.userName),
    );
  }, [blogs, serverSummary, roleFilter]);

  const roleCounts = useMemo(() => {
    const admins = blogs.filter((b) => b.authorRole === "admin").length;
    const users = blogs.filter((b) => b.authorRole === "user").length;
    return { all: blogs.length, admins, users };
  }, [blogs]);

  const queueCounts = useMemo(() => {
    let waiting = 0;
    let taken = 0;
    let rejected = 0;
    for (const b of blogs) {
      const st = getBlogStatus(b);
      if (st === "waiting") waiting++;
      else if (st === "taken") taken++;
      else rejected++;
    }
    return { waiting, all: blogs.length, taken, rejected };
  }, [blogs, rejectedIds, importedMap, existingSlugSet]);

  const filteredBlogs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return blogs.filter((b) => {
      if (roleFilter !== "all" && b.authorRole !== roleFilter) return false;
      if (selectedAuthor !== "all" && b.authorName.toLowerCase() !== selectedAuthor.toLowerCase()) {
        return false;
      }
      const st = getBlogStatus(b);
      if (queueFilter !== "all" && st !== queueFilter) return false;
      if (q) {
        const hit =
          b.title.toLowerCase().includes(q) ||
          b.slug.toLowerCase().includes(q) ||
          b.authorName.toLowerCase().includes(q) ||
          b.sector.toLowerCase().includes(q) ||
          b.summary.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [blogs, roleFilter, selectedAuthor, queueFilter, searchQuery, rejectedIds, importedMap, existingSlugSet]);

  const groupedContributors = useMemo<ContributorGroup[]>(() => {
    const map = new Map<string, ContributorGroup>();
    for (const b of filteredBlogs) {
      const key = `${b.authorRole}::${b.authorName.toLowerCase()}`;
      const existing = map.get(key);
      if (existing) {
        existing.blogs.push(b);
      } else {
        map.set(key, {
          key,
          userName: b.authorName,
          userRole: b.authorRole,
          blogs: [b],
        });
      }
    }
    return [...map.values()].sort(
      (a, b) => b.blogs.length - a.blogs.length || a.userName.localeCompare(b.userName),
    );
  }, [filteredBlogs]);

  const allFilteredSelected =
    filteredBlogs.length > 0 && filteredBlogs.every((b) => selectedIds.has(b.id));

  const selectedBlogsList = useMemo(
    () => blogs.filter((b) => selectedIds.has(b.id)),
    [blogs, selectedIds],
  );

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectUserBlogs = (groupBlogs: MasterAgentBlog[], selectAll: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const b of groupBlogs) {
        if (selectAll) next.add(b.id);
        else next.delete(b.id);
      }
      return next;
    });
  };

  const handleSelectAllFiltered = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allFilteredSelected) {
        for (const b of filteredBlogs) next.delete(b.id);
      } else {
        for (const b of filteredBlogs) next.add(b.id);
      }
      return next;
    });
  };

  const handleToggleExpandGroup = (key: string) => {
    setExpandedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const takeBlogsToDb = async (
    targets: MasterAgentBlog[],
    status: "published" | "draft" = "published",
    sourceIdsToMark?: string[],
  ) => {
    const res = await fetch("/api/v1/intake/take-up", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ blogs: targets, status }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || "Failed to save blog(s) to TrustValue SQL");
    }

    const importedItems = (json.data?.imported || []) as Array<{
      sourceId: string;
      slug: string;
      sector: string;
      title: string;
    }>;

    const nextImported = { ...importedMap };
    const nextSlugs = new Set(existingSlugSet);
    const nextRejected = new Set(rejectedIds);

    for (const item of importedItems) {
      const record: ImportedBlogRecord = {
        slug: item.slug,
        sector: item.sector,
        title: item.title,
        status,
        importedAt: new Date().toISOString(),
      };
      nextImported[item.sourceId] = record;
      nextSlugs.add(item.slug);
      nextRejected.delete(item.sourceId);
    }

    if (sourceIdsToMark && importedItems[0]) {
      for (const sid of sourceIdsToMark) {
        nextImported[sid] = {
          slug: importedItems[0].slug,
          sector: importedItems[0].sector,
          title: importedItems[0].title,
          status,
          importedAt: new Date().toISOString(),
        };
        nextRejected.delete(sid);
      }
    }

    persistImported(nextImported);
    setExistingSlugSet(nextSlugs);
    persistRejected(nextRejected);
    router.refresh();
    return importedItems;
  };

  const handleTakeUpOne = async (blog: MasterAgentBlog) => {
    setBusyId(blog.id);
    setNotice(null);
    try {
      const items = await takeBlogsToDb([blog], "published");
      setNotice({
        type: "success",
        text: `Took up "${items[0]?.title || blog.title}" into SQL DB (/${items[0]?.sector}/${items[0]?.slug}). Now live in CMS & Frontend.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to take up blog",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleTakeAllForUser = async (targets: MasterAgentBlog[], userName: string) => {
    if (targets.length === 0) return;
    setBulkBusy(true);
    setNotice(null);
    try {
      const items = await takeBlogsToDb(targets, "published");
      setSelectedIds((prev) => {
        const next = new Set(prev);
        for (const t of targets) next.delete(t.id);
        return next;
      });
      setNotice({
        type: "success",
        text: `Took all ${items.length} blog(s) from ${userName} into SQL DB. Reflected in CMS & Frontend.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : `Failed to take blogs from ${userName}`,
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleRejectAllForUser = (targets: MasterAgentBlog[], userName: string) => {
    if (targets.length === 0) return;
    const next = new Set(rejectedIds);
    for (const b of targets) next.add(b.id);
    persistRejected(next);
    setSelectedIds((prev) => {
      const copy = new Set(prev);
      for (const b of targets) copy.delete(b.id);
      return copy;
    });
    setNotice({
      type: "success",
      text: `Rejected ${targets.length} blog(s) from ${userName}.`,
    });
  };

  const handleTakeSelectedUp = async () => {
    if (selectedBlogsList.length === 0) return;
    setBulkBusy(true);
    setNotice(null);
    try {
      const items = await takeBlogsToDb(selectedBlogsList, "published");
      setSelectedIds(new Set());
      setNotice({
        type: "success",
        text: `Saved ${items.length} selected blog(s) to TrustValue SQL and refreshed CMS & Frontend.`,
      });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to take up selected blogs",
      });
    } finally {
      setBulkBusy(false);
    }
  };

  const handleRejectOne = (blog: MasterAgentBlog) => {
    const next = new Set(rejectedIds);
    next.add(blog.id);
    persistRejected(next);
    setSelectedIds((prev) => {
      const copy = new Set(prev);
      copy.delete(blog.id);
      return copy;
    });
    setNotice({ type: "success", text: `Rejected "${blog.title}" from intake queue.` });
  };

  const handleRestoreOne = (blog: MasterAgentBlog) => {
    const next = new Set(rejectedIds);
    next.delete(blog.id);
    persistRejected(next);
  };

  const handleRejectSelected = () => {
    if (selectedBlogsList.length === 0) return;
    const next = new Set(rejectedIds);
    for (const b of selectedBlogsList) next.add(b.id);
    persistRejected(next);
    const count = selectedBlogsList.length;
    setSelectedIds(new Set());
    setNotice({ type: "success", text: `Rejected ${count} selected blog(s) from intake queue.` });
  };

  const handleMergedConfirm = async (
    mergedBlog: MasterAgentBlog,
    status: "published" | "draft",
  ) => {
    const sourceIds = selectedBlogsList.map((b) => b.id);
    const items = await takeBlogsToDb([mergedBlog], status, sourceIds);
    setSelectedIds(new Set());
    setNotice({
      type: "success",
      text: `Merged ${sourceIds.length} blogs into "${items[0]?.title || mergedBlog.title}" (${status}) and saved to SQL DB.`,
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
      {/* Page Header */}
      <div
        className="card"
        style={{
          padding: "22px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          flexWrap: "wrap",
          background: "linear-gradient(135deg, rgba(37,99,235,0.14), rgba(15,23,42,0.85))",
          border: "1px solid rgba(59, 130, 246, 0.3)",
        }}
      >
        <div>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "6px", fontSize: "11.5px", fontWeight: 700, color: "#60a5fa", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            <Database size={13} /> Super Admin Staging Gate
          </div>
          <h2 style={{ fontSize: "21px", fontWeight: 700, color: "var(--text-primary)", marginTop: "4px" }}>
            MasterAgents Contributors &amp; Blog Intake
          </h2>
          <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginTop: "4px" }}>
            View contributors with blog counts, click <strong>Take All Blogs</strong> for a user/admin at once, or expand to pick, merge, or reject individual articles.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setIsPasscodeOpen(true)}
            style={{
              padding: "10px 16px",
              borderRadius: "8px",
              backgroundColor: "#2563eb",
              color: "#ffffff",
              border: "1px solid #3b82f6",
              fontSize: "13px",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "7px",
            }}
          >
            <KeyRound size={14} />
            {isUnlocked ? "Reload / Passcode" : "Enter Passcode"}
          </button>
        </div>
      </div>

      {notice && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "10px",
            backgroundColor:
              notice.type === "success"
                ? "rgba(16, 185, 129, 0.12)"
                : "rgba(244, 63, 94, 0.12)",
            border:
              notice.type === "success"
                ? "1px solid rgba(16, 185, 129, 0.35)"
                : "1px solid rgba(244, 63, 94, 0.35)",
            color: notice.type === "success" ? "#6ee7b7" : "#fda4af",
            fontSize: "13px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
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

      {!isUnlocked ? (
        <div
          className="card"
          style={{
            padding: "48px 24px",
            textAlign: "center",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "12px",
              backgroundColor: "rgba(37, 99, 235, 0.16)",
              color: "#60a5fa",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Lock size={24} />
          </div>
          <h3 style={{ fontSize: "17px", fontWeight: 700, color: "var(--text-primary)" }}>
            Passcode Required to Fetch MasterAgents Blogs
          </h3>
          <p style={{ fontSize: "13px", color: "var(--text-muted)", maxWidth: "460px" }}>
            Enter your passcode to load contributors and articles from <code>masteragents.cloud.run</code> into this staging queue.
          </p>
          <button
            type="button"
            onClick={() => setIsPasscodeOpen(true)}
            style={{
              padding: "10px 18px",
              borderRadius: "8px",
              backgroundColor: "#2563eb",
              color: "#ffffff",
              border: "1px solid #3b82f6",
              fontSize: "13.5px",
              fontWeight: 700,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <KeyRound size={15} /> Enter Passcode
          </button>
        </div>
      ) : (
        <>
          {/* Filters Panel */}
          <div className="card" style={{ padding: "18px 20px", display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px", flexWrap: "wrap" }}>
              {/* Role Filter Buttons */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                {(
                  [
                    { key: "all", label: "All", count: roleCounts.all, icon: Users },
                    { key: "admin", label: "Admins", count: roleCounts.admins, icon: Shield },
                    { key: "user", label: "Users", count: roleCounts.users, icon: User },
                  ] as const
                ).map(({ key, label, count, icon: Icon }) => {
                  const active = roleFilter === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setRoleFilter(key);
                        setSelectedAuthor("all");
                      }}
                      style={{
                        padding: "7px 14px",
                        borderRadius: "8px",
                        fontSize: "13px",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "7px",
                        backgroundColor: active ? "#2563eb" : "rgba(255,255,255,0.05)",
                        color: active ? "#ffffff" : "var(--text-secondary)",
                        border: active ? "1px solid #3b82f6" : "1px solid var(--border-subtle)",
                      }}
                    >
                      <Icon size={13} />
                      <span>{label}</span>
                      <span
                        style={{
                          padding: "1px 7px",
                          borderRadius: "99px",
                          fontSize: "11px",
                          fontWeight: 700,
                          backgroundColor: active ? "rgba(255,255,255,0.22)" : "rgba(255,255,255,0.08)",
                          color: active ? "#fff" : "var(--text-muted)",
                        }}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* View Mode + Queue Filter */}
              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <div style={{ display: "inline-flex", borderRadius: "8px", overflow: "hidden", border: "1px solid var(--border-subtle)" }}>
                  <button
                    type="button"
                    onClick={() => setViewMode("grouped")}
                    style={{
                      padding: "6px 12px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      backgroundColor: viewMode === "grouped" ? "rgba(59, 130, 246, 0.22)" : "transparent",
                      color: viewMode === "grouped" ? "#93c5fd" : "var(--text-muted)",
                      border: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <Users size={12} /> By User / Admin ({groupedContributors.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode("flat")}
                    style={{
                      padding: "6px 12px",
                      fontSize: "12px",
                      fontWeight: 600,
                      cursor: "pointer",
                      backgroundColor: viewMode === "flat" ? "rgba(59, 130, 246, 0.22)" : "transparent",
                      color: viewMode === "flat" ? "#93c5fd" : "var(--text-muted)",
                      border: "none",
                      borderLeft: "1px solid var(--border-subtle)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                  >
                    <Layers size={12} /> All Blogs ({filteredBlogs.length})
                  </button>
                </div>

                {(
                  [
                    { key: "waiting", label: "Waiting", count: queueCounts.waiting, color: "#fbbf24" },
                    { key: "taken", label: "Taken Up", count: queueCounts.taken, color: "#34d399" },
                    { key: "rejected", label: "Rejected", count: queueCounts.rejected, color: "#fda4af" },
                    { key: "all", label: "All Loaded", count: queueCounts.all, color: "#93c5fd" },
                  ] as const
                ).map((tab) => {
                  const active = queueFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setQueueFilter(tab.key)}
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                        backgroundColor: active ? "rgba(255,255,255,0.12)" : "transparent",
                        color: active ? tab.color : "var(--text-muted)",
                        border: active ? "1px solid var(--border-strong)" : "1px solid var(--border-subtle)",
                      }}
                    >
                      {tab.label} ({tab.count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Contributor Filter Chips */}
            {contributors.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setSelectedAuthor("all")}
                  style={{
                    padding: "5px 12px",
                    borderRadius: "99px",
                    fontSize: "12px",
                    fontWeight: 600,
                    cursor: "pointer",
                    backgroundColor:
                      selectedAuthor === "all" ? "rgba(59, 130, 246, 0.22)" : "rgba(15, 23, 42, 0.7)",
                    color: selectedAuthor === "all" ? "#93c5fd" : "var(--text-secondary)",
                    border:
                      selectedAuthor === "all"
                        ? "1px solid #3b82f6"
                        : "1px solid var(--border-subtle)",
                  }}
                >
                  All Contributors ({roleFilter === "all" ? roleCounts.all : roleFilter === "admin" ? roleCounts.admins : roleCounts.users})
                </button>

                {contributors.map((c) => {
                  const active = selectedAuthor.toLowerCase() === c.userName.toLowerCase();
                  return (
                    <button
                      key={`${c.userRole}-${c.userName}`}
                      type="button"
                      onClick={() => setSelectedAuthor(active ? "all" : c.userName)}
                      style={{
                        padding: "5px 12px",
                        borderRadius: "99px",
                        fontSize: "12px",
                        fontWeight: 600,
                        cursor: "pointer",
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "7px",
                        backgroundColor: active
                          ? c.userRole === "admin"
                            ? "rgba(139, 92, 246, 0.25)"
                            : "rgba(16, 185, 129, 0.22)"
                          : "rgba(15, 23, 42, 0.7)",
                        color: active ? "#ffffff" : "var(--text-secondary)",
                        border: active
                          ? c.userRole === "admin"
                            ? "1px solid #8b5cf6"
                            : "1px solid #10b981"
                          : "1px solid var(--border-subtle)",
                      }}
                    >
                      <span style={{ fontSize: "10.5px", opacity: 0.85 }}>
                        {c.userRole === "admin" ? "Admin" : "User"}
                      </span>
                      <span>{c.userName}</span>
                      <span
                        style={{
                          padding: "1px 7px",
                          borderRadius: "99px",
                          fontSize: "11px",
                          fontWeight: 700,
                          backgroundColor: "rgba(255,255,255,0.14)",
                          color: "#fff",
                        }}
                      >
                        {c.blogCount}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Search + Bulk Actions Bar */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px",
                flexWrap: "wrap",
                paddingTop: "8px",
                borderTop: "1px solid var(--border-subtle)",
              }}
            >
              <div style={{ position: "relative", flex: "1 1 260px", maxWidth: "400px" }}>
                <Search
                  size={15}
                  style={{ position: "absolute", left: "12px", top: "13px", color: "var(--text-muted)" }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search contributor, title, slug, or sector..."
                  className="input-field"
                  style={{ paddingLeft: "36px" }}
                />
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                <button
                  type="button"
                  onClick={handleSelectAllFiltered}
                  disabled={filteredBlogs.length === 0}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    backgroundColor: allFilteredSelected
                      ? "rgba(59, 130, 246, 0.22)"
                      : "rgba(255,255,255,0.06)",
                    color: allFilteredSelected ? "#93c5fd" : "#e2e8f0",
                    border: "1px solid var(--border-strong)",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    cursor: filteredBlogs.length === 0 ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  {allFilteredSelected ? <CheckSquare size={14} /> : <Square size={14} />}
                  {allFilteredSelected ? "Deselect All" : `Select All (${filteredBlogs.length})`}
                </button>

                <button
                  type="button"
                  disabled={selectedIds.size === 0 || bulkBusy}
                  onClick={handleTakeSelectedUp}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    backgroundColor: selectedIds.size > 0 ? "#059669" : "rgba(5, 150, 105, 0.25)",
                    color: selectedIds.size > 0 ? "#ffffff" : "#6ee7b7",
                    border: "1px solid rgba(16, 185, 129, 0.4)",
                    fontSize: "12.5px",
                    fontWeight: 700,
                    cursor: selectedIds.size === 0 || bulkBusy ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <CheckCircle2 size={14} />
                  {bulkBusy ? "Taking Up..." : `Take Selected Up (${selectedIds.size})`}
                </button>

                <button
                  type="button"
                  disabled={selectedIds.size < 2 || bulkBusy}
                  onClick={() => setIsMergeOpen(true)}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    backgroundColor: selectedIds.size >= 2 ? "#7c3aed" : "rgba(124, 58, 237, 0.22)",
                    color: selectedIds.size >= 2 ? "#ffffff" : "#c4b5fd",
                    border: "1px solid rgba(139, 92, 246, 0.45)",
                    fontSize: "12.5px",
                    fontWeight: 700,
                    cursor: selectedIds.size < 2 || bulkBusy ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <GitMerge size={14} />
                  Merge ({selectedIds.size})
                </button>

                <button
                  type="button"
                  disabled={selectedIds.size === 0 || bulkBusy}
                  onClick={handleRejectSelected}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "8px",
                    backgroundColor:
                      selectedIds.size > 0 ? "rgba(225, 29, 72, 0.22)" : "rgba(244, 63, 94, 0.08)",
                    color: "#fda4af",
                    border: "1px solid rgba(244, 63, 94, 0.35)",
                    fontSize: "12.5px",
                    fontWeight: 600,
                    cursor: selectedIds.size === 0 || bulkBusy ? "not-allowed" : "pointer",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "6px",
                  }}
                >
                  <XCircle size={14} />
                  Reject Selected
                </button>
              </div>
            </div>
          </div>

          {/* Contributors Directory (default) or Flat Blogs List */}
          {filteredBlogs.length === 0 ? (
            <div className="card" style={{ padding: "36px", textAlign: "center", color: "var(--text-muted)", fontSize: "13.5px" }}>
              No contributors or blogs match your current filter.
            </div>
          ) : viewMode === "grouped" ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              {groupedContributors.map((group) => (
                <ContributorGroupCard
                  key={group.key}
                  userName={group.userName}
                  userRole={group.userRole}
                  blogs={group.blogs}
                  expanded={
                    expandedGroups.has(group.key) || searchQuery.trim().length > 0
                  }
                  selectedIds={selectedIds}
                  getBlogStatus={getBlogStatus}
                  importedMap={importedMap}
                  frontendUrl={frontendUrl}
                  busyId={busyId}
                  bulkBusy={bulkBusy}
                  onToggleExpand={() => handleToggleExpandGroup(group.key)}
                  onSelectUserBlogs={handleSelectUserBlogs}
                  onTakeAllForUser={handleTakeAllForUser}
                  onRejectAllForUser={handleRejectAllForUser}
                  onToggleSelect={handleToggleSelect}
                  onPreview={setPreviewBlog}
                  onTakeUpOne={handleTakeUpOne}
                  onRejectOne={handleRejectOne}
                  onRestoreOne={handleRestoreOne}
                />
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {filteredBlogs.map((blog) => (
                <IntakeBlogCard
                  key={blog.id}
                  blog={blog}
                  selected={selectedIds.has(blog.id)}
                  status={getBlogStatus(blog)}
                  importedRecord={importedMap[blog.id]}
                  frontendUrl={frontendUrl}
                  busy={busyId === blog.id || bulkBusy}
                  onToggleSelect={handleToggleSelect}
                  onPreview={setPreviewBlog}
                  onTakeUp={handleTakeUpOne}
                  onReject={handleRejectOne}
                  onRestore={handleRestoreOne}
                />
              ))}
            </div>
          )}
        </>
      )}

      <PasscodeModal
        isOpen={isPasscodeOpen}
        defaultWorkspaceId={defaultWorkspaceId}
        onClose={() => setIsPasscodeOpen(false)}
        onUnlocked={({ blogs: loadedBlogs, usersSummary }) => {
          setBlogs(loadedBlogs);
          setServerSummary(usersSummary);
          setIsUnlocked(true);
          setSelectedIds(new Set());
          setExpandedGroups(new Set());
          setNotice({
            type: "success",
            text: `Loaded ${loadedBlogs.length} blog(s) across ${usersSummary.length || 1} contributor(s). Use "Take All Blogs" on any user/admin or expand to pick individually.`,
          });
        }}
      />

      <BlogPreviewModal
        blog={previewBlog}
        status={previewBlog ? getBlogStatus(previewBlog) : "waiting"}
        busy={previewBlog ? busyId === previewBlog.id : false}
        onClose={() => setPreviewBlog(null)}
        onTakeUp={(b) => {
          void handleTakeUpOne(b);
          setPreviewBlog(null);
        }}
        onReject={(b) => {
          handleRejectOne(b);
          setPreviewBlog(null);
        }}
      />

      <MergeBlogsModal
        blogs={selectedBlogsList}
        isOpen={isMergeOpen}
        onClose={() => setIsMergeOpen(false)}
        onMerged={handleMergedConfirm}
      />
    </div>
  );
}
