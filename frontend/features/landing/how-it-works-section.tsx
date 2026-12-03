import { ArrowRight, Info } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Section, SectionHeader } from "@/components/ui/section";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Add your Instagram profile",
    description:
      "Create a profile label in FollowTrace to organize your snapshots. Entering a username alone never grants access to Instagram data—it simply organizes your uploads.",
  },
  {
    step: "02",
    title: "Request your data via Instagram Accounts Center",
    description:
      "Inside Instagram's official Accounts Center, request a download of your Followers and Following information in JSON format.",
  },
  {
    step: "03",
    title: "Import the downloaded Instagram data",
    description:
      "Upload the exported ZIP or JSON files directly to FollowTrace. You stay in control of what you share, with no Instagram login required.",
  },
  {
    step: "04",
    title: "View your follower analytics",
    description:
      "Inspect mutual followers, accounts not following you back, and overall follower-to-following ratios from your first snapshot.",
  },
  {
    step: "05",
    title: "Upload updated data to detect changes over time",
    description:
      "Import a newer export later to compare snapshots side by side and surface new followers as well as accounts that are no longer present.",
  },
];

export function HowItWorksSection() {
  return (
    <Section id="how-it-works">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          eyebrow="How It Works"
          title="Five transparent steps. Zero password sharing."
          description="FollowTrace relies exclusively on official data exports requested by you through Instagram Accounts Center."
        />
        <Badge variant="muted" className="w-fit shrink-0">
          Workflow Preview · Phase 2+ Upload
        </Badge>
      </div>

      {/* 5-step horizontal/vertical workflow */}
      <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-5">
        {WORKFLOW_STEPS.map((item, idx) => (
          <div
            key={item.step}
            className="relative rounded-xl border border-border bg-surface p-5 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-semibold text-accent">
                  STEP {item.step}
                </span>
                {idx < WORKFLOW_STEPS.length - 1 && (
                  <ArrowRight className="hidden md:block h-3.5 w-3.5 text-border-strong" />
                )}
              </div>
              <h3 className="mt-3 text-sm font-semibold tracking-tight text-foreground leading-snug">
                {item.title}
              </h3>
              <p className="mt-2 text-xs text-muted leading-relaxed">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Explicit Conceptual Distinction Callout */}
      <div className="mt-8 rounded-xl border border-border bg-surface-elevated/60 p-6">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-accent shrink-0 mt-0.5" />
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-foreground">
              Understanding the difference: Non-mutuals vs. Possible Unfollowers
            </h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs font-mono uppercase tracking-wider text-muted">
                  1 Export Required
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  Accounts Not Following Back
                </p>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  Identified immediately from a single export by comparing your
                  current Following list against your current Followers list.
                </p>
              </div>
              <div className="rounded-lg border border-border bg-surface p-4">
                <p className="text-xs font-mono uppercase tracking-wider text-accent">
                  2+ Exports Required
                </p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  Possible Unfollowers
                </p>
                <p className="mt-1.5 text-xs text-muted leading-relaxed">
                  Accounts that appeared in an earlier follower export but are
                  absent in a newer export. Comparing two snapshots is required
                  because a single export only reflects your current state (an
                  absent account may have unfollowed, deactivated, or changed
                  handle).
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
