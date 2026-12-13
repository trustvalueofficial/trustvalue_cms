"use client";

import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Eye,
  RotateCcw,
  Shield,
  User,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import type {
  ImportedBlogRecord,
  IntakeDecisionStatus,
  MasterAgentBlog,
} from "./types";

interface IntakeBlogCardProps {
  blog: MasterAgentBlog;
  selected: boolean;
  status: IntakeDecisionStatus;
  importedRecord?: ImportedBlogRecord;
  frontendUrl: string;
  busy: boolean;
  onToggleSelect: (id: string) => void;
  onPreview: (blog: MasterAgentBlog) => void;
  onTakeUp: (blog: MasterAgentBlog) => void;
  onReject: (blog: MasterAgentBlog) => void;
  onRestore: (blog: MasterAgentBlog) => void;
}

export function IntakeBlogCard({
  blog,
  selected,
  status,
  importedRecord,
  frontendUrl,
  busy,
  onToggleSelect,
  onPreview,
  onTakeUp,
  onReject,
  onRestore,
}: IntakeBlogCardProps) {
  const isAdmin = blog.authorRole === "admin";
  const cleanFrontendUrl = frontendUrl.replace(/\/+$/, "");

  return (
    <div
      className="card"
      style={{
        padding: "18px 20px",
        border: selected
          ? "1px solid #3b82f6"
          : status === "taken"
            ? "1px solid rgba(16, 185, 129, 0.35)"
            : status === "rejected"
              ? "1px solid rgba(244, 63, 94, 0.28)"
              : "1px solid var(--border-subtle)",
        backgroundColor: selected ? "rgba(37, 99, 235, 0.06)" : "var(--bg-surface)",
        opacity: status === "rejected" ? 0.72 : 1,
        display: "flex",
        flexDirection: "column",
        gap: "12px",
      }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "16px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: "12px", flex: 1, minWidth: "260px" }}>
          <input
            type="checkbox"
            checked={selected}
            onChange={() => onToggleSelect(blog.id)}
            aria-label={`Select ${blog.title}`}
            style={{
              width: "17px",
              height: "17px",
              marginTop: "3px",
              accentColor: "#3b82f6",
              cursor: "pointer",
              flexShrink: 0,
            }}
          />

          <div style={{ display: "flex", flexDirection: "column", gap: "6px", flex: 1 }}>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "2px 9px",
                  borderRadius: "99px",
                  fontSize: "11px",
                  fontWeight: 700,
                  backgroundColor: isAdmin
                    ? "rgba(139, 92, 246, 0.18)"
                    : "rgba(14, 165, 233, 0.18)",
                  color: isAdmin ? "#c4b5fd" : "#7dd3fc",
                  border: isAdmin
                    ? "1px solid rgba(139, 92, 246, 0.35)"
                    : "1px solid rgba(14, 165, 233, 0.35)",
                }}
              >
                {isAdmin ? <Shield size={11} /> : <User size={11} />}
                {blog.authorName} &bull; {isAdmin ? "Admin" : "User"}
              </span>

              <span
                style={{
                  padding: "2px 8px",
                  borderRadius: "99px",
                  fontSize: "11px",
                  fontWeight: 600,
                  backgroundColor: "rgba(255,255,255,0.06)",
                  color: "var(--text-secondary)",
                }}
              >
                {blog.sector}
              </span>

              {status === "waiting" && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "2px 8px",
                    borderRadius: "99px",
                    fontSize: "11px",
                    fontWeight: 600,
                    backgroundColor: "rgba(245, 158, 11, 0.15)",
                    color: "#fbbf24",
                  }}
                >
                  <Clock size={11} /> Waiting in Intake
                </span>
              )}

              {status === "taken" && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "2px 8px",
                    borderRadius: "99px",
                    fontSize: "11px",
                    fontWeight: 700,
                    backgroundColor: "rgba(16, 185, 129, 0.16)",
                    color: "#34d399",
                  }}
                >
                  <CheckCircle2 size={11} /> Taken Up to DB &amp; Frontend
                </span>
              )}

              {status === "rejected" && (
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "2px 8px",
                    borderRadius: "99px",
                    fontSize: "11px",
                    fontWeight: 700,
                    backgroundColor: "rgba(244, 63, 94, 0.16)",
                    color: "#fda4af",
                  }}
                >
                  <XCircle size={11} /> Rejected
                </span>
              )}
            </div>

            <h3 style={{ fontSize: "15.5px", fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.35 }}>
              {blog.title}
            </h3>

            <p style={{ fontSize: "12.5px", color: "var(--text-secondary)", lineHeight: 1.5 }}>
              {blog.summary || (blog.body ? `${blog.body.replace(/<[^>]+>/g, " ").slice(0, 180)}...` : "No summary provided.")}
            </p>

            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "14px", fontSize: "11.5px", color: "var(--text-muted)" }}>
              <span style={{ fontFamily: "monospace" }}>slug: {blog.slug}</span>
              <span>{blog.wordCount.toLocaleString()} words</span>
              <span>{blog.readTime}</span>
              {blog.faqData.length > 0 && <span>{blog.faqData.length} FAQs</span>}
              {importedRecord && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "10px" }}>
                  <Link
                    href={`/dashboard/blogs/${importedRecord.slug}`}
                    style={{ color: "#60a5fa", fontWeight: 600, textDecoration: "none" }}
                  >
                    Open in CMS &rarr;
                  </Link>
                  <a
                    href={`${cleanFrontendUrl}/blog/${importedRecord.sector}/${importedRecord.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      color: "#34d399",
                      fontWeight: 600,
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "3px",
                    }}
                  >
                    Frontend <ExternalLink size={11} />
                  </a>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Card Action Buttons (explicitly styled for CSS cascade resilience) */}
        <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => onPreview(blog)}
            style={{
              padding: "8px 12px",
              borderRadius: "8px",
              backgroundColor: "rgba(255, 255, 255, 0.06)",
              color: "#e2e8f0",
              border: "1px solid var(--border-strong)",
              fontSize: "12.5px",
              fontWeight: 600,
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
            }}
          >
            <Eye size={13} /> Preview
          </button>

          {status === "rejected" ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => onRestore(blog)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                backgroundColor: "rgba(59, 130, 246, 0.16)",
                color: "#93c5fd",
                border: "1px solid rgba(59, 130, 246, 0.35)",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <RotateCcw size={13} /> Restore
            </button>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => onReject(blog)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                backgroundColor: "rgba(244, 63, 94, 0.14)",
                color: "#fda4af",
                border: "1px solid rgba(244, 63, 94, 0.35)",
                fontSize: "12.5px",
                fontWeight: 600,
                cursor: busy ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "5px",
              }}
            >
              <XCircle size={13} /> Reject
            </button>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => onTakeUp(blog)}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: status === "taken" ? "#0f766e" : "#059669",
              color: "#ffffff",
              border: "1px solid #10b981",
              fontSize: "12.5px",
              fontWeight: 700,
              cursor: busy ? "wait" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <CheckCircle2 size={14} />
            {busy ? "Taking Up..." : status === "taken" ? "Take Again" : "Take This Up"}
          </button>
        </div>
      </div>
    </div>
  );
}
