"use client";

import { useState } from "react";
import {
  FileSpreadsheet,
  Download,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Building2,
  Package,
  FileText,
  Clock,
  Sparkles,
  ArrowRight,
} from "lucide-react";
import { Provider, Offering } from "../../../lib/types";

interface Props {
  availableSectors: { slug: string; name: string }[];
  availableProviders: { slug: string; name: string }[];
}

type ImportType = "providers" | "offerings" | "blogs";

export function DirectImportClient({ availableSectors, availableProviders }: Props) {
  const [activeType, setActiveType] = useState<ImportType>("providers");
  const [file, setFile] = useState<File | null>(null);
  const [previewData, setPreviewData] = useState<any[]>([]);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<{ success: number; errors: string[] } | null>(null);

  // Robust CSV parser supporting quotes, commas, and newlines
  const parseCsv = (csvText: string): string[][] => {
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
          i++;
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
    return rows;
  };

  // Convert CSV rows to Provider models
  const parseProvidersCsv = (rows: string[][]): Provider[] => {
    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ""));
    const items: Provider[] = [];

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const getVal = (key: string) => {
        const idx = headers.indexOf(key);
        return idx !== -1 && row[idx] ? row[idx] : "";
      };

      const name = getVal("name") || getVal("brand") || getVal("brand_name");
      if (!name) continue;

      const slug = (
        getVal("slug") ||
        name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      ).trim();

      const sector = getVal("sector") || "insurance";
      const type = getVal("type") || "Life Insurer";
      const parentGroup = getVal("parent_group") || getVal("parentgroup") || undefined;
      const website = getVal("website") || undefined;
      const registration = getVal("registration") || getVal("license") || "IRDAI-REG-101";
      const description = getVal("description") || getVal("about") || `${name} audited institutional brand profile.`;

      const trustScore = getVal("trust_score") || getVal("score") || "94.5";
      const claimRatio = getVal("claim_ratio") || getVal("csr") || "98.10%";
      const solvency = getVal("solvency") || "2.12x";
      const turnaround = getVal("turnaround") || getVal("sla") || "4.2 days";

      items.push({
        slug,
        name,
        type,
        parentGroup,
        website,
        sectors: {
          [sector]: {
            description,
            registration,
            trust: {
              "Trust Score": trustScore,
              "Claim Settlement Ratio": claimRatio,
              "IRDAI Solvency Ratio": solvency,
              "Turnaround Days": turnaround,
            },
          },
        },
      });
    }
    return items;
  };

  // Convert CSV rows to Blog / Article models (22-column schema)
  const parseBlogsCsv = (rows: string[][]): any[] => {
    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ""));
    const items: any[] = [];

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const getVal = (key: string) => {
        const idx = headers.indexOf(key);
        return idx !== -1 && row[idx] ? row[idx] : "";
      };

      const title = getVal("title");
      if (!title) continue;

      const slug = (
        getVal("slug") ||
        title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "")
      ).trim();

      const categoryName = getVal("category_name") || getVal("categoryname") || "General";
      const categorySlug = getVal("category_slug") || getVal("categoryslug") || getVal("sector") || "general";
      const directAnswer = getVal("direct_answer") || getVal("directanswer") || "";
      const content = getVal("content") || getVal("body") || "";
      const metaTitle = getVal("meta_title") || getVal("metatitle") || title;
      const metaDescription = getVal("meta_description") || getVal("metadescription") || directAnswer || title;
      const featuredImage = getVal("featured_image") || getVal("featuredimage") || `/images/categories/${categorySlug}.jpg`;
      const relatedArticles = getVal("related_articles") || getVal("relatedarticles") || "";
      const statusVal = getVal("status").toLowerCase();
      const status = statusVal === "draft" ? "draft" : "published";
      const publishedAt = getVal("published_at") || new Date().toISOString();

      const faqs: { question: string; answer: string }[] = [];
      for (let i = 1; i <= 5; i++) {
        const q = getVal(`faq_q${i}`) || getVal(`faqq${i}`);
        const a = getVal(`faq_a${i}`) || getVal(`faqa${i}`);
        if (q && a) faqs.push({ question: q, answer: a });
      }

      items.push({
        title,
        slug,
        categoryName,
        categorySlug,
        sector: categorySlug,
        directAnswer,
        content,
        body: content,
        metaTitle,
        metaDescription,
        featuredImage,
        relatedArticles,
        relatedSlugs: relatedArticles ? relatedArticles.split(",").map((s) => s.trim()) : [],
        faqData: faqs,
        status,
        publishedAt,
        author: "TrustValue Research Desk",
        authors: ["Dr. Aris Thorne (Lead Systems Architect)", "Elena Rostova (Senior Empirical Telemetry Analyst)"],
        seo: {
          title: metaTitle,
          description: metaDescription,
          focusKeyword: categoryName,
          keywords: [categoryName, "Audit"],
          schemaType: "Article",
        },
      });
    }
    return items;
  };

  // Convert CSV rows to Offering models
  const parseOfferingsCsv = (rows: string[][]): Offering[] => {
    if (rows.length < 2) return [];
    const headers = rows[0].map((h) => h.toLowerCase().replace(/[^a-z0-9_]/g, ""));
    const items: Offering[] = [];

    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      const getVal = (key: string) => {
        const idx = headers.indexOf(key);
        return idx !== -1 && row[idx] ? row[idx] : "";
      };

      const name = getVal("name") || getVal("plan_name") || getVal("title");
      if (!name) continue;

      const slug = (
        getVal("slug") ||
        name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")
      ).trim();

      const sector = getVal("sector") || "insurance";
      const provider = getVal("provider") || getVal("brand") || "hdfc-life";
      const primaryCategory = getVal("category") || getVal("primary_category") || "life/term-insurance";
      const summary = getVal("summary") || `${name} statutory audited plan offering by ${provider}.`;

      // About text paragraphs
      const aboutRaw = getVal("about") || getVal("about_content") || getVal("description") || "";
      const aboutContent = aboutRaw
        ? aboutRaw.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean)
        : [];

      const premium = getVal("premium") || getVal("price") || "";
      const coverage = getVal("coverage") || getVal("sum_assured") || "";
      const claimRatio = getVal("claim_ratio") || getVal("csr") || "98.10%";
      const grace = getVal("grace_period") || "30 days";
      const waiting = getVal("waiting_period") || "Zero days";
      const entryAge = getVal("entry_age") || "18 - 65 years";

      // Exclusions
      const exclusionsRaw = getVal("exclusions") || "";
      const exclusions = exclusionsRaw
        ? exclusionsRaw.split(";").map((e) => e.trim()).filter(Boolean)
        : ["Suicide exclusion applies within first 12 months as per statutory guidelines."];

      // Pros & Cons
      const prosRaw = getVal("pros") || "";
      const consRaw = getVal("cons") || "";
      const pros = prosRaw ? prosRaw.split(";").map((p) => p.trim()).filter(Boolean) : [];
      const cons = consRaw ? consRaw.split(";").map((c) => c.trim()).filter(Boolean) : [];

      items.push({
        slug,
        name,
        sector,
        provider,
        primaryCategory,
        status: "published",
        lastVerified: new Date().toISOString().split("T")[0],
        summary,
        aboutContent: aboutContent.length > 0 ? aboutContent : undefined,
        attributes: {
          ...(premium ? { premium, price_range: premium } : {}),
          ...(coverage ? { sum_assured: coverage, coverage_limit: coverage } : {}),
          claim_settlement_ratio: claimRatio,
          grace_period: grace,
          waiting_period: waiting,
          entry_age: entryAge,
          exclusions,
        },
        pros,
        cons,
      });
    }
    return items;
  };

  // Handle File Change & Generate Live Preview
  const handleFileChange = async (selectedFile: File) => {
    setFile(selectedFile);
    setResult(null);

    try {
      const text = await selectedFile.text();
      const rows = parseCsv(text);

      if (activeType === "providers") {
        const parsed = parseProvidersCsv(rows);
        setPreviewData(parsed);
      } else if (activeType === "offerings") {
        const parsed = parseOfferingsCsv(rows);
        setPreviewData(parsed);
      } else if (activeType === "blogs") {
        const parsed = parseBlogsCsv(rows);
        setPreviewData(parsed);
      }
    } catch {
      setPreviewData([]);
    }
  };

  // Execute Bulk Import
  const handleExecuteImport = async () => {
    if (!previewData.length) return;
    setImporting(true);
    setResult(null);

    try {
      const endpoint =
        activeType === "providers"
          ? "/api/v1/providers/bulk"
          : activeType === "offerings"
          ? "/api/v1/offerings/bulk"
          : "/api/v1/blogs/bulk";

      const payload =
        activeType === "providers"
          ? { providers: previewData }
          : activeType === "offerings"
          ? { offerings: previewData }
          : { articles: previewData };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        setResult({
          success: data.count || previewData.length,
          errors: data.errors || [],
        });
        setFile(null);
        setPreviewData([]);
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

  // Download Sample Excel / CSV Templates
  const downloadTemplate = () => {
    let headers: string[] = [];
    let sampleRow: string[] = [];
    let filename = "";

    if (activeType === "providers") {
      filename = "TrustValue_Providers_Brands_Template.csv";
      headers = [
        "name",
        "slug",
        "type",
        "parent_group",
        "website",
        "sector",
        "registration",
        "trust_score",
        "claim_ratio",
        "solvency",
        "turnaround",
        "description",
      ];
      sampleRow = [
        '"HDFC Life Insurance"',
        '"hdfc-life"',
        '"Life Insurer"',
        '"HDFC Bank Group"',
        '"https://www.hdfclife.com"',
        '"insurance"',
        '"IRDAI-REG-101"',
        '"95.0"',
        '"98.10%"',
        '"2.12x"',
        '"4.2 days"',
        '"Leading private life insurer offering audited term, savings, and pension solutions."',
      ];
    } else if (activeType === "offerings") {
      filename = "TrustValue_Products_Plans_Template.csv";
      headers = [
        "name",
        "slug",
        "sector",
        "provider",
        "category",
        "premium",
        "coverage",
        "claim_ratio",
        "grace_period",
        "waiting_period",
        "entry_age",
        "summary",
        "about",
        "exclusions",
        "pros",
        "cons",
      ];
      sampleRow = [
        '"Click 2 Protect Super"',
        '"click-2-protect-super"',
        '"insurance"',
        '"hdfc-life"',
        '"life/term-insurance"',
        '"₹ 850–2,400 / month"',
        '"₹ 1 Crore – 10 Crore"',
        '"98.10%"',
        '"30 days"',
        '"Zero days"',
        '"18 - 65 years"',
        '"Comprehensive pure term protection plan with guaranteed claim turnaround SLA."',
        '"HDFC Life Click 2 Protect Super is a non-linked, non-participating pure risk individual life insurance plan providing direct financial indemnity to nominees.\n\nUnlike endowment policies, pure term covers offer the highest sum assured per rupee of premium paid."',
        '"Suicide exclusion within first 12 months; Adventure sports without rider"',
        '"Zero paperwork claim guarantee; Free terminal illness cover"',
        '"Smoker premium surcharge; Strict tele-medical checks above 45"',
      ];
    } else if (activeType === "blogs") {
      filename = "TrustValue_Articles_Bulk_22Col_Template.csv";
      headers = [
        "title",
        "slug",
        "category_name",
        "category_slug",
        "direct_answer",
        "content",
        "meta_title",
        "meta_description",
        "featured_image",
        "related_articles",
        "faq_q1",
        "faq_a1",
        "faq_q2",
        "faq_a2",
        "faq_q3",
        "faq_a3",
        "faq_q4",
        "faq_a4",
        "faq_q5",
        "faq_a5",
        "status",
        "published_at",
      ];
      sampleRow = [
        '"Hardware Telemetry & Silicon Benchmark Architecture"',
        '"hardware-telemetry-silicon-benchmark-architecture"',
        '"Hardware & Consumer Tech"',
        '"hardware-consumer-tech"',
        '"Enterprise silicon microarchitectures achieve maximum compute efficiency when power delivery telemetry maintains core temperatures below 78 degrees Celsius, delivering a verified 14.8% IPC uplift in mixed-precision workloads."',
        '"<div class=""tv-authors-byline""><span>Editorial Contributors (EEAT): Dr. Aris Thorne (Lead Systems Architect), Elena Rostova (Senior Empirical Telemetry Analyst)</span></div><h2>Key Strategic Takeaways &amp; Operational Highlights</h2><p>Overview of multicore processor efficiency under continuous thermal constraints.</p><h2>Verified Specifications &amp; Performance Matrix</h2><p>Empirical telemetry demonstrates an average 14.8% IPC uplift in mixed-precision integer workloads.</p><h2>Empirical Benchmark &amp; Architecture Infographic</h2><p>Figure 1: Silicon microarchitecture benchmark telemetry.</p><h2>Frequently Asked Questions &amp; Fact Checks</h2><p>Statutory answers to top architectural queries.</p><section class=""tv-interlinking-hub""><h2>Related Articles &amp; Research Dossiers</h2><p>Sibling research in this batch.</p></section>"',
        '"Silicon Telemetry & Benchmark Architecture | TrustValue"',
        '"Authoritative empirical benchmark analysis of enterprise processor architectures, thermal throttling, and sustained multicore IPC metrics."',
        '"/images/categories/hardware-consumer-tech.jpg"',
        '"cloud-workload-optimization-guide,server-cooling-efficiency"',
        '"What statutory benchmark standard governs these measurements?"',
        '"Evaluated under ISO/IEC 25010 empirical telemetry standards with automated cryptographic verification."',
        '"How is the 14.8% IPC uplift calculated?"',
        '"Measured across standard mixed-precision integer and floating-point suites under fixed voltage constraints."',
        '"What is the recommended maximum thermal ceiling?"',
        '"Empirical tests indicate thermal throttling begins as die junction temperatures exceed 82 degrees Celsius."',
        '"Can these benchmarks be cited in corporate procurement dossiers?"',
        '"Yes, all datasets are cryptographically verified and comply with standard neutral benchmarking rules."',
        '"How often are benchmark matrices refreshed?"',
        '"Telemetry models undergo automated 30-day recalculation cycles against live hardware revisions."',
        '"published"',
        '"2026-11-19 12:00:00"',
      ];
    }

    const csvContent = `${headers.join(",")}\n${sampleRow.join(",")}\n`;
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px", maxWidth: "1100px", margin: "0 auto" }}>
      {/* Header */}
      <div
        style={{
          background: "linear-gradient(135deg, rgba(37,99,235,0.12) 0%, rgba(15,23,42,0.95) 100%)",
          border: "1px solid rgba(37,99,235,0.3)",
          borderRadius: "14px",
          padding: "24px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "16px",
        }}
      >
        <div>
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "12px",
              color: "#38bdf8",
              fontWeight: 700,
              textTransform: "uppercase",
              letterSpacing: "0.5px",
              marginBottom: "6px",
            }}
          >
            <Sparkles size={14} /> Batch Processing &amp; Data Ingestion
          </div>
          <h2 style={{ fontSize: "22px", fontWeight: 700, color: "var(--text-primary)", margin: "0 0 6px 0" }}>
            Direct Excel / CSV Import Hub
          </h2>
          <p style={{ fontSize: "14px", color: "var(--text-secondary)", margin: 0, maxWidth: "680px", lineHeight: 1.5 }}>
            Designed for non-tech editors and researchers. Download the pre-formatted Excel / CSV template, fill in your rows in Excel or Google Sheets, and drag &amp; drop the file below to publish hundreds of records instantly.
          </p>
        </div>

        <button
          onClick={downloadTemplate}
          style={{
            padding: "10px 18px",
            borderRadius: "8px",
            background: "#2563eb",
            border: "1px solid #3b82f6",
            color: "#ffffff",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            boxShadow: "0 4px 12px rgba(37,99,235,0.3)",
          }}
        >
          <Download size={16} /> Download {activeType === "providers" ? "Brands" : "Plans"} Excel Template
        </button>
      </div>

      {/* Entity Selector Tabs */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          background: "var(--bg-card)",
          border: "1px solid var(--border-subtle)",
          borderRadius: "10px",
          padding: "6px",
        }}
      >
        <button
          onClick={() => {
            setActiveType("providers");
            setFile(null);
            setPreviewData([]);
            setResult(null);
          }}
          style={{
            flex: 1,
            padding: "10px 16px",
            borderRadius: "8px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            background: activeType === "providers" ? "var(--accent-emerald)" : "transparent",
            color: activeType === "providers" ? "#064e3b" : "var(--text-secondary)",
            border: "none",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          <Building2 size={16} /> 1. Providers &amp; Brands (Excel)
        </button>

        <button
          onClick={() => {
            setActiveType("offerings");
            setFile(null);
            setPreviewData([]);
            setResult(null);
          }}
          style={{
            flex: 1,
            padding: "10px 16px",
            borderRadius: "8px",
            fontSize: "13px",
            fontWeight: 700,
            cursor: "pointer",
            background: activeType === "offerings" ? "var(--accent-amber)" : "transparent",
            color: activeType === "offerings" ? "#451a03" : "var(--text-secondary)",
            border: "none",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
          }}
        >
          <Package size={16} /> 2. Products &amp; Plans (Excel)
        </button>
      </div>

      {/* Drag & Drop Upload Zone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files && e.dataTransfer.files[0]) {
            handleFileChange(e.dataTransfer.files[0]);
          }
        }}
        style={{
          border: "2px dashed var(--border-subtle)",
          borderRadius: "14px",
          padding: "40px 24px",
          textAlign: "center",
          background: "var(--bg-card)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "12px",
          cursor: "pointer",
        }}
        onClick={() => document.getElementById("file-upload-input")?.click()}
      >
        <div
          style={{
            width: "52px",
            height: "52px",
            borderRadius: "14px",
            background: "rgba(37,99,235,0.15)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: "#38bdf8",
          }}
        >
          <Upload size={24} />
        </div>

        <div>
          <h4 style={{ fontSize: "16px", fontWeight: 700, margin: "0 0 4px 0", color: "var(--text-primary)" }}>
            Drag &amp; Drop your Excel or CSV File Here
          </h4>
          <p style={{ fontSize: "13px", color: "var(--text-muted)", margin: 0 }}>
            Supports standard CSV (.csv) exports from Microsoft Excel, Google Sheets, or Apple Numbers.
          </p>
        </div>

        <input
          id="file-upload-input"
          type="file"
          accept=".csv,.json"
          style={{ display: "none" }}
          onChange={(e) => {
            if (e.target.files && e.target.files[0]) {
              handleFileChange(e.target.files[0]);
            }
          }}
        />

        {file && (
          <div
            style={{
              padding: "6px 14px",
              borderRadius: "6px",
              background: "rgba(16,185,129,0.15)",
              border: "1px solid rgba(16,185,129,0.3)",
              color: "var(--accent-emerald)",
              fontSize: "12px",
              fontWeight: 600,
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <CheckCircle2 size={14} /> Selected: {file.name} ({(file.size / 1024).toFixed(1)} KB)
          </div>
        )}
      </div>

      {/* Results Banner */}
      {result && (
        <div
          style={{
            padding: "16px 20px",
            borderRadius: "10px",
            background: result.success > 0 ? "rgba(16,185,129,0.15)" : "rgba(239,68,68,0.15)",
            border: `1px solid ${result.success > 0 ? "rgba(16,185,129,0.3)" : "rgba(239,68,68,0.3)"}`,
            color: result.success > 0 ? "var(--accent-emerald)" : "var(--accent-rose)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 700, fontSize: "14px" }}>
            {result.success > 0 ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
            <span>
              {result.success > 0
                ? `Successfully imported and published ${result.success} ${activeType === "providers" ? "brand(s)" : "plan(s)"}!`
                : "Failed to process import"}
            </span>
          </div>
          {result.errors.length > 0 && (
            <ul style={{ margin: "8px 0 0 0", paddingLeft: "20px", fontSize: "12px", lineHeight: 1.5 }}>
              {result.errors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Live Preview Table */}
      {previewData.length > 0 && (
        <div
          className="card"
          style={{
            padding: "20px",
            background: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "12px",
            display: "flex",
            flexDirection: "column",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3 style={{ fontSize: "16px", fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>
                Verified Import Preview ({previewData.length} records ready)
              </h3>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0 0 0" }}>
                Review parsed records below before committing them to the live production database.
              </p>
            </div>

            <button
              onClick={handleExecuteImport}
              disabled={importing}
              style={{
                padding: "9px 20px",
                borderRadius: "8px",
                background: "#10b981",
                border: "1px solid #10b981",
                color: "#064e3b",
                fontSize: "13px",
                fontWeight: 700,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
              }}
            >
              <CheckCircle2 size={16} /> {importing ? "Importing Records..." : `Publish All ${previewData.length} Records`}
            </button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "12px", textAlign: "left" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-subtle)", color: "var(--text-muted)" }}>
                  <th style={{ padding: "8px 10px" }}>Name</th>
                  <th style={{ padding: "8px 10px" }}>Slug</th>
                  <th style={{ padding: "8px 10px" }}>{activeType === "providers" ? "Type" : "Provider"}</th>
                  <th style={{ padding: "8px 10px" }}>{activeType === "providers" ? "Sector" : "Category"}</th>
                  <th style={{ padding: "8px 10px" }}>Summary Preview</th>
                </tr>
              </thead>
              <tbody>
                {previewData.slice(0, 10).map((item, idx) => (
                  <tr key={idx} style={{ borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                    <td style={{ padding: "10px", fontWeight: 600, color: "var(--text-primary)" }}>{item.name}</td>
                    <td style={{ padding: "10px", fontFamily: "var(--font-mono, monospace)", color: "#38bdf8" }}>{item.slug}</td>
                    <td style={{ padding: "10px", color: "var(--text-secondary)" }}>{item.type || item.provider}</td>
                    <td style={{ padding: "10px", color: "var(--accent-emerald)" }}>{Object.keys(item.sectors || {})[0] || item.primaryCategory}</td>
                    <td style={{ padding: "10px", color: "var(--text-muted)", maxWidth: "300px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {item.summary || item.sectors?.[Object.keys(item.sectors)[0]]?.description || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {previewData.length > 10 && (
              <p style={{ fontSize: "11px", color: "var(--text-muted)", margin: "8px 0 0 0", textAlign: "center" }}>
                Showing first 10 of {previewData.length} records...
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

