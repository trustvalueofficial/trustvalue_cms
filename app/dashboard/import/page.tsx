import { DirectImportClient } from "./DirectImportClient";
import { listSectors, listProviders } from "../../../lib/backend-cms";

export const metadata = {
  title: "Direct Excel / CSV Import Hub — TrustValue CMS",
};

export default async function DirectImportPage() {
  const [rawSectors, rawProviders] = await Promise.all([listSectors(), listProviders()]);
  const sectors = rawSectors.map((s) => ({ slug: s.slug, name: s.name }));
  const providers = rawProviders.map((p) => ({ slug: p.slug, name: p.name }));

  return <DirectImportClient availableSectors={sectors} availableProviders={providers} />;
}

