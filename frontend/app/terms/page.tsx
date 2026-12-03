import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Terms of Service (Draft)",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <Badge variant="warning" className="mb-4">
          Draft Terms · Requires Legal Review Before Production Launch
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          FollowTrace Terms of Service
        </h1>
        <p className="mt-2 text-sm font-mono text-muted">
          Phase 1 Preliminary Terms
        </p>

        <div className="mt-8 space-y-6 text-sm text-muted leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              1. Service Scope
            </h2>
            <p>
              FollowTrace is an independent analytics tool for reviewing
              user-exported Instagram follower and following records. FollowTrace
              is not affiliated with, endorsed by, or sponsored by Instagram or
              Meta Platforms, Inc.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              2. Permitted Use
            </h2>
            <p>
              You agree to upload only data exports belonging to accounts you
              are authorized to manage, and not to use FollowTrace for
              harassment, automated bulk actions, or unauthorized data
              collection.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. Accuracy &amp; Platform Limitations
            </h2>
            <p>
              Because Instagram APIs do not provide real-time unfollower feeds,
              snapshot comparisons identify accounts present in an earlier
              export and absent in a later export. An absence may reflect an
              unfollow, account deactivation, or username change.
            </p>
          </section>

          <section className="rounded-lg border border-border bg-surface-elevated p-4 text-xs">
            <strong className="text-foreground">Review Notice:</strong> These
            terms are a Phase 1 placeholder and require formal legal review
            before commercial operation.
          </section>
        </div>

        <div className="mt-10">
          <Link
            href="/"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            ← Back to FollowTrace
          </Link>
        </div>
      </main>
    </div>
  );
}
