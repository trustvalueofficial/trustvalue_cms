"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Trash2,
  Plus,
  X,
  Save,
  Calendar,
  Eye,
  EyeOff,
  Globe,
  ExternalLink,
  CheckCircle2,
  Image,
  Link2,
  Sparkles,
} from "lucide-react";
import { BlogPost, ContentStatus, SEOMetadata, FAQItem } from "../../../../lib/types";
import { getCurrentUser } from "../../../../lib/auth";
import { SeoInspector } from "../../../../components/SeoInspector";
import { analyzeSEO } from "../../../../lib/seo-engine";
import { FRONTEND_URL } from "../../../../lib/config";

interface Props {
  initialPost: BlogPost | null;
  slug: string;
}

const DEMO_CATEGORIES = [
  { id: "cat_1", name: "Insurance & IRDAI Compliance", slug: "insurance-irdai-compliance" },
  { id: "cat_2", name: "Real Estate & RERA", slug: "real-estate-rera" },
  { id: "cat_3", name: "Healthcare & NABH", slug: "healthcare-nabh" },
  { id: "cat_4", name: "Banking & RBI", slug: "banking-rbi" },
  { id: "cat_5", name: "Fraud Detection & Consumer Alerts", slug: "fraud-detection-consumer-alerts" },
  { id: "cat_6", name: "Investments & SEBI", slug: "investments-sebi" },
];

const DEMO_RELATED_ARTICLES = [
  { slug: "irdai-3-year-incontestability-rule-explained", title: "Section 45 Explained: Why Life Insurers Cannot Reject Claims After 3 Years" },
  { slug: "rera-builder-delay-compensation-rights", title: "Your Rights Under RERA: Builder Delay Compensation Explained" },
  { slug: "rbi-digital-lending-guidelines-2024", title: "RBI Digital Lending Guidelines: What Borrowers Must Know" },
  { slug: "nabh-hospital-accreditation-guide", title: "NABH Hospital Accreditation: What Patients Should Know" },
  { slug: "sebi-mutual-fund-regulations-explained", title: "SEBI Mutual Fund Regulations: Investor Protection Guide" },
];

export function BlogEditorClient({ initialPost, slug }: Props) {
  const router = useRouter();
  const [currentUser] = useState(() => getCurrentUser());
  const isNew = slug === "new";

  const [post, setPost] = useState<BlogPost>(() => {
    if (initialPost) {
      const normalizedFaqs = (initialPost.faqData || []).map((f) => ({
        q: f.q || f.question || "",
        a: f.a || f.answer || "",
        question: f.question || f.q || "",
        answer: f.answer || f.a || "",
      }));
      return { ...initialPost, faqData: normalizedFaqs };
    }
    return {
      slug: "new-regulatory-guide",
      title: "New Consumer Regulatory Guide & Analysis",
      sector: "insurance",
      readTime: "5 min read",
      summary: "",
      directAnswer: "",
      body: "### 1. Regulatory Context\n\nEnter detailed analysis here with citations from statutory records.\n\n### 2. Key Actionable Safeguards\n- Point A\n- Point B\n- Point C",
      status: "draft",
      author: "Research Desk",
      categoryId: "",
      featuredImage: "",
      faqData: [],
      relatedSlugs: [],
      views: 0,
      commentsCount: 0,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      publishedAt: "",
      seo: {
        title: "New Regulatory Guide | TrustValue Research",
        description: "Clear executive summary detailing regulatory safeguards and circular precedents.",
        focusKeyword: "Regulatory",
        keywords: ["Regulatory", "TrustValue", "Consumer Protection"],
        schemaType: "Article",
      },
    };
  });

  const [isSaving, setIsSaving] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiNotice, setAiNotice] = useState<string | null>(null);

  const handleFieldChange = (key: keyof BlogPost, val: any) => {
    setPost({ ...post, [key]: val });
  };

  const handleSeoChange = (key: keyof SEOMetadata, val: any) => {
    setPost({
      ...post,
      seo: { ...post.seo, [key]: val },
    });
  };

  // AI Agent Integrations
  const handleAiAction = async (task: "faq_generator" | "direct_answer" | "seo_optimizer" | "fact_check") => {
    setAiLoading(true);
    setAiNotice(null);
    try {
      const res = await fetch("/api/v1/agents/consult", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          agentId: "agency-orchestrator",
          taskType: task,
          inputContent: post.body,
          context: post.title,
        }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        if (task === "faq_generator" && json.data.faqs) {
          const formatted = json.data.faqs.map((f: any) => ({ q: f.question, a: f.answer }));
          handleFieldChange("faqData", [...(post.faqData || []), ...formatted]);
          setAiNotice("✨ Generated 3 Schema.org FAQ items into the repeater below!");
        } else if (task === "direct_answer" && json.data.directAnswer) {
          handleFieldChange("directAnswer", json.data.directAnswer);
          setAiNotice("⚡ Direct Quick Answer synthesized for Google Featured Snippets!");
        } else if (task === "seo_optimizer") {
          handleSeoChange("focusKeyword", json.data.focusKeyword || post.seo.focusKeyword);
          handleSeoChange("description", json.data.suggestedDescription || post.seo.description);
          handleSeoChange("keywords", json.data.keywords || post.seo.keywords);
          setAiNotice("🔍 Focus Keyword & Meta Description updated with high-CTR signals!");
        } else if (task === "fact_check") {
          setAiNotice(`🛡️ ${json.data.verdict} (Confidence: ${json.data.confidence}%). Flags: ${json.data.flags?.join("; ")}`);
        }
      }
    } catch {
      setAiNotice("Failed to contact Agency Agent");
    } finally {
      setAiLoading(false);
      setTimeout(() => setAiNotice(null), 6000);
    }
  };

  // FAQ Handlers
  const addFaq = () => {
    handleFieldChange("faqData", [...(post.faqData || []), { q: "", a: "" }]);
  };

  const updateFaq = (idx: number, field: "q" | "a", val: string) => {
    const updated = [...(post.faqData || [])];
    const item = { ...updated[idx] };
    if (field === "q") {
      item.q = val;
      item.question = val;
    } else {
      item.a = val;
      item.answer = val;
    }
    updated[idx] = item;
    handleFieldChange("faqData", updated);
  };

  const removeFaq = (idx: number) => {
    handleFieldChange(
      "faqData",
      (post.faqData || []).filter((_, i) => i !== idx)
    );
  };

  // Related Articles
  const toggleRelated = (relSlug: string) => {
    const current = post.relatedSlugs || [];
    if (current.includes(relSlug)) {
      handleFieldChange("relatedSlugs", current.filter((s) => s !== relSlug));
    } else {
      handleFieldChange("relatedSlugs", [...current, relSlug]);
    }
  };

  const handleSave = async (targetStatus?: ContentStatus) => {
    setIsSaving(true);
    const finalStatus = targetStatus || post.status;
    const updatedPost: BlogPost = {
      ...post,
      status: finalStatus,
      publishedAt:
        finalStatus === "published"
          ? post.publishedAt || new Date().toISOString()
          : post.publishedAt,
      author: post.author || currentUser.name,
      updatedAt: new Date().toISOString(),
    };

    try {
      if (isNew) {
        await fetch("/api/v1/blogs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedPost),
        });
      } else {
        await fetch(`/api/v1/blogs/${updatedPost.slug}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedPost),
        });
      }
    } catch {
      // ignore
    }

    setPost(updatedPost);

    setTimeout(() => {
      setIsSaving(false);
      if (isNew) {
        router.push(`/dashboard/blogs/${updatedPost.slug}`);
      }
    }, 600);
  };

  const handleDelete = async () => {
    if (confirm(`Are you sure you want to delete article "${post.title}"?`)) {
      try {
        await fetch(`/api/v1/blogs/${post.slug}`, { method: "DELETE" });
      } catch {
        // ignore
      }
      router.push("/dashboard/blogs");
    }
  };

  const wordCount = post.body.trim().split(/\s+/).filter(Boolean).length;
  const seoAnalysis = analyzeSEO(post.seo, post.body);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {/* Top Bar */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <Link href="/dashboard/blogs" className="btn btn-secondary" style={{ padding: "8px 12px" }}>
            <ArrowLeft size={16} /> All Articles
          </Link>
          <div>
            <h2 style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.4px" }}>
              {isNew ? "Draft New Research Article" : "Editorial Writing Desk"}
            </h2>
            <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
              {wordCount} words &bull; Estimated read time: {Math.ceil(wordCount / 180)} min
            </p>
          </div>
        </div>

        {!isNew && currentUser.role === "superadmin" && (
          <button onClick={handleDelete} className="btn btn-outline-danger" style={{ padding: "8px 14px", fontSize: "13px" }}>
            <Trash2 size={14} /> Delete This Article
          </button>
        )}
      </div>

      {/* Main Editor Layout */}
      <div className="editor-layout">
        {/* Left: Content Editor */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Agency AI Assistant Bar */}
          <div style={{
            background: "linear-gradient(135deg, rgba(139, 92, 246, 0.12), rgba(30, 41, 59, 0.7))",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: "12px",
            padding: "16px 20px",
            display: "flex",
            flexDirection: "column",
            gap: "10px",
          }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", fontWeight: 700, color: "#c084fc" }}>
                <Sparkles size={16} /> Agency Agents Editorial Copilot (279 AI Agents)
              </div>
              <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                Autonomous Research &amp; Fact Checking
              </span>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
              <button
                type="button"
                onClick={() => handleAiAction("faq_generator")}
                disabled={aiLoading}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(139, 92, 246, 0.15)", border: "1px solid rgba(139, 92, 246, 0.4)", color: "#e2e8f0" }}
              >
                ✨ Auto-Generate FAQs
              </button>
              <button
                type="button"
                onClick={() => handleAiAction("direct_answer")}
                disabled={aiLoading}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(16, 185, 129, 0.15)", border: "1px solid rgba(16, 185, 129, 0.4)", color: "#e2e8f0" }}
              >
                ⚡ Synthesize Direct Answer
              </button>
              <button
                type="button"
                onClick={() => handleAiAction("seo_optimizer")}
                disabled={aiLoading}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(59, 130, 246, 0.15)", border: "1px solid rgba(59, 130, 246, 0.4)", color: "#e2e8f0" }}
              >
                🔍 Optimize SEO &amp; Keywords
              </button>
              <button
                type="button"
                onClick={() => handleAiAction("fact_check")}
                disabled={aiLoading}
                className="btn btn-secondary"
                style={{ fontSize: "12px", padding: "6px 12px", background: "rgba(245, 158, 11, 0.15)", border: "1px solid rgba(245, 158, 11, 0.4)", color: "#e2e8f0" }}
              >
                🛡️ Statutory Fact Check
              </button>
            </div>

            {aiNotice && (
              <div style={{
                fontSize: "12px",
                padding: "8px 12px",
                borderRadius: "6px",
                background: "rgba(15, 23, 42, 0.8)",
                border: "1px solid rgba(139, 92, 246, 0.4)",
                color: "#cbd5e1"
              }}>
                {aiNotice}
              </div>
            )}
          </div>

          {/* Article Info Card */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700 }}>Question & Article Content</h3>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Question / Article Title *</label>
              <input
                type="text"
                value={post.title}
                onChange={(e) => handleFieldChange("title", e.target.value)}
                className="input-field"
                style={{ fontSize: "16px", fontWeight: 600 }}
                placeholder="e.g. Will Section 45 protect my claim after 3 years?"
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "14px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>URL Slug (SEO Permalinks)</label>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>/articles/</span>
                  <input
                    type="text"
                    value={post.slug}
                    disabled={!isNew}
                    onChange={(e) => handleFieldChange("slug", e.target.value)}
                    className="input-field"
                    style={{ fontFamily: "monospace" }}
                  />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Audited Sector</label>
                <select
                  value={post.sector}
                  onChange={(e) => handleFieldChange("sector", e.target.value)}
                  className="input-field"
                >
                  <option value="insurance">Insurance</option>
                  <option value="real-estate">Real Estate</option>
                  <option value="healthcare">Healthcare</option>
                  <option value="banking">Banking</option>
                  <option value="investments">Investments</option>
                </select>
              </div>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Direct Quick Answer (Featured at the top of the article)</label>
              <textarea
                rows={2}
                value={post.directAnswer || ""}
                onChange={(e) => handleFieldChange("directAnswer", e.target.value)}
                className="input-field"
                placeholder="Provide a concise 1-2 sentence direct answer for visitors & featured snippets..."
                style={{ fontFamily: "inherit" }}
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Executive Summary / Lead Paragraph (Italic highlight below Key Takeaway & on Blog Cards)</label>
              <textarea
                rows={2}
                value={post.summary || ""}
                onChange={(e) => handleFieldChange("summary", e.target.value)}
                className="input-field"
                placeholder="Provide an executive summary / lead paragraph or leave blank..."
                style={{ fontFamily: "inherit" }}
              />
              <small style={{ color: "var(--text-muted)", fontSize: "11px" }}>
                Renders directly under the Direct Statutory Key Takeaway card with the orange accent border.
              </small>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Full In-Depth Content & Analysis (HTML supported) *</label>
              <textarea
                rows={18}
                value={post.body}
                onChange={(e) => handleFieldChange("body", e.target.value)}
                className="input-field"
                placeholder="<p>Detailed technical breakdown, specifications, and regulatory analysis...</p>"
                style={{
                  fontFamily: "monospace",
                  lineHeight: "1.6",
                  fontSize: "13px",
                  resize: "vertical",
                }}
              />
              <small>
                HTML tags like &lt;p&gt;, &lt;h2&gt;, &lt;ul&gt;, &lt;li&gt;, &lt;table&gt;, &lt;strong&gt; are fully supported.
              </small>
            </div>
          </div>

          {/* FAQ Repeater (Schema.org FAQPage) */}
          <div className="card">
            <div className="card-header">
              <div>
                <h3 style={{ fontSize: "15px", fontWeight: 700 }}>Interactive FAQs (Schema.org FAQPage)</h3>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>
                  These questions are rendered as accordions and automatically injected into Google FAQPage JSON-LD.
                </p>
              </div>
              <button className="btn btn-secondary btn-sm" onClick={addFaq}>
                <Plus size={13} /> Add Question
              </button>
            </div>
            <div>
              {(post.faqData || []).map((faq, idx) => (
                <div key={idx} className="faq-repeater-item">
                  <button
                    type="button"
                    className="faq-remove-btn"
                    onClick={() => removeFaq(idx)}
                    title="Remove FAQ"
                  >
                    ✕
                  </button>
                  <div className="form-group" style={{ marginBottom: "8px" }}>
                    <label style={{ fontWeight: 600, fontSize: "12px" }}>Question</label>
                    <input
                      type="text"
                      className="input-field"
                      value={faq.q || (faq as any).question || ""}
                      onChange={(e) => updateFaq(idx, "q", e.target.value)}
                      placeholder="e.g. Can insurers reject a claim after 3 years?"
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label style={{ fontWeight: 600, fontSize: "12px" }}>Answer</label>
                    <textarea
                      className="input-field"
                      rows={2}
                      value={faq.a || (faq as any).answer || ""}
                      onChange={(e) => updateFaq(idx, "a", e.target.value)}
                      placeholder="Provide a clear, concise answer..."
                      style={{ fontFamily: "inherit" }}
                    />
                  </div>
                </div>
              ))}
              {(!post.faqData || post.faqData.length === 0) && (
                <p style={{ fontSize: "13px", color: "var(--text-muted)", textAlign: "center", padding: "20px" }}>
                  No FAQs added yet. Click "+ Add Question" to create Schema.org FAQ entries.
                </p>
              )}
            </div>
          </div>

          {/* SEO & SERP Meta Box */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <h3 style={{ fontSize: "15px", fontWeight: 700 }}>Google Search Snippet Preview</h3>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>SEO Meta Title (recommended 50-60 chars)</label>
              <input
                type="text"
                value={post.seo.title}
                onChange={(e) => handleSeoChange("title", e.target.value)}
                className="input-field"
                placeholder="Will iPhone 17 Support 120Hz? Complete Analysis"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>SEO Meta Description (recommended 140-160 chars)</label>
              <textarea
                rows={2}
                value={post.seo.description}
                onChange={(e) => handleSeoChange("description", e.target.value)}
                className="input-field"
                placeholder="Discover verified details regarding 120Hz display tech..."
                style={{ fontFamily: "inherit" }}
              />
            </div>

            {/* Live SERP Preview */}
            <div className="serp-preview">
              <div className="serp-url">
                trustvalue.ai/articles/{post.slug || "sample-slug"}
              </div>
              <div className="serp-title">
                {post.seo.title || post.title || "Article Title Preview"}
              </div>
              <div className="serp-desc">
                {post.seo.description || "Detailed answers and analysis from TrustValue research..."}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Publishing & Options Column */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {/* Publishing Options Card */}
          <div className="card" style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 style={{ fontSize: "15px", fontWeight: 700, margin: 0 }}>Publishing Options</h3>
              {post.status === "published" ? (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#10b981",
                  background: "rgba(16, 185, 129, 0.12)",
                  border: "1px solid rgba(16, 185, 129, 0.3)",
                  padding: "3px 8px",
                  borderRadius: "9999px",
                }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#10b981" }} />
                  LIVE
                </span>
              ) : (
                <span style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "5px",
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "#f59e0b",
                  background: "rgba(245, 158, 11, 0.12)",
                  border: "1px solid rgba(245, 158, 11, 0.3)",
                  padding: "3px 8px",
                  borderRadius: "9999px",
                }}>
                  <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "#f59e0b" }} />
                  {post.status === "draft" ? "DRAFT" : post.status.toUpperCase()}
                </span>
              )}
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Status</label>
              <select
                value={post.status}
                onChange={(e) => handleFieldChange("status", e.target.value)}
                className="input-field"
              >
                <option value="published">Published (Live + Cached)</option>
                <option value="scheduled">Scheduled (Automated Drip Queue)</option>
                <option value="draft">Draft (Hidden)</option>
                <option value="in_review">In Review</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Publish Date & Time</label>
              <input
                type="text"
                value={post.publishedAt || ""}
                onChange={(e) => handleFieldChange("publishedAt", e.target.value)}
                className="input-field"
                placeholder="YYYY-MM-DD HH:MM:SS"
              />
              <small>
                For scheduled posts, this is when the article will automatically go live and ping Google Search Console.
              </small>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Topic Category</label>
              <select
                value={post.categoryId || ""}
                onChange={(e) => handleFieldChange("categoryId", e.target.value)}
                className="input-field"
              >
                <option value="">-- Select Category --</option>
                {DEMO_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label>Featured Image URL (WebP)</label>
              <input
                type="text"
                value={post.featuredImage || ""}
                onChange={(e) => handleFieldChange("featuredImage", e.target.value)}
                className="input-field"
                placeholder="https://.../image.webp"
              />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px" }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Author Attribution</label>
                <input
                  type="text"
                  value={post.author}
                  onChange={(e) => handleFieldChange("author", e.target.value)}
                  className="input-field"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Focus Keyword</label>
                <input
                  type="text"
                  value={post.seo.focusKeyword || ""}
                  onChange={(e) => handleSeoChange("focusKeyword", e.target.value)}
                  placeholder="e.g. Section 45"
                  className="input-field"
                />
              </div>
            </div>

            <hr style={{ border: "none", borderTop: "1px solid var(--border-subtle)", margin: "8px 0" }} />

            {/* Dynamic Publishing & Edit Actions */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {post.status === "published" ? (
                <>
                  {/* Save/Update Button */}
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{
                      width: "100%",
                      padding: "12px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                    }}
                    onClick={() => handleSave("published")}
                    disabled={isSaving}
                  >
                    {isSaving ? <>⏳ Updating...</> : <><Save size={15} /> Save &amp; Update Changes</>}
                  </button>

                  {/* Unpublish Button */}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      background: "rgba(245, 158, 11, 0.12)",
                      border: "1px solid rgba(245, 158, 11, 0.35)",
                      color: "#fbbf24",
                    }}
                    onClick={() => handleSave("draft")}
                    disabled={isSaving}
                  >
                    <EyeOff size={15} /> Unpublish (Move to Draft)
                  </button>

                  {/* View Live Article Link */}
                  {!isNew && (
                    <a
                      href={`${FRONTEND_URL}/blog/${post.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-secondary"
                      style={{
                        width: "100%",
                        padding: "9px",
                        fontSize: "12px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "6px",
                        color: "#94a3b8",
                      }}
                    >
                      <ExternalLink size={13} /> View Live on Frontend
                    </a>
                  )}
                </>
              ) : (
                <>
                  {/* Publish Live Button */}
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{
                      width: "100%",
                      padding: "12px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                      background: "#10b981",
                      borderColor: "#059669",
                      color: "#ffffff",
                    }}
                    onClick={() => handleSave("published")}
                    disabled={isSaving}
                  >
                    {isSaving ? <>⏳ Publishing...</> : <><Globe size={15} /> Publish Live</>}
                  </button>

                  {/* Save Draft Button */}
                  <button
                    type="button"
                    className="btn btn-secondary"
                    style={{
                      width: "100%",
                      padding: "10px",
                      fontWeight: 600,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: "8px",
                    }}
                    onClick={() => handleSave("draft")}
                    disabled={isSaving}
                  >
                    <Save size={15} /> Save Draft
                  </button>
                </>
              )}

              {/* Delete Button */}
              {!isNew && (
                <button
                  type="button"
                  onClick={handleDelete}
                  className="btn btn-outline-danger"
                  style={{
                    width: "100%",
                    padding: "10px",
                    fontWeight: 600,
                    marginTop: "4px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "8px",
                  }}
                >
                  <Trash2 size={14} /> Delete This Article
                </button>
              )}
            </div>
          </div>

          {/* SERP Inspector */}
          <SeoInspector
            metadata={post.seo}
            slug={`blog/${post.slug}`}
            bodyText={post.body}
          />

          {/* Related Articles Picker */}
          <div className="card">
            <div className="card-header">
              <h3 style={{ fontSize: "15px", fontWeight: 700 }}>
                <Link2 size={15} /> Internal Linking (Related Q&As)
              </h3>
            </div>
            <p style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "12px" }}>
              Select 3–5 related questions to link at the bottom and sidebar:
            </p>
            <div className="related-picker">
              {DEMO_RELATED_ARTICLES.filter((a) => a.slug !== post.slug).map((article) => (
                <label key={article.slug}>
                  <input
                    type="checkbox"
                    checked={(post.relatedSlugs || []).includes(article.slug)}
                    onChange={() => toggleRelated(article.slug)}
                    style={{ marginTop: "2px" }}
                  />
                  <span style={{ fontSize: "13px" }}>{article.title}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
