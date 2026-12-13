"use client";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function SavedGrowthChart({ points, metric }: { points: Record<string, unknown>[]; metric: string }) {
  return <ResponsiveContainer width="100%" height="100%"><LineChart data={points} accessibilityLayer>
    <CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="export_date" /><YAxis /><Tooltip />
    <Line type="linear" dataKey={metric} stroke="currentColor" connectNulls={false} />
  </LineChart></ResponsiveContainer>;
}
