import { createRoot } from "react-dom/client";
import { ReportPanel } from "@/features/workspaces/report-panel";

createRoot(document.getElementById("root")!).render(<ReportPanel workspace={{
  id: "synthetic-workspace", handle: "synthetic_account", display_name: "Synthetic",
  created_at: "2026-01-01T00:00:00Z", last_accessed_at: null,
}} />);
