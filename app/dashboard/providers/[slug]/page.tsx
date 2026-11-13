import { getProviderBySlug, listSectors, listOfferings } from "../../../../lib/storage";
import { ProviderEditorClient } from "./ProviderEditorClient";

type Props = { params: Promise<{ slug: string }> };

export const metadata = {
  title: "Brand Profile Editor — TrustValue CMS",
};

export default async function ProviderEditorPage({ params }: Props) {
  const { slug } = await params;
  const initialProvider = slug === "new" ? null : getProviderBySlug(slug);
  const sectors = listSectors().map((s) => ({ slug: s.slug, name: s.name, icon: s.icon }));
  const allOfferings = listOfferings();
  const linkedOfferings = slug === "new" ? [] : allOfferings.filter((o) => o.provider === slug);

  return (
    <ProviderEditorClient
      initialProvider={initialProvider}
      slug={slug}
      availableSectors={sectors}
      linkedOfferings={linkedOfferings}
    />
  );
}

