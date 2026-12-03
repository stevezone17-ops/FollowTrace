"use client";

import * as React from "react";
import {
  Activity,
  BarChart3,
  Layers,
  RefreshCw,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Section, SectionHeader } from "@/components/ui/section";
import {
  DEMO_PROFILES,
  type AccountCategory,
  type DateRangeKey,
} from "@/features/demo/demo-data";
import { GrowthChart } from "@/features/demo/growth-chart";
import { cn } from "@/lib/utils";

type SidebarView = "overview" | "audience" | "changes";
type FilterOption = "all" | AccountCategory;

const CATEGORY_LABELS: Record<FilterOption, string> = {
  all: "All Accounts",
  unfollower: "Possible Unfollowers",
  not_following_back: "Not Following Back",
  new_follower: "New Followers",
  mutual: "Mutual Followers",
};

export function DemoDashboard() {
  const [profileId, setProfileId] = React.useState<string>(DEMO_PROFILES[0].id);
  const [sidebarView, setSidebarView] = React.useState<SidebarView>("overview");
  const [dateRange, setDateRange] = React.useState<DateRangeKey>("30d");
  const [category, setCategory] = React.useState<FilterOption>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);

  const profile =
    DEMO_PROFILES.find((p) => p.id === profileId) ?? DEMO_PROFILES[0];

  const triggerSimulatedLoad = React.useCallback((callback: () => void) => {
    setIsLoading(true);
    callback();
    window.setTimeout(() => {
      setIsLoading(false);
    }, 320);
  }, []);

  const filteredAccounts = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return profile.accounts.filter((acc) => {
      const matchesCategory = category === "all" || acc.category === category;
      const matchesQuery =
        !q ||
        acc.handle.toLowerCase().includes(q) ||
        acc.displayName.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [profile.accounts, category, searchQuery]);

  return (
    <Section id="demo">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <SectionHeader
          eyebrow="Interactive Demo"
          title="Explore the analytics workspace."
          description="Interact with a live demonstration of the FollowTrace dashboard using fictional sample data. Switch profiles, filter categories, search handles, and inspect growth trends."
        />
        <Badge variant="accent" className="w-fit shrink-0">
          DEMO DATA · FICTIONAL SAMPLE
        </Badge>
      </div>

      {/* Dashboard Shell */}
      <div className="mt-10 rounded-xl border border-border bg-surface shadow-[0_8px_30px_rgba(0,0,0,0.04)] dark:shadow-none overflow-hidden">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface-elevated/60 px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-muted mr-1">Profile:</span>
            {DEMO_PROFILES.map((item) => {
              const active = item.id === profile.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    triggerSimulatedLoad(() => {
                      setProfileId(item.id);
                      setSearchQuery("");
                      setCategory("all");
                    })
                  }
                  className={cn(
                    "rounded-md border px-2.5 py-1 text-xs font-mono transition-colors cursor-pointer",
                    active
                      ? "border-accent/40 bg-accent-soft text-accent font-medium"
                      : "border-border bg-surface text-muted hover:text-foreground"
                  )}
                >
                  {item.handle}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="Date range selector"
              className="inline-flex rounded-lg border border-border bg-surface p-0.5"
            >
              {(["7d", "30d", "90d"] as const).map((range) => (
                <button
                  key={range}
                  type="button"
                  onClick={() =>
                    triggerSimulatedLoad(() => setDateRange(range))
                  }
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-mono uppercase transition-colors cursor-pointer",
                    dateRange === range
                      ? "bg-foreground text-background"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  {range}
                </button>
              ))}
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => triggerSimulatedLoad(() => {})}
              aria-label="Simulate loading state"
              title="Preview loading state"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", isLoading && "animate-spin")}
              />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          </div>
        </div>

        {/* Main Workspace Grid (Sidebar + Content) */}
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Responsive Sidebar */}
          <aside className="border-b border-border lg:col-span-3 lg:border-b-0 lg:border-r bg-surface-elevated/30 p-4">
            <div className="mb-4 rounded-lg border border-border bg-surface p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-xs font-mono font-semibold text-foreground">
                  {profile.handle.slice(1, 3).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {profile.displayName}
                  </p>
                  <p className="truncate text-xs font-mono text-muted">
                    {profile.handle}
                  </p>
                </div>
              </div>
              <p className="mt-2.5 text-xs text-muted leading-relaxed">
                {profile.bio}
              </p>
              <p className="mt-2 text-[11px] font-mono text-muted">
                Snapshot: {profile.lastSnapshot}
              </p>
            </div>

            <nav
              aria-label="Demo dashboard sections"
              className="flex gap-1.5 overflow-x-auto lg:flex-col lg:overflow-visible"
            >
              {(
                [
                  { id: "overview", label: "Overview", icon: BarChart3 },
                  { id: "audience", label: "Audience List", icon: Users },
                  { id: "changes", label: "Recent Changes", icon: Activity },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = sidebarView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSidebarView(item.id)}
                    className={cn(
                      "flex items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-medium transition-colors cursor-pointer",
                      active
                        ? "bg-surface text-foreground border border-border shadow-2xs"
                        : "text-muted hover:text-foreground hover:bg-surface/60"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 text-accent" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* Main Content Area */}
          <div className="lg:col-span-9 p-4 sm:p-6 space-y-6">
            {isLoading ? (
              <div className="space-y-4" aria-busy="true" aria-label="Loading demo data">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="h-20 rounded-lg border border-border bg-surface-elevated animate-pulse"
                    />
                  ))}
                </div>
                <div className="h-60 rounded-lg border border-border bg-surface-elevated animate-pulse" />
              </div>
            ) : (
              <>
                {/* KPI Grid (Always shown in overview, compact otherwise) */}
                {sidebarView === "overview" && (
                  <>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      <KpiTile
                        label="Total Followers"
                        value={profile.metrics.followers.toLocaleString()}
                        icon={Users}
                      />
                      <KpiTile
                        label="Total Following"
                        value={profile.metrics.following.toLocaleString()}
                        icon={UserCheck}
                      />
                      <KpiTile
                        label="Possible Unfollowers"
                        value={profile.metrics.possibleUnfollowers.toLocaleString()}
                        icon={UserMinus}
                        highlight
                      />
                      <KpiTile
                        label="New Followers"
                        value={`+${profile.metrics.newFollowers.toLocaleString()}`}
                        icon={UserPlus}
                      />
                      <KpiTile
                        label="Not Following Back"
                        value={profile.metrics.notFollowingBack.toLocaleString()}
                        icon={Layers}
                      />
                      <KpiTile
                        label="Mutual Followers"
                        value={profile.metrics.mutualFollowers.toLocaleString()}
                        icon={Users}
                      />
                    </div>

                    {/* Growth Chart */}
                    <div className="rounded-lg border border-border bg-surface p-4 sm:p-5">
                      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-semibold text-foreground">
                            Follower Growth ({dateRange.toUpperCase()})
                          </h3>
                          <p className="text-xs text-muted">
                            Sample snapshot progression for {profile.handle}
                          </p>
                        </div>
                        <Badge variant="muted">Fictional Trend</Badge>
                      </div>
                      <GrowthChart data={profile.growth[dateRange]} />
                    </div>
                  </>
                )}

                {/* Recent Changes Panel */}
                {(sidebarView === "overview" || sidebarView === "changes") && (
                  <div className="rounded-lg border border-border bg-surface p-4 sm:p-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-foreground">
                        Recent Follower Changes
                      </h3>
                      <span className="text-xs font-mono text-muted">
                        {profile.recentChanges.length} events
                      </span>
                    </div>
                    <div className="divide-y divide-border/70">
                      {profile.recentChanges.map((ev) => (
                        <div
                          key={ev.id}
                          className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex items-center gap-2.5">
                            <Badge
                              variant={
                                ev.type === "followed" ? "success" : "danger"
                              }
                            >
                              {ev.type === "followed" ? "New" : "Unfollowed"}
                            </Badge>
                            <span className="text-sm font-mono text-foreground">
                              {ev.handle}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-muted">
                            <span>{ev.detail}</span>
                            <span className="font-mono shrink-0">{ev.date}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Searchable & Filterable Account List */}
                {(sidebarView === "overview" || sidebarView === "audience") && (
                  <div className="rounded-lg border border-border bg-surface p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-border/70">
                      <div className="relative w-full sm:max-w-xs">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted" />
                        <Input
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search @handle or name..."
                          aria-label="Search demo accounts"
                          className="pl-8"
                        />
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {(Object.keys(CATEGORY_LABELS) as FilterOption[]).map(
                          (cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setCategory(cat)}
                              className={cn(
                                "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer",
                                category === cat
                                  ? "border-foreground bg-foreground text-background"
                                  : "border-border bg-surface-elevated text-muted hover:text-foreground"
                              )}
                            >
                              {CATEGORY_LABELS[cat]}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    {filteredAccounts.length === 0 ? (
                      <div className="py-12 text-center">
                        <p className="text-sm font-medium text-foreground">
                          No matching accounts found
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          Try clearing your search query or switching category
                          filters.
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-4"
                          onClick={() => {
                            setSearchQuery("");
                            setCategory("all");
                          }}
                        >
                          Reset filters
                        </Button>
                      </div>
                    ) : (
                      <div className="divide-y divide-border/70">
                        {filteredAccounts.map((acc) => (
                          <div
                            key={acc.id}
                            className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex items-center gap-3">
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-surface-elevated text-[11px] font-mono font-medium text-foreground">
                                {acc.handle.slice(1, 3).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-mono font-medium text-foreground">
                                  {acc.handle}
                                </p>
                                <p className="text-xs text-muted">
                                  {acc.displayName} · {acc.note}
                                </p>
                              </div>
                            </div>
                            <Badge
                              variant={
                                acc.category === "new_follower"
                                  ? "success"
                                  : acc.category === "unfollower"
                                  ? "warning"
                                  : acc.category === "mutual"
                                  ? "default"
                                  : "muted"
                              }
                            >
                              {acc.snapshotLabel}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}

function KpiTile({
  label,
  value,
  icon: Icon,
  highlight = false,
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface p-3.5 sm:p-4">
      <div className="flex items-center justify-between text-xs text-muted">
        <span>{label}</span>
        <Icon className={cn("h-3.5 w-3.5", highlight && "text-accent")} />
      </div>
      <p className="mt-1.5 text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
        {value}
      </p>
    </div>
  );
}
