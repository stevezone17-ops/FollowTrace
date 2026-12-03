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
              Phase 1 Preview
            </Badge>
            <CardTitle className="text-xl">Get started with FollowTrace</CardTitle>
            <CardDescription>
              Account creation and Instagram data export uploads are coming in
              upcoming phases.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <ol className="space-y-2.5 text-sm text-muted list-decimal list-inside">
              <li>Request your Followers &amp; Following JSON export from Instagram Accounts Center.</li>
              <li>Upload your export snapshot to FollowTrace (no Instagram password required).</li>
              <li>Upload a second export later to compare snapshots and detect unfollowers.</li>
            </ol>
            <div className="flex flex-col gap-2 pt-2 sm:flex-row">
              <Link
                href="/#demo"
                className={cn(
                  buttonVariants({ variant: "primary", size: "md" }),
                  "flex-1 justify-center"
                )}
              >
                Try Interactive Demo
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
