import { redirect } from "next/navigation";
import { Sidebar } from "../../components/Sidebar";
import { Header } from "../../components/Header";
import { getServerSessionUser } from "../../lib/backend-client";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getServerSessionUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <div className="cms-layout">
      <Sidebar sessionUser={user} />
      <div className="cms-main">
        <Header />
        <main className="cms-content">
          {children}
        </main>
      </div>
    </div>
  );
}
