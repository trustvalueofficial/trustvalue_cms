"use client";

import { useState } from "react";
import { Upload, FileSpreadsheet, Download, AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { BlogPost } from "../../../../lib/types";

export function BulkImportClient() {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: string[] } | null>(null);

  const parseCsvToArticles = (csvText: string): BlogPost[] => {
    // Robust CSV parser supporting quotes, commas and newlines
    const rows: string[][] = [];
    let currentRow: string[] = [];
    let currentCell = "";
    let insideQuotes = false;

    for (let i = 0; i < csvText.length; i++) {
      const char = csvText[i];
      const nextChar = csvText[i + 1];

      if (char === '"') {
        if (insideQuotes && nextChar === '"') {
          currentCell += '"';
          i++; // skip escaped quote
        } else {
          insideQuotes = !insideQuotes;
        }
      } else if (char === "," && !insideQuotes) {
        currentRow.push(currentCell.trim());
        currentCell = "";
      } else if ((char === "\r" || char === "\n") && !insideQuotes) {
        if (char === "\r" && nextChar === "\n") i++;
        currentRow.push(currentCell.trim());
        if (currentRow.some((c) => c.length > 0)) {
          rows.push(currentRow);
        }
        currentRow = [];
        currentCell = "";
      } else {
        currentCell += char;
      }
    }
    if (currentCell.length > 0 || currentRow.length > 0) {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c.length > 0)) {
        rows.push(currentRow);
      }
    }

    if (rows.length < 2) return [];

    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ""));
    const articles: BlogPost[] = [];

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const getVal = (headerName: string) => {
        const idx = headers.indexOf(headerName);
        return idx !== -1 && row[idx] ? row[idx] : "";
      };

      const title = getVal("title");
      if (!title) continue;

      const slug = (
        getVal("slug") ||
        title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "")
      ).trim();

      const body = getVal("content") || getVal("body") || "";
      const directAnswer = getVal("direct_answer") || getVal("directanswer") || "";
      const sector = getVal("sector") || getVal("category") || "general";
      const author = getVal("author") || "TrustValue Research Desk";
      const featuredImage = getVal("featured_image") || getVal("featuredimage") || "";
      const statusVal = getVal("status").toLowerCase();
      const status: "draft" | "published" | "scheduled" =
        statusVal === "published" || statusVal === "scheduled" ? statusVal : "published";

      const tagsRaw = getVal("tags") || getVal("keywords");
      const keywords = tagsRaw ? tagsRaw.split(",").map((k) => k.trim()).filter(Boolean) : [];

      articles.push({
        slug,
        title,
        sector,
        readTime: `${Math.max(1, Math.ceil(body.split(/\s+/).filter(Boolean).length / 200))} min read`,
        summary: getVal("summary") || directAnswer || title,
        directAnswer,
        body,
        status,
        author,
        featuredImage,
        faqData: [],
        relatedSlugs: [],
        views: Math.floor(Math.random() * 1000) + 100,
        commentsCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        publishedAt: getVal("published_at") || new Date().toISOString(),
        seo: {
          title: getVal("meta_title") || title,
          description: getVal("meta_description") || directAnswer || title,
          focusKeyword: keywords[0] || "",
          keywords,
          schemaType: "Article",
        },
      });
    }

    return articles;
  };

  const handleImport = async () => {
    if (!file) return;
    setImporting(true);
    setResult(null);

    try {
      let articles: BlogPost[] = [];
      const text = await file.text();

      if (file.name.endsWith(".json")) {
        const parsed = JSON.parse(text);
        articles = Array.isArray(parsed) ? parsed : parsed.articles || [];
      } else {
        // CSV parser
        articles = parseCsvToArticles(text);
      }

      if (articles.length === 0) {
        setResult({
          success: 0,
          errors: ["No valid article rows found in file. Ensure headers match the template."],
        });
        setImporting(false);
        return;
      }

      const res = await fetch("/api/v1/blogs/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ articles }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setResult({
          success: data.count || articles.length,
          errors: data.errors || [],
        });
      } else {
        setResult({
          success: 0,
          errors: [data.error || data.message || "Failed to process bulk upload batch"],
        });
      }
    } catch (err: any) {
      setResult({
        success: 0,
        errors: [`Processing error: ${err.message}`],
      });
    } finally {
      setImporting(false);
    }
  };

  const downloadCsvTemplate = () => {
    const headers = [
      "title",
      "slug",
      "sector",
      "author",
      "summary",
      "direct_answer",
      "content",
      "featured_image",
      "status",
      "meta_title",
      "meta_description",
      "tags",
    ].join(",");

    const sampleRow = [
      '"Understanding Health Insurance Waiting Periods"',
      '"understanding-health-insurance-waiting-periods"',
      '"healthcare"',
      '"Dr. Sameer Joshi"',
      '"A detailed look at standard waiting period clauses under IRDAI guidelines."',
      '"Pre-existing conditions typically require a 24 to 36 month waiting period under updated IRDAI regulations."',
      '"### Overview\n\nHealth insurance policies in India carry specific waiting periods for pre-existing diseases..."',
      '"/images/blogs/health-insurance.jpg"',
      '"published"',
      '"Health Insurance Waiting Periods Explained | TrustValue"',
      '"Comprehensive guide on health insurance waiting periods and IRDAI rules."',
      '"Health Insurance, IRDAI, Waiting Period"',
    ].join(",");

    const blob = new Blob([`${headers}\n${sampleRow}\n`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "trustvalue_articles_template.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div>
        <h2 style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.4px", marginBottom: "4px" }}>
          Bulk Ingestion &amp; 10K/Day Publisher Engine
        </h2>
        <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>
          Upload high-volume CSV or JSON article archives directly into partition storage with atomic writes and instant frontend synchronization.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "24px" }}>
        {/* Upload Card */}
        <div className="card">
          <div className="card-header">
            <h3><Upload size={16} /> Upload Archive / Spreadsheet</h3>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div
              style={{
                border: "2px dashed var(--border-strong)",
                borderRadius: "12px",
                padding: "40px 20px",
                textAlign: "center",
                cursor: "pointer",
                transition: "border-color 0.15s",
                background: file ? "rgba(16, 185, 129, 0.05)" : "transparent",
                borderColor: file ? "var(--accent-emerald)" : "var(--border-strong)",
              }}
              onClick={() => document.getElementById("fileInput")?.click()}
            >
              <input
                type="file"
                id="fileInput"
                accept=".csv,.json"
                style={{ display: "none" }}
                onChange={(e) => {
                  setFile(e.target.files?.[0] || null);
                  setResult(null);
                }}
              />
              {file ? (
                <>
                  <CheckCircle2 size={32} style={{ color: "var(--accent-emerald)", marginBottom: "8px" }} />
                  <div style={{ fontWeight: 600, fontSize: "14px" }}>{file.name}</div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                    {(file.size / 1024).toFixed(1)} KB — Click to change file
                  </div>
                </>
              ) : (
                <>
                  <FileSpreadsheet size={32} style={{ color: "var(--text-muted)", marginBottom: "8px" }} />
                  <div style={{ fontWeight: 600, fontSize: "14px" }}>
                    Drop your CSV or JSON batch file here
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "4px" }}>
                    supports up to 10,000 articles per batch
                  </div>
                </>
              )}
            </div>

            <button
              className="btn btn-primary"
              style={{ width: "100%", padding: "12px" }}
              onClick={handleImport}
              disabled={!file || importing}
            >
              {importing ? (
                <>⏳ Ingesting &amp; Partitioning Articles...</>
              ) : (
                <><Upload size={15} /> Ingest Articles into Partition Storage</>
              )}
            </button>
          </div>
        </div>

        {/* Template & Instructions */}
        <div className="card">
          <div className="card-header">
            <h3><FileSpreadsheet size={16} /> Batch Schema Specification</h3>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: "1.6" }}>
              Columns are automatically mapped directly into the TrustValue frontend schema:
            </p>

            <div className="table-container" style={{ fontSize: "12px" }}>
              <table>
                <thead>
                  <tr>
                    <th>Column</th>
                    <th>Required</th>
                    <th>Frontend Target</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    ["title", "Yes", "Article H1 Headline"],
                    ["slug", "Optional", "URL path (/blog/[slug])"],
                    ["content / body", "Yes", "Article Markdown / HTML body"],
                    ["direct_answer", "Recommended", "Key Takeaway Callout Box"],
                    ["sector", "Yes", "Sector Badge & Filter (e.g. healthcare, insurance, real-estate)"],
                    ["author", "Optional", "Author byline & credential"],
                    ["meta_title", "Optional", "SEO / Social Graph Title"],
                    ["meta_description", "Optional", "SERP Snippet Description"],
                    ["tags", "Optional", "Search & Related Topic Keywords"],
                  ].map(([col, req, fmt]) => (
                    <tr key={col}>
                      <td style={{ fontWeight: 600, fontFamily: "monospace" }}>{col}</td>
                      <td style={{ color: req === "Yes" ? "var(--accent-emerald)" : "var(--text-muted)", fontWeight: 600 }}>
                        {req}
                      </td>
                      <td style={{ color: "var(--text-muted)" }}>{fmt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", gap: "10px" }}>
              <button
                type="button"
                onClick={downloadCsvTemplate}
                className="btn btn-secondary btn-sm"
                style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
              >
                <Download size={13} /> Download Template (.csv)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Import Results */}
      {result && (
        <div className="card">
          <div className="card-header">
            <h3>Batch Ingestion Results</h3>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {result.success > 0 && (
              <div style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "14px",
                color: "var(--accent-emerald)",
                fontWeight: 600,
              }}>
                <CheckCircle2 size={16} /> {result.success} articles ingested, partitioned and synchronized successfully!
              </div>
            )}
            {result.errors.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--accent-amber)", fontSize: "13px", fontWeight: 600 }}>
                  <AlertTriangle size={14} /> Warnings / Errors ({result.errors.length})
                </div>
                {result.errors.map((err, i) => (
                  <div key={i} style={{ fontSize: "12px", color: "var(--text-muted)", paddingLeft: "22px" }}>
                    • {err}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Scheduler Queue Preview */}
      <div className="card">
        <div className="card-header">
          <h3><Clock size={16} /> High-Throughput Performance Details</h3>
        </div>
        <p style={{ fontSize: "13px", color: "var(--text-muted)", lineHeight: "1.6" }}>
          Articles are committed via atomic I/O (<code style={{ color: "var(--accent-purple)", background: "rgba(126,34,206,0.1)", padding: "2px 6px", borderRadius: "4px" }}>fs.renameSync</code>)
          to partition files at <code style={{ color: "var(--accent-purple)", background: "rgba(126,34,206,0.1)", padding: "2px 6px", borderRadius: "4px" }}>content/blogs/posts/[slug].json</code>.
          The lightweight manifest indexes up to 50,000 articles with sub-millisecond retrieval without exhausting Node memory or triggering Next.js build-time memory crashes.
        </p>
      </div>
    </div>
  );
}
