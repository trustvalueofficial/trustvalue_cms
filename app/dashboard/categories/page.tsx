import { listSectorCategories, listSectors } from "../../../lib/backend-cms";
import SectorCategoriesClient from "./SectorCategoriesClient";

type Props = {
  searchParams?: Promise<{ search?: string; highlightMissing?: string; missing?: string }>;
};

export const metadata = {
  title: "Sector Categories Taxonomy — TrustValue CMS",
};

export default async function CategoriesPage({ searchParams }: Props) {
  const sp = searchParams ? await searchParams : {};
  const initialSearch = sp.search || "";
  const highlightMissing = sp.highlightMissing === "true";
  const missingKeys = sp.missing ? sp.missing.split(",") : [];

  const [categories, rawSectors] = await Promise.all([
    listSectorCategories(),
    listSectors(),
  ]);
  const sectors = rawSectors.map((s) => ({
    slug: s.slug,
    name: s.name,
    categories: (s.categories || []).map((c) => ({ slug: c.slug, name: c.name })),
  }));

  return (
    <SectorCategoriesClient
      initialCategories={categories}
      availableSectors={sectors}
      initialSearch={initialSearch}
      highlightMissing={highlightMissing}
      missingKeys={missingKeys}
    />
  );
}
