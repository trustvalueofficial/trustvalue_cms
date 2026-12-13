"use client";

import { X, CheckCircle2, XCircle, User, Shield, FileText } from "lucide-react";
import type { IntakeDecisionStatus, MasterAgentBlog } from "./types";

interface BlogPreviewModalProps {
  blog: MasterAgentBlog | null;
  status: IntakeDecisionStatus;
  busy: boolean;
  onClose: () => void;
  onTakeUp: (blog: MasterAgentBlog) => void;
  onReject: (blog: MasterAgentBlog) => void;
}

export function BlogPreviewModal({
  blog,
  status,
  busy,
  onClose,
  onTakeUp,
  onReject,
}: BlogPreviewModalProps) {
  if (!blog) return null;

  const isHtml = /<\/?[a-z][\s\S]*>/i.test(blog.body);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        backgroundColor: "rgba(2, 6, 23, 0.82)",
        backdropFilter: "blur(6px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "20px",
      }}
    >
      <div
        className="card"
        style={{
          width: "100%",
          maxWidth: "820px",
          maxHeight: "88vh",
          display: "flex",
          flexDirection: "column",
          border: "1px solid var(--border-strong)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            padding: "18px 24px",
            borderBottom: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "14px",
          }}
        >
          <div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px", marginBottom: "6px" }}>
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                  padding: "2px 8px",
                  borderRadius: "99px",
                  fontSize: "11px",
                  fontWeight: 700,
                  backgroundColor:
                    blog.authorRole === "admin"
                      ? "rgba(139, 92, 246, 0.2)"
                      : "rgba(14, 165, 233, 0.2)",
                  color: blog.authorRole === "admin" ? "#c4b5fd" : "#7dd3fc",
                }}
              >
                {blog.authorRole === "admin" ? <Shield size={11} /> : <User size={11} />}
                {blog.authorName} ({blog.authorRole})
              </span>
              <span style={{ fontSize: "11.5px", color: "var(--text-muted)", fontFamily: "monospace" }}>
                /{blog.sector}/{blog.slug}
              </span>
              <span style={{ fontSize: "11.5px", color: "var(--text-muted)" }}>
                {blog.wordCount.toLocaleString()} words &bull; {blog.readTime}
              </span>
            </div>
            <h2 style={{ fontSize: "18px", fontWeight: 700, color: "var(--text-primary)" }}>
              {blog.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: "rgba(255,255,255,0.06)",
              color: "#94a3b8",
              border: "1px solid var(--border-subtle)",
              borderRadius: "8px",
              padding: "6px",
              cursor: "pointer",
            }}
          >
            <X size={16} />
          </button>
        </div>

        <div style={{ padding: "20px 24px", overflowY: "auto", display: "flex", flexDirection: "column", gap: "16px" }}>
          {blog.directAnswer && (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: "8px",
                backgroundColor: "rgba(16, 185, 129, 0.1)",
                border: "1px solid rgba(16, 185, 129, 0.25)",
                fontSize: "13px",
                color: "#d1fae5",
              }}
            >
              <strong style={{ display: "block", fontSize: "11px", textTransform: "uppercase", color: "#6ee7b7", marginBottom: "4px" }}>
                Direct Answer
              </strong>
              {blog.directAnswer}
            </div>
          )}

          {blog.summary && (
            <div
              style={{
                padding: "12px 14px",
                borderRadius: "8px",
                backgroundColor: "rgba(15, 23, 42, 0.7)",
                border: "1px solid var(--border-subtle)",
                fontSize: "13px",
                color: "var(--text-secondary)",
              }}
            >
              <strong style={{ display: "block", fontSize: "11px", textTransform: "uppercase", color: "var(--text-muted)", marginBottom: "4px" }}>
                Executive Summary
              </strong>
              {blog.summary}
            </div>
          )}

          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "8px" }}>
              <FileText size={13} /> Article Body
            </div>
            {isHtml ? (
              <div
                style={{
                  padding: "16px",
                  borderRadius: "10px",
                  backgroundColor: "rgba(15, 23, 42, 0.55)",
                  border: "1px solid var(--border-subtle)",
                  fontSize: "13.5px",
                  lineHeight: 1.7,
                  color: "#e2e8f0",
                }}
                dangerouslySetInnerHTML={{ __html: blog.body }}
              />
            ) : (
              <pre
                style={{
                  padding: "16px",
                  borderRadius: "10px",
                  backgroundColor: "rgba(15, 23, 42, 0.55)",
                  border: "1px solid var(--border-subtle)",
                  fontSize: "13px",
                  lineHeight: 1.7,
                  color: "#e2e8f0",
                  whiteSpace: "pre-wrap",
                  fontFamily: "inherit",
                }}
              >
                {blog.body || "No body content provided."}
              </pre>
            )}
          </div>

          {blog.faqData.length > 0 && (
            <div>
              <div style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "8px" }}>
                FAQs ({blog.faqData.length})
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                {blog.faqData.map((faq, idx) => (
                  <div
                    key={idx}
                    style={{
                      padding: "10px 12px",
                      borderRadius: "8px",
                      backgroundColor: "rgba(15, 23, 42, 0.55)",
                      border: "1px solid var(--border-subtle)",
                      fontSize: "12.5px",
                    }}
                  >
                    <div style={{ fontWeight: 700, color: "#fff" }}>{faq.question}</div>
                    <div style={{ color: "var(--text-secondary)", marginTop: "4px" }}>{faq.answer}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            padding: "14px 24px",
            borderTop: "1px solid var(--border-subtle)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              padding: "8px 14px",
              borderRadius: "8px",
              backgroundColor: "rgba(255,255,255,0.06)",
              color: "#cbd5e1",
              border: "1px solid var(--border-subtle)",
              fontSize: "13px",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Close
          </button>

          <div style={{ display: "flex", gap: "10px" }}>
            {status !== "rejected" && status !== "taken" && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onReject(blog)}
                style={{
                  padding: "8px 14px",
                  borderRadius: "8px",
                  backgroundColor: "rgba(244, 63, 94, 0.14)",
                  color: "#fda4af",
                  border: "1px solid rgba(244, 63, 94, 0.35)",
                  fontSize: "13px",
                  fontWeight: 600,
                  cursor: busy ? "wait" : "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "6px",
                }}
              >
                <XCircle size={14} /> Reject
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => onTakeUp(blog)}
              style={{
                padding: "8px 16px",
                borderRadius: "8px",
                backgroundColor: "#059669",
                color: "#ffffff",
                border: "1px solid #10b981",
                fontSize: "13px",
                fontWeight: 600,
                cursor: busy ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <CheckCircle2 size={14} />
              {status === "taken" ? "Re-Take / Sync Again" : "Take This Up"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
