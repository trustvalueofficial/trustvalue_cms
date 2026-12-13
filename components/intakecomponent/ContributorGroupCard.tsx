"use client";

import {
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  Shield,
  Square,
  User,
  XCircle,
} from "lucide-react";
import { IntakeBlogCard } from "./IntakeBlogCard";
import type {
  ContributorRole,
  ImportedBlogRecord,
  IntakeDecisionStatus,
  MasterAgentBlog,
} from "./types";

interface ContributorGroupCardProps {
  userName: string;
  userRole: ContributorRole;
  blogs: MasterAgentBlog[];
  expanded: boolean;
  selectedIds: Set<string>;
  getBlogStatus: (blog: MasterAgentBlog) => IntakeDecisionStatus;
  importedMap: Record<string, ImportedBlogRecord>;
  frontendUrl: string;
  busyId: string | null;
  bulkBusy: boolean;
  onToggleExpand: () => void;
  onSelectUserBlogs: (blogs: MasterAgentBlog[], selectAll: boolean) => void;
  onTakeAllForUser: (blogs: MasterAgentBlog[], userName: string) => void;
  onRejectAllForUser: (blogs: MasterAgentBlog[], userName: string) => void;
  onToggleSelect: (id: string) => void;
  onPreview: (blog: MasterAgentBlog) => void;
  onTakeUpOne: (blog: MasterAgentBlog) => void;
  onRejectOne: (blog: MasterAgentBlog) => void;
  onRestoreOne: (blog: MasterAgentBlog) => void;
}

export function ContributorGroupCard({
  userName,
  userRole,
  blogs,
  expanded,
  selectedIds,
  getBlogStatus,
  importedMap,
  frontendUrl,
  busyId,
  bulkBusy,
  onToggleExpand,
  onSelectUserBlogs,
  onTakeAllForUser,
  onRejectAllForUser,
  onToggleSelect,
  onPreview,
  onTakeUpOne,
  onRejectOne,
  onRestoreOne,
}: ContributorGroupCardProps) {
  const isAdmin = userRole === "admin";
  const waitingBlogs = blogs.filter((b) => getBlogStatus(b) === "waiting");
  const takenCount = blogs.filter((b) => getBlogStatus(b) === "taken").length;
  const rejectedCount = blogs.filter((b) => getBlogStatus(b) === "rejected").length;
  const actionCandidates = waitingBlogs.length > 0 ? waitingBlogs : blogs.filter((b) => getBlogStatus(b) !== "rejected");
  const allSelected = blogs.length > 0 && blogs.every((b) => selectedIds.has(b.id));
  const selectedInGroup = blogs.filter((b) => selectedIds.has(b.id)).length;

  return (
    <div
      className="card"
      style={{
        overflow: "hidden",
        border: expanded
          ? "1px solid rgba(59, 130, 246, 0.4)"
          : "1px solid var(--border-subtle)",
      }}
    >
      {/* Main Contributor Heading Row */}
      <div
        style={{
          padding: "18px 22px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
          flexWrap: "wrap",
          background:
            "linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(30, 41, 59, 0.55))",
          borderBottom: expanded ? "1px solid var(--border-subtle)" : "none",
        }}
      >
        <div
          onClick={onToggleExpand}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggleExpand();
            }
          }}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
            cursor: "pointer",
            flex: "1 1 280px",
          }}
        >
          <div
            style={{
              width: "42px",
              height: "42px",
              borderRadius: "10px",
              backgroundColor: isAdmin
                ? "rgba(139, 92, 246, 0.18)"
                : "rgba(14, 165, 233, 0.18)",
              border: isAdmin
                ? "1px solid rgba(139, 92, 246, 0.35)"
                : "1px solid rgba(14, 165, 233, 0.35)",
              color: isAdmin ? "#c4b5fd" : "#7dd3fc",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {isAdmin ? <Shield size={20} /> : <User size={20} />}
          </div>

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
              <h3 style={{ fontSize: "17px", fontWeight: 700, color: "var(--text-primary)", margin: 0 }}>
                {userName}
              </h3>

              <span
                style={{
                  padding: "2px 9px",
                  borderRadius: "99px",
                  fontSize: "11px",
                  fontWeight: 700,
                  backgroundColor: isAdmin
                    ? "rgba(139, 92, 246, 0.2)"
                    : "rgba(14, 165, 233, 0.2)",
                  color: isAdmin ? "#c4b5fd" : "#7dd3fc",
                }}
              >
                {isAdmin ? "Admin" : "User"}
              </span>

              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: "99px",
                  fontSize: "12px",
                  fontWeight: 800,
                  backgroundColor: "rgba(37, 99, 235, 0.22)",
                  color: "#93c5fd",
                  border: "1px solid rgba(59, 130, 246, 0.35)",
                }}
              >
                {blogs.length} {blogs.length === 1 ? "Blog" : "Blogs"}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                flexWrap: "wrap",
                fontSize: "12px",
                color: "var(--text-muted)",
                marginTop: "5px",
              }}
            >
              <span style={{ color: "#fbbf24" }}>{waitingBlogs.length} Waiting</span>
              <span>&bull;</span>
              <span style={{ color: "#34d399" }}>{takenCount} Taken Up</span>
              <span>&bull;</span>
              <span style={{ color: "#fda4af" }}>{rejectedCount} Rejected</span>
              {selectedInGroup > 0 && (
                <>
                  <span>&bull;</span>
                  <span style={{ color: "#60a5fa", fontWeight: 600 }}>
                    {selectedInGroup} Selected
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Direct Per-User Actions */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => onSelectUserBlogs(blogs, !allSelected)}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              backgroundColor: allSelected
                ? "rgba(59, 130, 246, 0.22)"
                : "rgba(255, 255, 255, 0.06)",
              color: allSelected ? "#93c5fd" : "#e2e8f0",
              border: "1px solid var(--border-strong)",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            {allSelected ? <CheckSquare size={14} /> : <Square size={14} />}
            {allSelected ? "Unselect" : `Select All (${blogs.length})`}
          </button>

          {waitingBlogs.length > 0 && (
            <button
              type="button"
              disabled={bulkBusy}
              onClick={() => onRejectAllForUser(waitingBlogs, userName)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                backgroundColor: "rgba(244, 63, 94, 0.14)",
                color: "#fda4af",
                border: "1px solid rgba(244, 63, 94, 0.35)",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: bulkBusy ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <XCircle size={13} /> Reject All
            </button>
          )}

          <button
            type="button"
            disabled={bulkBusy || actionCandidates.length === 0}
            onClick={() => onTakeAllForUser(actionCandidates, userName)}
            style={{
              padding: "8px 15px",
              borderRadius: "8px",
              backgroundColor: actionCandidates.length > 0 ? "#059669" : "rgba(5, 150, 105, 0.25)",
              color: "#ffffff",
              border: "1px solid #10b981",
              fontSize: "12.5px",
              fontWeight: 700,
              cursor: bulkBusy || actionCandidates.length === 0 ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <CheckCircle2 size={14} />
            {bulkBusy
              ? "Taking All..."
              : waitingBlogs.length > 0
                ? `Take All Blogs (${waitingBlogs.length})`
                : actionCandidates.length > 0
                  ? `Re-Take All (${actionCandidates.length})`
                  : "All Rejected"}
          </button>

          <button
            type="button"
            onClick={onToggleExpand}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              backgroundColor: expanded
                ? "rgba(59, 130, 246, 0.16)"
                : "rgba(255, 255, 255, 0.06)",
              color: expanded ? "#93c5fd" : "#e2e8f0",
              border: "1px solid var(--border-strong)",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
            }}
          >
            {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
            {expanded ? "Hide Blogs" : `View Blogs (${blogs.length})`}
          </button>
        </div>
      </div>

      {/* Expanded Blogs List for this Contributor */}
      {expanded && (
        <div
          style={{
            padding: "16px 20px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
            backgroundColor: "rgba(2, 6, 23, 0.35)",
          }}
        >
          {blogs.map((blog) => (
            <IntakeBlogCard
              key={blog.id}
              blog={blog}
              selected={selectedIds.has(blog.id)}
              status={getBlogStatus(blog)}
              importedRecord={importedMap[blog.id]}
              frontendUrl={frontendUrl}
              busy={busyId === blog.id || bulkBusy}
              onToggleSelect={onToggleSelect}
              onPreview={onPreview}
              onTakeUp={onTakeUpOne}
              onReject={onRejectOne}
              onRestore={onRestoreOne}
            />
          ))}
        </div>
      )}
    </div>
  );
}
