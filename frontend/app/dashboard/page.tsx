import { Suspense } from "react";
import Link from "next/link";
import { ShieldCheck, UploadCloud, User } from "lucide-react";
import { AuthenticatedNavbar } from "@/components/layout/authenticated-navbar";
import { Footer } from "@/components/layout/footer";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
      <AuthenticatedNavbar userEmail={user.email ?? "Authenticated User"} />

      <main className="flex-1">
        <div className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="flex items-center gap-2">
                <Badge variant="success">Authenticated Session</Badge>
                <Badge variant="muted">Phase 2 Account Ready</Badge>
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

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <UploadCloud className="h-4 w-4 text-accent" />
                  Instagram Data Exports (Phase 3 Upcoming)
                </CardTitle>
                <Badge variant="muted">No Real Exports Uploaded Yet</Badge>
              </div>
              <CardDescription>
                Your account is authenticated and ready. Real Instagram ZIP/JSON
                export ingestion and historical snapshot storage will be enabled
                in Phase 3. Below is the interactive demonstration workspace
                using fictional sample data.
              </CardDescription>
            </CardHeader>
            <CardContent className="text-xs text-muted font-mono">
              User ID: {user.id}
            </CardContent>
          </Card>

          <BackendAuthStatusCard />
        </div>

        <DemoDashboard />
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
