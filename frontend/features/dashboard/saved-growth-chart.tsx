"use client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function SavedGrowthChart({ points, metric }: { points: Record<string, unknown>[]; metric: string }) {
  return <ResponsiveContainer width="100%" height="100%"><LineChart data={points} accessibilityLayer>
    <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="export_date" /><YAxis /><Tooltip contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--foreground)" }} itemStyle={{ color: "var(--foreground)" }} labelStyle={{ color: "var(--foreground)" }} />
    <Line type="linear" dataKey={metric} stroke="currentColor" connectNulls={false} isAnimationActive={false} />
  </LineChart></ResponsiveContainer>;
}
