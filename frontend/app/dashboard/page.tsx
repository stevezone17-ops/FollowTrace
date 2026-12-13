import { Suspense } from "react";
import Link from "next/link";
import { ShieldCheck, User } from "lucide-react";
import { AuthenticatedNavbar } from "@/components/layout/authenticated-navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { AccountWorkspace } from "@/features/workspaces/account-workspace";
import { BackendAuthStatusCard } from "@/features/dashboard/backend-auth-status-card";
import { DemoDashboard } from "@/features/demo/demo-dashboard";
import { requireAuthenticatedUser } from "@/lib/supabase/auth-guard";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  const { user } = await requireAuthenticatedUser("/dashboard");

  let displayName = "";
  try {
    const supabase = await createSupabaseServerClient();
    const { data: profile } = await supabase
      .from("profiles")
      .select("display_name")
      .eq("id", user.id)
      .maybeSingle();
    displayName = profile?.display_name ?? "";
  } catch {
    displayName = "";
  }

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <a href="#workspace-view" className="sr-only focus:not-sr-only focus:p-3 focus:text-sm">Skip to analytics</a>
      <AuthenticatedNavbar userEmail={user.email ?? "Authenticated User"} />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="success">Authenticated Session</Badge>
              </div>
              <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                {displayName
                  ? `Welcome back, ${displayName}`
                  : "Your FollowTrace Workspace"}
              </h1>
              <p className="mt-1 text-sm text-muted">
                Signed in as{" "}
                <span className="font-mono text-foreground">{user.email}</span>
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href="/settings/profile"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                <User className="h-3.5 w-3.5" />
                Profile Settings
              </Link>
              <Link
                href="/settings/security"
                className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                Account Security
              </Link>
            </div>
          </div>

          <AccountWorkspace />
          <BackendAuthStatusCard />
        </div>

        <details className="mx-auto max-w-6xl px-4 py-6"><summary className="cursor-pointer text-sm text-muted">View demonstration workspace · fictional data</summary><DemoDashboard /></details>
      </main>

      <Footer />
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-background text-sm text-muted">
          Loading workspace...
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
