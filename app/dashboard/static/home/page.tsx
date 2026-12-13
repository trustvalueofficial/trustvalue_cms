import { getHomePageContent } from "../../../../lib/backend-cms";
import { HomePageEditorClient } from "./HomePageEditorClient";

export const metadata = {
  title: "1. Home Page — Static Content — TrustValue CMS",
};

export default async function StaticHomePage() {
  const content = await getHomePageContent();
  return <HomePageEditorClient initialContent={content} />;
}
