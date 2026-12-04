import Link from "next/link";
import { AuthenticatedNavbar } from "@/components/layout/authenticated-navbar";
import { Footer } from "@/components/layout/footer";
import { SecuritySettingsPanel } from "@/features/settings/security-settings-panel";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";

export const metadata = {
  title: "Account Security",
};

export default async function SecuritySettingsPage() {
  const { user } = await requireAuthenticatedUser("/settings/security");

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <AuthenticatedNavbar userEmail={user.email ?? "Authenticated User"} />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="text-xs font-medium text-muted hover:text-foreground"
          >
            ← Back to Dashboard
          </Link>
          <Link
            href="/settings/profile"
            className="text-xs font-medium text-accent hover:underline"
          >
            Profile Settings →
          </Link>
        </div>

        <SecuritySettingsPanel userEmail={user.email ?? ""} />
      </main>
      <Footer />
    </div>
  );
}
