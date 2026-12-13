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
          Export processing and retention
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
              The authenticated dashboard analyzes the relationship files you choose to upload. The demonstration workspace uses fictional data.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-foreground">
              3. Data Retention &amp; Deletion
            </h2>
            <p>
              Temporary analysis processes files in memory for one request. Saving a snapshot requires explicit consent and retains the confirmed account handle, usernames, relationship dates and export metadata. Snapshot deletion removes its relationship records. Account deletion removes all owned snapshots. Raw archives are discarded.
            </p>
          </section>

          <section className="rounded-lg border border-border bg-surface-elevated p-4 text-xs">
            <strong className="text-foreground">Review Notice:</strong> This
            document is a product draft and does not constitute formal
            legal counsel or regulatory certification. Final retention
            schedules, jurisdiction disclosures, and subprocessors must be
            reviewed prior to public launch.
          </section>
          <section className="space-y-2"><h2 className="text-base font-semibold text-foreground">4. Workspaces, Reports and Privacy Controls</h2><p>Each Instagram workspace keeps an independent history. Workspace and all-analytics deletion require confirmation and recent password authentication. Downloaded reports remain on your device. The active database and provider backups have different deletion and retention behavior.</p><Link href="/data-policy" className="underline underline-offset-4">Read the Data Processing Notice, Retention Policy and Account Deletion Guide</Link></section>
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
