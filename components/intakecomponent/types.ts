export type ContributorRole = "admin" | "user";

export type IntakeDecisionStatus = "waiting" | "taken" | "rejected";

export type IntakeAuthMode = "admin_blogs" | "workspace_passcode";

export interface MasterAgentFAQ {
  question: string;
  answer: string;
}

export interface MasterAgentBlog {
  id: string;
  slug: string;
  title: string;
  sector: string;
  categorySlug: string;
  summary: string;
  directAnswer: string;
  body: string;
  readTime: string;
  authorName: string;
  authorRole: ContributorRole;
  wordCount: number;
  createdAt: string;
  updatedAt: string;
  featuredImage?: string;
  faqData: MasterAgentFAQ[];
  seo: {
    title?: string;
    description?: string;
    focusKeyword?: string;
    keywords?: string[];
    schemaType?: "Article" | "WebPage" | "GovernmentService" | "FAQPage" | "Product";
  };
}

export interface ContributorSummary {
  userName: string;
  userRole: ContributorRole;
  blogCount: number;
}

export interface ImportedBlogRecord {
  slug: string;
  sector: string;
  title: string;
  status: "published" | "draft";
  importedAt: string;
}
