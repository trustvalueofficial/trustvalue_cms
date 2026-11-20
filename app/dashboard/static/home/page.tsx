import { getHomePageContent } from "../../../../lib/storage";
import { HomePageEditorClient } from "./HomePageEditorClient";

export const metadata = {
  title: "1. Home Page — Static Content — TrustValue CMS",
};

export default function StaticHomePage() {
  const content = getHomePageContent();
  return <HomePageEditorClient initialContent={content} />;
}
