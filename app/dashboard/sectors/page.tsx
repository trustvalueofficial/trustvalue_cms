import { listSectors, listProviders, listOfferings } from "../../../lib/backend-cms";
import { SectorsClient } from "./SectorsClient";

export const metadata = {
  title: "Sectors Taxonomy — TrustValue CMS",
};

export default async function SectorsPage() {
  const [sectors, providers, offerings] = await Promise.all([
    listSectors(),
    listProviders(),
    listOfferings(),
  ]);

  // Attach relational metrics to each sector
  const enrichedSectors = sectors.map((s) => {
    const sProviders = providers.filter((p) => p.sectors && s.slug in p.sectors);
    const sOfferings = offerings.filter((o) => o.sector === s.slug);
    const sCategoriesCount = (s.categories || []).length;

    return {
      ...s,
      providersCount: sProviders.length,
      offeringsCount: sOfferings.length,
      categoriesCount: sCategoriesCount,
    };
  });

  return <SectorsClient initialSectors={enrichedSectors} />;
}
