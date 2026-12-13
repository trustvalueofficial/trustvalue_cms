import { getProviderBySlug, listSectors, listOfferings } from "../../../../lib/backend-cms";
import { ProviderEditorClient } from "./ProviderEditorClient";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ sector?: string; highlightMissing?: string; missing?: string }>;
};

export const metadata = {
  title: "Brand Profile Editor — TrustValue CMS",
};

export default async function ProviderEditorPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const highlightMissing = sp.highlightMissing === "true";
  const missingKeys = sp.missing ? sp.missing.split(",") : [];
  const targetSector = sp.sector;

  const [initialProvider, rawSectors, allOfferings] = await Promise.all([
    slug === "new" ? Promise.resolve(null) : getProviderBySlug(slug),
    listSectors(),
    listOfferings(),
  ]);
  const sectors = rawSectors.map((s) => ({ slug: s.slug, name: s.name, icon: s.icon }));
  const linkedOfferings = slug === "new" ? [] : allOfferings.filter((o) => o.provider === slug);

  return (
    <ProviderEditorClient
      initialProvider={initialProvider}
      slug={slug}
      targetSector={targetSector}
      availableSectors={sectors}
      linkedOfferings={linkedOfferings}
      highlightMissing={highlightMissing}
      missingKeys={missingKeys}
    />
  );
}

