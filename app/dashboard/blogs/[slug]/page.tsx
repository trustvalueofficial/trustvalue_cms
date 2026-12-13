import { getBlogBySlug } from "../../../../lib/backend-cms";
import { BlogEditorClient } from "./BlogEditorClient";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ highlightMissing?: string; missing?: string }>;
};

export default async function BlogEditorPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sParams = searchParams ? await searchParams : {};
  const highlightMissing = sParams.highlightMissing === "true";
  const missingKeys = sParams.missing ? sParams.missing.split(",") : [];
  const initialPost = slug === "new" ? null : await getBlogBySlug(slug);

  return (
    <BlogEditorClient
      initialPost={initialPost}
      slug={slug}
      highlightMissing={highlightMissing}
      missingKeys={missingKeys}
    />
  );
}
