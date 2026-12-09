import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export default function GetStartedPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <Badge variant="accent" className="w-fit mb-2">
              Instagram exports
            </Badge>
            <CardTitle className="text-xl">Get started with FollowTrace</CardTitle>
            <CardDescription>
              Sign in to analyze the followers and following lists in your official export.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ol className="space-y-2.5 text-sm text-muted list-decimal list-inside">
              <li>Request your Followers &amp; Following JSON export from Instagram Accounts Center.</li>
              <li>Upload your export snapshot to FollowTrace (no Instagram password required).</li>
              <li>Explore mutuals and one-way relationships, then reset to clear the results.</li>
            </ol>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Link
                href="/dashboard"
                className={cn(
                  buttonVariants({ variant: "primary", size: "md" }),
                  "flex-1 justify-center"
                )}
              >
                Open Dashboard
              </Link>
              <Link
                href="/#how-it-works"
                className={cn(
                  buttonVariants({ variant: "outline", size: "md" }),
                  "flex-1 justify-center"
                )}
              >
                View Export Guide
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
