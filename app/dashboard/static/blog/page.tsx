import { getBlogPageContent } from "../../../../lib/storage";
import { BlogPageEditorClient } from "./BlogPageEditorClient";

export const metadata = {
  title: "2. Blog Page — Static Content — TrustValue CMS",
};

export default function StaticBlogPage() {
  const content = getBlogPageContent();
  return <BlogPageEditorClient initialContent={content} />;
}
