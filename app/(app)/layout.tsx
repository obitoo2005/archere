import { redirect } from "next/navigation";
import { Topbar } from "@/components/topbar";
import { currentUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await currentUser();
  if (!user) redirect("/login");
  return (
    <div className="min-h-screen">
      <Topbar user={{ username: user.username, walletAddress: user.walletAddress }} />
      <main className="mx-auto max-w-6xl px-6 py-10 md:py-14">{children}</main>
    </div>
  );
}
