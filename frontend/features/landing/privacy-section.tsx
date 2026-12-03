import Link from "next/link";
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  FileCheck2,
  LockKeyhole,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Section, SectionHeader } from "@/components/ui/section";
import { cn } from "@/lib/utils";

const PRIVACY_PRINCIPLES = [
  {
    icon: LockKeyhole,
    title: "No Instagram password collection",
    description:
      "FollowTrace never asks for, stores, or processes your Instagram username/password credentials.",
  },
  {
    icon: Ban,
    title: "No unauthorized scraping or access",
    description:
      "We do not run headless browsers, private API scrapers, or automated bots against your Instagram account.",
  },
  {
    icon: FileCheck2,
    title: "User-controlled data imports",
    description:
      "Analytics are generated strictly from official JSON/ZIP exports that you download and choose to upload.",
  },
  {
    icon: CheckCircle2,
    title: "No automated following or unfollowing",
    description:
      "FollowTrace is a read-only analytics workspace. It never performs actions on your behalf.",
  },
  {
    icon: AlertCircle,
    title: "Transparent data retention",
    description:
      "Uploaded snapshots are intended solely to power your historical comparisons, with clear retention boundaries.",
  },
  {
    icon: Trash2,
    title: "User-controlled deletion & secure processing",
    description:
      "Designed so you can remove uploaded snapshots and account records at any time, with scoped server-side processing.",
  },
];

export function PrivacySection() {
  return (
    <Section id="privacy">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
        {/* Left narrative column */}
        <div className="lg:col-span-5 space-y-5">
          <SectionHeader
            eyebrow="Privacy & Security"
            title="Built around your exports, never your credentials."
            description="Most follower trackers ask for your Instagram login and put your account at risk. FollowTrace takes a fundamentally different, export-first approach."
          />

          <div className="rounded-xl border border-border bg-surface-elevated/60 p-5 space-y-2.5">
            <Badge variant="muted">Platform Reality</Badge>
            <h3 className="text-sm font-semibold text-foreground">
              Why real-time automatic unfollower tracking isn&apos;t offered
            </h3>
            <p className="text-xs text-muted leading-relaxed">
              Instagram&apos;s official APIs do not provide third-party consumer
              apps with real-time follower list diffs or unfollow webhooks.
              Rather than bypassing platform rules with risky scraping,
              FollowTrace uses periodic user-initiated exports to give you
              accurate snapshot comparisons safely.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href="/privacy"
              className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
            >
              Read Privacy Policy Draft
            </Link>
            <Link
              href="/terms"
              className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}
            >
              Terms of Service Draft
            </Link>
          </div>
        </div>

        {/* Right 6-card grid */}
        <div className="lg:col-span-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PRIVACY_PRINCIPLES.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-xl border border-border bg-surface p-5"
              >
                <Icon className="h-4 w-4 text-accent" />
                <h3 className="mt-3 text-sm font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </Section>
  );
}
