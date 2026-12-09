import { getBlogPageContent } from "../../../../lib/backend-cms";
import { BlogPageEditorClient } from "./BlogPageEditorClient";

export const metadata = {
  title: "2. Blog Page — Static Content — TrustValue CMS",
};

export default async function StaticBlogPage() {
  const content = await getBlogPageContent();
  return <BlogPageEditorClient initialContent={content} />;
}
