"use client";
import { useState } from "react";
import { BarChart3, ChevronLeft, ChevronRight, FileDown, History, LayoutDashboard, Menu, Settings, Shield, Upload, Users, UserRound, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export const workspaceViews = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "accounts", label: "Instagram Accounts", icon: UserRound },
  { id: "upload", label: "Upload Export", icon: Upload },
  { id: "followers", label: "Followers", icon: Users },
  { id: "following", label: "Following", icon: Users },
  { id: "changes", label: "Relationship Changes", icon: ArrowLeftRight },
  { id: "history", label: "Snapshot History", icon: History },
  { id: "growth", label: "Growth Analytics", icon: BarChart3 },
  { id: "reports", label: "Reports", icon: FileDown },
  { id: "privacy", label: "Privacy & Data", icon: Shield },
] as const;
export type WorkspaceView = typeof workspaceViews[number]["id"];

export function WorkspaceNavigation({ view, onChange }: { view: WorkspaceView; onChange: (view: WorkspaceView) => void }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  return <aside className={`shrink-0 border-b border-border bg-surface p-3 lg:border-b-0 lg:border-r ${collapsed ? "lg:w-20" : "lg:w-56"}`}>
    <div className="flex items-center justify-between lg:mb-4"><span className={`${collapsed ? "lg:sr-only" : ""} px-2 text-xs font-medium uppercase tracking-widest text-muted`}>Workspace</span>
      <Button variant="ghost" size="icon" className="hidden lg:inline-flex" aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} onClick={() => setCollapsed(value => !value)}>{collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}</Button>
      <Button variant="ghost" size="icon" className="lg:hidden" aria-expanded={mobileOpen} aria-controls="workspace-navigation" aria-label="Toggle workspace navigation" onClick={() => setMobileOpen(value => !value)}><Menu className="h-4 w-4" /></Button></div>
    <nav id="workspace-navigation" aria-label="Workspace navigation" className={`${mobileOpen ? "mt-3 block" : "hidden"} space-y-1 lg:block`}>
      {workspaceViews.map(({ id, label, icon: Icon }) => <button key={id} type="button" title={collapsed ? label : undefined} aria-label={label} aria-current={view === id ? "page" : undefined}
        onClick={() => { onChange(id); setMobileOpen(false); }} className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm focus-visible:outline-2 focus-visible:outline-accent ${view === id ? "bg-surface-elevated font-medium text-foreground" : "text-muted hover:bg-surface-elevated hover:text-foreground"}`}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" /><span className={collapsed ? "lg:sr-only" : ""}>{label}</span></button>)}
      <a href="/settings/profile" className="flex items-center gap-3 border-t border-border px-3 py-3 text-sm text-muted"><Settings className="h-4 w-4 shrink-0" /><span className={collapsed ? "lg:sr-only" : ""}>Settings</span></a>
    </nav>
  </aside>;
}
