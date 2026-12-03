"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, ShieldCheck, UserMinus, UserCheck, Users } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PreviewTab = "unfollowers" | "not_following_back" | "new_followers";

const PREVIEW_ACCOUNTS: Record<
  PreviewTab,
  Array<{ handle: string; name: string; status: string; note: string }>
> = {
  unfollowers: [
    {
      handle: "@daniel.k_photo",
      name: "Daniel Kim",
      status: "Possible Unfollower",
      note: "Present on Nov 18 export · Missing Dec 02",
    },
    {
      handle: "@studio.atelier",
      name: "Atelier Goods",
      status: "Possible Unfollower",
      note: "Present on Nov 18 export · Missing Dec 02",
    },
    {
      handle: "@leah_runs",
      name: "Leah Morales",
      status: "Possible Unfollower",
      note: "Present on Nov 18 export · Missing Dec 02",
    },
  ],
  not_following_back: [
    {
      handle: "@archdigest.daily",
      name: "Architectural Daily",
      status: "Not Following Back",
      note: "You follow · Does not follow you",
    },
    {
      handle: "@samir.builds",
      name: "Samir Patel",
      status: "Not Following Back",
      note: "You follow · Does not follow you",
    },
    {
      handle: "@nordic.type",
      name: "Nordic Type Foundry",
      status: "Not Following Back",
      note: "You follow · Does not follow you",
    },
  ],
  new_followers: [
    {
      handle: "@claire.sketch",
      name: "Claire Bennett",
      status: "New Follower",
      note: "Added since Nov 18 snapshot",
    },
    {
      handle: "@marcus.audio",
      name: "Marcus Vance",
      status: "New Follower",
      note: "Added since Nov 18 snapshot",
    },
    {
      handle: "@hana.ceramics",
      name: "Hana Takahashi",
      status: "New Follower",
      note: "Added since Nov 18 snapshot",
    },
  ],
};

export function HeroSection() {
  const [activeTab, setActiveTab] = React.useState<PreviewTab>("unfollowers");

  return (
    <section className="relative overflow-hidden border-b border-border/60 pt-16 pb-20 sm:pt-24 sm:pb-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="mx-auto max-w-3xl text-center"
        >
          <Badge variant="muted" className="mb-6">
            <ShieldCheck className="h-3.5 w-3.5 text-accent" />
            <span>Zero-password Instagram export analytics</span>
          </Badge>

          <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl lg:text-[56px] lg:leading-[1.08]">
            Know who follows.{" "}
            <span className="text-muted">Know who doesn&apos;t.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base text-muted leading-relaxed sm:text-lg">
            Understand your Instagram connections, discover follower changes, and
            gain meaningful insights into your social circle — without sharing
            your Instagram password.
          </p>

          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/get-started"
              className={cn(
                buttonVariants({ variant: "primary", size: "lg" }),
                "w-full sm:w-auto"
              )}
            >
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#demo"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full sm:w-auto"
              )}
            >
              Explore Demo
            </Link>
          </div>
        </motion.div>

        {/* Interactive Hero Dashboard Preview */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
          className="mt-14 sm:mt-16"
        >
          <div className="rounded-xl border border-border bg-surface shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-[0_12px_40px_rgba(0,0,0,0.45)] overflow-hidden">
            {/* Window Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-elevated/60 px-4 py-3 sm:px-6">
              <div className="flex items-center gap-2.5">
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="h-2.5 w-2.5 rounded-full bg-border-strong" />
                <span className="ml-2 text-xs font-mono text-muted">
                  @maya.creates · Snapshot Dec 02
                </span>
              </div>
              <Badge variant="accent">Demo Data · Fictional Sample</Badge>
            </div>

            {/* Summary Metrics Strip */}
            <div className="grid grid-cols-2 divide-y divide-border sm:grid-cols-4 sm:divide-x sm:divide-y-0 border-b border-border">
              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Followers</span>
                  <Users className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                  4,284
                </p>
                <p className="mt-0.5 text-xs text-emerald-700 dark:text-emerald-400">
                  +38 since Nov 18
                </p>
              </div>

              <div className="p-4 sm:p-5 border-l border-border sm:border-l-0">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Following</span>
                  <UserCheck className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                  612
                </p>
                <p className="mt-0.5 text-xs text-muted">498 mutuals</p>
              </div>

              <div className="p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Possible Unfollowers</span>
                  <UserMinus className="h-3.5 w-3.5 text-accent" />
                </div>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                  14
                </p>
                <p className="mt-0.5 text-xs text-muted">Between 2 exports</p>
              </div>

              <div className="p-4 sm:p-5 border-l border-border sm:border-l-0">
                <div className="flex items-center justify-between text-xs text-muted">
                  <span>Not Following Back</span>
                </div>
                <p className="mt-1.5 text-2xl font-semibold tracking-tight text-foreground">
                  114
                </p>
                <p className="mt-0.5 text-xs text-muted">18.6% of following</p>
              </div>
            </div>

            {/* Interactive Preview Filter Tabs + Rows */}
            <div className="p-4 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-border/70">
                <div
                  role="tablist"
                  aria-label="Preview follower category"
                  className="inline-flex rounded-lg border border-border bg-surface-elevated p-1"
                >
                  {(
                    [
                      { id: "unfollowers", label: "Possible Unfollowers" },
                      { id: "not_following_back", label: "Not Following Back" },
                      { id: "new_followers", label: "New Followers" },
                    ] as const
                  ).map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveTab(tab.id)}
                        className={cn(
                          "rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                          selected
                            ? "bg-surface text-foreground shadow-xs"
                            : "text-muted hover:text-foreground"
                        )}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
                <Link
                  href="#demo"
                  className="text-xs font-medium text-accent hover:underline"
                >
                  Open full interactive demo →
                </Link>
              </div>

              <div className="mt-3 divide-y divide-border/70">
                {PREVIEW_ACCOUNTS[activeTab].map((account) => (
                  <div
                    key={account.handle}
                    className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-xs font-mono font-medium text-foreground">
                        {account.handle.slice(1, 3).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {account.handle}
                        </p>
                        <p className="text-xs text-muted">{account.name}</p>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-3 sm:justify-end">
                      <span className="text-xs text-muted font-mono">
                        {account.note}
                      </span>
                      <Badge
                        variant={
                          activeTab === "new_followers"
                            ? "success"
                            : activeTab === "unfollowers"
                            ? "warning"
                            : "muted"
                        }
                      >
                        {account.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
