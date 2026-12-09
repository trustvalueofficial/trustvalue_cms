import { getOfferingBySlug, listSectors, listProviders } from "../../../../lib/backend-cms";
import { OfferingEditorClient } from "./OfferingEditorClient";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ sector?: string; highlightMissing?: string; missing?: string }>;
};

export const metadata = {
  title: "Plan / Product Offering Editor — TrustValue CMS",
};

export default async function OfferingEditorPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const sector = sp.sector;
  const highlightMissing = sp.highlightMissing === "true";
  const missingKeys = sp.missing ? sp.missing.split(",") : [];

  const [initialOffering, sectors, providers] = await Promise.all([
    slug === "new" ? Promise.resolve(null) : getOfferingBySlug(slug, sector),
    listSectors(),
    listProviders(),
  ]);

  return (
    <OfferingEditorClient
      initialOffering={initialOffering}
      slug={slug}
      defaultSector={sector || initialOffering?.sector || "insurance"}
      availableSectors={sectors}
      availableProviders={providers}
      highlightMissing={highlightMissing}
      missingKeys={missingKeys}
    />
  );
}

