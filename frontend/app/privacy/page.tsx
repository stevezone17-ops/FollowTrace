import Link from "next/link";
import { Navbar } from "@/components/layout/navbar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const metadata = {
  title: "Privacy Policy (Draft)",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main className="flex-1 mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <Badge variant="warning" className="mb-4">
          Draft Policy · Requires Legal Review Before Production Launch
        </Badge>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">
          FollowTrace Privacy Policy
        </h1>
        <p className="mt-2 text-sm font-mono text-muted">
          Phase 1 Preliminary Architecture Notice
        </p>

        <div className="mt-8 space-y-6 text-sm text-muted leading-relaxed">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              1. Information We Do Not Collect
            </h2>
            <p>
              FollowTrace does not collect, request, or store your Instagram
              password, session cookies, or direct Instagram login credentials.
              We do not perform automated scraping of Instagram profiles.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              2. User-Controlled Data Exports
            </h2>
            <p>
              In Phase 1, the dashboard operates exclusively with fictional
              demonstration data. In future phases, analytics will be generated
              only from Instagram data export files (JSON/ZIP) that you
              voluntarily download from Instagram Accounts Center and upload.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. Data Retention &amp; Deletion
            </h2>
            <p>
              Uploaded snapshot data is intended to be retained only as long as
              necessary to provide historical comparison features to your
              account, with user-initiated deletion controls planned for Phase 2+.
            </p>
          </section>

          <section className="rounded-lg border border-border bg-surface-elevated p-4 text-xs">
            <strong className="text-foreground">Review Notice:</strong> This
            document is a Phase 1 product draft and does not constitute formal
            legal counsel or regulatory certification. Final retention
            schedules, jurisdiction disclosures, and subprocessors must be
            reviewed prior to public launch.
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
