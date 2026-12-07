import { Suspense } from "react";
import Link from "next/link";
import { AuthenticatedNavbar } from "@/components/layout/authenticated-navbar";
import { Footer } from "@/components/layout/footer";
import { ProfileSettingsForm } from "@/features/settings/profile-settings-form";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Profile Settings",
};

async function ProfileSettingsContent() {
  const { user } = await requireAuthenticatedUser("/settings/profile");

  let initialDisplayName = "";
  try {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle();
    initialDisplayName =
      data?.display_name ??
      (typeof user.user_metadata?.display_name === "string"
        ? user.user_metadata.display_name
        : "");
  } catch {
    initialDisplayName = "";
  }

  const createdAtLabel = user.created_at
    ? new Date(user.created_at).toISOString().slice(0, 10)
    : "Unavailable";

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
            href="/settings/security"
            className="text-xs font-medium text-accent hover:underline"
          >
            Account Security →
          </Link>
        </div>

        <ProfileSettingsForm
          userId={user.id}
          email={user.email ?? ""}
          createdAt={createdAtLabel}
          initialDisplayName={initialDisplayName}
        />
      </main>
      <Footer />
    </div>
  );
}

export default function ProfileSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-sm text-muted">
          Loading profile settings...
        </div>
      }
    >
      <ProfileSettingsContent />
    </Suspense>
  );
}
