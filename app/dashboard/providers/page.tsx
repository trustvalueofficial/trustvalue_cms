import { listProviders, listOfferings, listSectors } from "../../../lib/backend-cms";
import { ProvidersClient } from "./ProvidersClient";

export const metadata = {
  title: "Providers & Brands — TrustValue CMS",
};

export default async function ProvidersPage() {
  const [providers, offerings, rawSectors] = await Promise.all([
    listProviders(),
    listOfferings(),
    listSectors(),
  ]);
  const sectors = rawSectors.map((s) => ({ slug: s.slug, name: s.name }));

  // Attach offering count to each provider
  const enrichedProviders = providers.map((p) => {
    const pOfferings = offerings.filter((o) => o.provider === p.slug);
    return {
      ...p,
      offeringsCount: pOfferings.length,
      activeSectors: Object.keys(p.sectors || {}),
    };
  });

  return <ProvidersClient initialProviders={enrichedProviders} availableSectors={sectors} />;
}
