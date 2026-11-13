import { getOfferingBySlug, listSectors, listProviders } from "../../../../lib/storage";
import { OfferingEditorClient } from "./OfferingEditorClient";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams?: Promise<{ sector?: string }>;
};

export const metadata = {
  title: "Plan / Product Offering Editor — TrustValue CMS",
};

export default async function OfferingEditorPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = searchParams ? await searchParams : {};
  const sector = sp.sector;

  const initialOffering = slug === "new" ? null : getOfferingBySlug(slug, sector);
  const sectors = listSectors();
  const providers = listProviders();

  return (
    <OfferingEditorClient
      initialOffering={initialOffering}
      slug={slug}
      defaultSector={sector || initialOffering?.sector || "insurance"}
      availableSectors={sectors}
      availableProviders={providers}
    />
  );
}

