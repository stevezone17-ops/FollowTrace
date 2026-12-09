"use client";

import * as React from "react";
import { motion } from "framer-motion";
import {
  ArrowLeftRight,
  Download,
  GitCompare,
  Layers,
  TrendingUp,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Section, SectionHeader } from "@/components/ui/section";

export function FeaturesSection() {
  return (
    <Section id="features">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          eyebrow="Capabilities"
          title="Clarity over your follower graph, built on snapshots."
          description="Every metric in FollowTrace is derived from official Instagram data exports you control. Explore the interface below in demo mode today; live export processing arrives in upcoming phases."
        />
        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="success">Available in Demo</Badge>
          <Badge variant="muted">Export uploads available</Badge>
        </div>
      </div>

      {/* Bento Editorial Grid */}
      <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 1. Unfollower Detection (Wide card) */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-7 rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
                <UserMinus className="h-3.5 w-3.5 text-accent" />
                <span>Unfollower Detection</span>
              </div>
              <Badge variant="muted">Planned · 2+ Exports</Badge>
            </div>
            <h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
              Detect possible unfollowers between snapshots
            </h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              Compare any two uploaded follower exports to surface accounts that
              were present in an earlier snapshot and absent in the latest one.
            </p>
          </div>

          {/* Mini Diff UI Preview */}
          <div className="mt-6 rounded-lg border border-border bg-surface-elevated/60 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[11px] font-mono text-muted pb-1.5 border-b border-border/70">
              <span>SNAPSHOT DIFF · NOV 18 → DEC 02</span>
              <span>3 CHANGES</span>
            </div>
            {[
              { handle: "@daniel.k_photo", label: "Removed", tone: "danger" as const },
              { handle: "@studio.atelier", label: "Removed", tone: "danger" as const },
              { handle: "@claire.sketch", label: "Joined", tone: "success" as const },
            ].map((row) => (
              <div
                key={row.handle}
                className="flex items-center justify-between rounded-md bg-surface px-3 py-2 border border-border/60"
              >
                <span className="text-xs font-mono text-foreground">{row.handle}</span>
                <Badge variant={row.tone}>{row.label}</Badge>
              </div>
            ))}
          </div>
        </motion.div>

        {/* 2. Accounts Not Following Back */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="lg:col-span-5 rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
                <ArrowLeftRight className="h-3.5 w-3.5 text-accent" />
                <span>Non-Mutuals</span>
              </div>
              <Badge variant="muted">Planned · 1+ Export</Badge>
            </div>
            <h3 className="mt-3 text-lg font-semibold tracking-tight text-foreground">
              Accounts not following back
            </h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              Cross-reference your following list against your followers in a
              single export to spot one-way connections immediately.
            </p>
          </div>

          <div className="mt-6 rounded-lg border border-border bg-surface-elevated/60 p-3.5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-muted">One-way following</span>
              <span className="text-xs font-mono text-foreground">114 / 612</span>
            </div>
            <div className="mt-2 h-2 w-full rounded-full bg-border overflow-hidden flex">
              <div className="h-full bg-foreground w-[81.4%]" />
              <div className="h-full bg-accent w-[18.6%]" />
            </div>
            <div className="mt-2.5 flex items-center justify-between text-[11px] text-muted">
              <span>81.4% Mutual</span>
              <span className="text-accent font-medium">18.6% Not following back</span>
            </div>
          </div>
        </motion.div>

        {/* 3. New Follower Discovery + 4. Mutual Followers */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="lg:col-span-4 rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
                <UserPlus className="h-3.5 w-3.5 text-accent" />
                <span>New Followers</span>
              </div>
              <Badge variant="muted">Planned</Badge>
            </div>
            <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
              New follower discovery
            </h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              Highlight every new account that started following you between
              exports, with clear first-seen timestamps.
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between rounded-lg border border-border bg-surface-elevated/60 px-3.5 py-2.5 text-xs">
            <span className="font-mono text-foreground">+52 new</span>
            <span className="text-muted">Last 14-day window</span>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:col-span-4 rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
                <Users className="h-3.5 w-3.5 text-accent" />
                <span>Mutuals</span>
              </div>
              <Badge variant="muted">Planned</Badge>
            </div>
            <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
              Mutual followers
            </h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              Isolate reciprocal connections so you can see who genuinely shares
              your social circle.
            </p>
          </div>
          <div className="mt-5 flex items-center justify-between rounded-lg border border-border bg-surface-elevated/60 px-3.5 py-2.5 text-xs">
            <span className="font-mono text-foreground">498 mutuals</span>
            <span className="text-muted">Reciprocal ratio: 81.4%</span>
          </div>
        </motion.div>

        {/* 5. Follower Growth Analytics */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, delay: 0.12 }}
          className="lg:col-span-4 rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
                <TrendingUp className="h-3.5 w-3.5 text-accent" />
                <span>Growth Trends</span>
              </div>
              <Badge variant="muted">Planned</Badge>
            </div>
            <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
              Follower growth analytics
            </h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              Visualize net follower velocity, churn, and ratio stability across
              every snapshot you archive.
            </p>
          </div>
          {/* Minimal SVG sparkline */}
          <div className="mt-5 rounded-lg border border-border bg-surface-elevated/60 px-3.5 py-2.5">
            <svg viewBox="0 0 180 34" className="w-full h-8 overflow-visible" aria-hidden="true">
              <path
                d="M 2 28 L 32 24 L 62 25 L 92 18 L 122 14 L 152 10 L 178 4"
                fill="none"
                className="stroke-accent"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </motion.div>

        {/* 6. Historical Comparisons */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-4 rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
                <GitCompare className="h-3.5 w-3.5 text-accent" />
                <span>History</span>
              </div>
              <Badge variant="muted">Planned</Badge>
            </div>
            <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
              Historical follower comparisons
            </h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              Pick any two past exports—weekly, monthly, or quarterly—to audit
              long-term audience retention.
            </p>
          </div>
          <div className="mt-5 flex items-center gap-2 text-xs font-mono text-muted">
            <span className="rounded border border-border bg-surface-elevated px-2 py-1 text-foreground">
              Oct 01
            </span>
            <span>→</span>
            <span className="rounded border border-border bg-surface-elevated px-2 py-1 text-foreground">
              Dec 02
            </span>
          </div>
        </motion.div>

        {/* 7. Multiple Account Management */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="lg:col-span-4 rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
                <Layers className="h-3.5 w-3.5 text-accent" />
                <span>Multi-Profile</span>
              </div>
              <Badge variant="muted">Planned</Badge>
            </div>
            <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
              Multiple account management
            </h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              Organize separate snapshot timelines for personal, creator, or
              brand Instagram profiles in one workspace.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-1.5">
            <span className="rounded-md border border-accent/30 bg-accent-soft px-2.5 py-1 text-xs font-mono text-accent">
              @maya.creates
            </span>
            <span className="rounded-md border border-border bg-surface-elevated px-2.5 py-1 text-xs font-mono text-muted">
              @maya.studio
            </span>
          </div>
        </motion.div>

        {/* 8. Exportable Analytics Reports */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="lg:col-span-4 rounded-xl border border-border bg-surface p-6 flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-muted">
                <Download className="h-3.5 w-3.5 text-accent" />
                <span>Portability</span>
              </div>
              <Badge variant="muted">Planned</Badge>
            </div>
            <h3 className="mt-3 text-base font-semibold tracking-tight text-foreground">
              Exportable analytics reports
            </h3>
            <p className="mt-1.5 text-sm text-muted leading-relaxed">
              Download filtered follower diffs and relationship summaries in
              clean CSV or JSON formats anytime.
            </p>
          </div>
          <div className="mt-5 flex items-center gap-2 text-xs font-mono">
            <span className="rounded border border-border bg-surface-elevated px-2.5 py-1 text-foreground">
              .csv
            </span>
            <span className="rounded border border-border bg-surface-elevated px-2.5 py-1 text-foreground">
              .json
            </span>
            <span className="text-muted ml-auto">Full data portability</span>
          </div>
        </motion.div>
      </div>
    </Section>
  );
}
