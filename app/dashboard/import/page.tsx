import { DirectImportClient } from "./DirectImportClient";
import { listSectors, listProviders } from "../../../lib/storage";

export const metadata = {
  title: "Direct Excel / CSV Import Hub — TrustValue CMS",
};

export default function DirectImportPage() {
  const sectors = listSectors().map((s) => ({ slug: s.slug, name: s.name }));
  const providers = listProviders().map((p) => ({ slug: p.slug, name: p.name }));

  return <DirectImportClient availableSectors={sectors} availableProviders={providers} />;
}

