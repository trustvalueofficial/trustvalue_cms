"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, GitMerge, X } from "lucide-react";
import type { MasterAgentBlog, MasterAgentFAQ } from "./types";

interface MergeBlogsModalProps {
  blogs: MasterAgentBlog[];
  isOpen: boolean;
  onClose: () => void;
  onMerged: (mergedPayload: MasterAgentBlog, status: "published" | "draft") => Promise<void>;
}

function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 180);
}

export function MergeBlogsModal({
  blogs,
  isOpen,
  onClose,
  onMerged,
}: MergeBlogsModalProps) {
  const [ordered, setOrdered] = useState<MasterAgentBlog[]>(blogs);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [sector, setSector] = useState("general");
  const [summary, setSummary] = useState("");
  const [status, setStatus] = useState<"published" | "draft">("published");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || blogs.length === 0) return;
    setOrdered(blogs);
    const initialTitle = blogs[0]?.title || "Merged Research Guide";
    setTitle(initialTitle);
    setSlug(slugify(initialTitle));
    setSlugTouched(false);
    setSector(blogs[0]?.sector || "general");
    setSummary(
      blogs
        .map((b) => b.summary)
        .filter(Boolean)
        .slice(0, 2)
        .join(" ")
        .slice(0, 600),
    );
    setStatus("published");
    setError(null);
  }, [isOpen, blogs]);

  if (!isOpen || ordered.length < 2) return null;

  const moveItem = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= ordered.length) return;
    const copy = [...ordered];
    const [picked] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, picked);
    setOrdered(copy);
  };

  const combinedBody = ordered
    .map(
      (b, idx) =>
        `<h2>${idx + 1}. ${b.title}</h2>\n${b.body || `<p>${b.summary}</p>`}`,
    )
    .join("\n\n");

  const combinedFaqs: MasterAgentFAQ[] = [];
  const seenQuestions = new Set<string>();
  for (const item of ordered) {
    for (const faq of item.faqData) {
      const key = faq.question.trim().toLowerCase();
      if (key && !seenQuestions.has(key)) {
        seenQuestions.add(key);
        combinedFaqs.push(faq);
      }
    }
  }

  const authors = Array.from(new Set(ordered.map((b) => b.authorName).filter(Boolean))).join(", ");

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError("Merged title must be at least 3 characters.");
      return;
    }
    const finalSlug = slugify(slug || title);
    if (finalSlug.length < 2) {
      setError("Please provide a valid URL slug.");
      return;
    }

    const words = combinedBody.replace(/<[^>]+>/g, " ").trim().split(/\s+/).filter(Boolean).length;

    const mergedBlog: MasterAgentBlog = {
      id: `merged-${ordered.map((b) => b.id).join("-")}`,
      slug: finalSlug,
      title: title.trim(),
      sector: slugify(sector) || "general",
      categorySlug: slugify(sector) || "general",
      summary: summary.trim(),
      directAnswer: ordered.find((b) => b.directAnswer)?.directAnswer || "",
      body: combinedBody,
      readTime: `${Math.max(1, Math.ceil(words / 180))} min read`,
      authorName: authors || "TrustValue Editorial",
      authorRole: "admin",
      wordCount: words,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      featuredImage: ordered.find((b) => b.featuredImage)?.featuredImage,
      faqData: combinedFaqs,
      seo: {
        title: title.trim().slice(0, 200),
        description: summary.trim().slice(0, 500),
        focusKeyword: ordered[0]?.seo?.focusKeyword,
        keywords: Array.from(
          new Set(ordered.flatMap((b) => b.seo?.keywords || [])),
        ).slice(0, 30),
        schemaType: combinedFaqs.length > 0 ? "FAQPage" : "Article",
      },
    };

    setSubmitting(true);
    try {
      await onMerged(mergedBlog, status);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to merge and publish");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        backgroundColor: "rgba(2, 6, 23, 0.8)",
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
          maxWidth: "680px",
          maxHeight: "90vh",
          overflowY: "auto",
          padding: "24px",
          border: "1px solid rgba(139, 92, 246, 0.4)",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                backgroundColor: "rgba(139, 92, 246, 0.2)",
                color: "#c4b5fd",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <GitMerge size={18} />
            </div>
            <div>
              <h2 style={{ fontSize: "17px", fontWeight: 700, color: "var(--text-primary)" }}>
                Merge {ordered.length} Selected Blogs Into One Article
              </h2>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Combines sections, FAQs ({combinedFaqs.length}), and contributors ({authors}) into our DB.
              </p>
            </div>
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

        {error && (
          <div
            style={{
              padding: "10px 12px",
              borderRadius: "8px",
              backgroundColor: "rgba(244, 63, 94, 0.12)",
              border: "1px solid rgba(244, 63, 94, 0.35)",
              color: "#fda4af",
              fontSize: "12.5px",
            }}
          >
            {error}
          </div>
        )}

        <div>
          <div style={{ fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "8px" }}>
            Section Order ({ordered.length} articles)
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            {ordered.map((b, idx) => (
              <div
                key={b.id}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "10px",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  backgroundColor: "rgba(15, 23, 42, 0.7)",
                  border: "1px solid var(--border-subtle)",
                  fontSize: "12.5px",
                }}
              >
                <span style={{ color: "#e2e8f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  <strong>{idx + 1}.</strong> {b.title}{" "}
                  <span style={{ color: "var(--text-muted)" }}>({b.authorName})</span>
                </span>
                <div style={{ display: "flex", gap: "4px", flexShrink: 0 }}>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveItem(idx, -1)}
                    style={{
                      padding: "4px 6px",
                      borderRadius: "6px",
                      backgroundColor: "rgba(255,255,255,0.06)",
                      color: idx === 0 ? "#475569" : "#cbd5e1",
                      border: "1px solid var(--border-subtle)",
                      cursor: idx === 0 ? "default" : "pointer",
                    }}
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    disabled={idx === ordered.length - 1}
                    onClick={() => moveItem(idx, 1)}
                    style={{
                      padding: "4px 6px",
                      borderRadius: "6px",
                      backgroundColor: "rgba(255,255,255,0.06)",
                      color: idx === ordered.length - 1 ? "#475569" : "#cbd5e1",
                      border: "1px solid var(--border-subtle)",
                      cursor: idx === ordered.length - 1 ? "default" : "pointer",
                    }}
                  >
                    <ArrowDown size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={handleConfirm} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
          <div>
            <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "4px" }}>
              Merged Article Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (!slugTouched) setSlug(slugify(e.target.value));
              }}
              className="input-field"
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px" }}>
            <div>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "4px" }}>
                URL Slug *
              </label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                className="input-field"
                style={{ fontFamily: "monospace", fontSize: "12px" }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "4px" }}>
                Sector
              </label>
              <select value={sector} onChange={(e) => setSector(e.target.value)} className="input-field">
                <option value="insurance">Insurance</option>
                <option value="real-estate">Real Estate</option>
                <option value="healthcare">Healthcare</option>
                <option value="banking">Banking</option>
                <option value="investments">Investments</option>
                <option value="general">General</option>
              </select>
            </div>

            <div>
              <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "4px" }}>
                Target Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "published" | "draft")}
                className="input-field"
              >
                <option value="published">Published (CMS + Frontend)</option>
                <option value="draft">Draft (CMS Only)</option>
              </select>
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: "12px", color: "var(--text-secondary)", marginBottom: "4px" }}>
              Merged Summary
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              className="input-field"
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "6px" }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "9px 14px",
                borderRadius: "8px",
                backgroundColor: "rgba(255,255,255,0.06)",
                color: "#cbd5e1",
                border: "1px solid var(--border-subtle)",
                fontSize: "13px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: "9px 18px",
                borderRadius: "8px",
                backgroundColor: "#7c3aed",
                color: "#ffffff",
                border: "1px solid #8b5cf6",
                fontSize: "13px",
                fontWeight: 600,
                cursor: submitting ? "wait" : "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
              }}
            >
              <GitMerge size={14} />
              {submitting ? "Merging & Saving..." : "Confirm Merge & Take Up"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
