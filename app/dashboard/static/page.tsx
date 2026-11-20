import { redirect } from "next/navigation";

export default function StaticContentIndexPage() {
  redirect("/dashboard/static/home");
}
