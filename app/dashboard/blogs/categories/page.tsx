import { listBlogCategories } from "../../../../lib/backend-cms";
import { CategoriesClient } from "./CategoriesClient";

export const metadata = {
  title: "Blog Categories — TrustValue CMS",
};

export default async function CategoriesPage() {
  const categories = await listBlogCategories();
  return <CategoriesClient initialCategories={categories} />;
}
