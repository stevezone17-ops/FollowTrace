import { useState } from "react";
import { createRoot } from "react-dom/client";
import { PrivacyPanel } from "@/features/workspaces/privacy-panel";

function Fixture() {
  const [deleted, setDeleted] = useState("");
  return <><PrivacyPanel workspace={{ id: "synthetic-workspace", handle: "synthetic_account", display_name: "Synthetic", created_at: "2026-01-01T00:00:00Z", last_accessed_at: null }} onDeleted={all => setDeleted(all ? "all" : "workspace")} /><output aria-label="Deletion result">{deleted}</output></>;
}
createRoot(document.getElementById("root")!).render(<Fixture />);
