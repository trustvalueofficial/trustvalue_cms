import { listBlogCategories } from "../../../../lib/storage";
import { CategoriesClient } from "./CategoriesClient";

export const metadata = {
  title: "Blog Categories — TrustValue CMS",
};

export default function CategoriesPage() {
  const categories = listBlogCategories();
  return <CategoriesClient initialCategories={categories} />;
}
