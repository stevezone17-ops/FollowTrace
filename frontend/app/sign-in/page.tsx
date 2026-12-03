import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function SignInPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <Card className="w-full max-w-md">
          <CardHeader>
            <Badge variant="accent" className="w-fit mb-2">
              Phase 2 Planned Feature
            </Badge>
            <CardTitle className="text-xl">Sign in to FollowTrace</CardTitle>
            <CardDescription>
              User authentication via Supabase is scheduled for Phase 2.
              FollowTrace will never ask for your Instagram password.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-lg border border-border bg-surface-elevated p-4 text-sm text-muted leading-relaxed">
              In Phase 1, you can explore the complete interactive analytics
              dashboard using fictional sample data on the landing page.
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                href="/#demo"
                className={cn(
                  buttonVariants({ variant: "primary", size: "md" }),
                  "flex-1 justify-center"
                )}
              >
                Explore Interactive Demo
              </Link>
              <Link
                href="/"
                className={cn(
                  buttonVariants({ variant: "outline", size: "md" }),
                  "flex-1 justify-center"
                )}
              >
                Back to Home
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
