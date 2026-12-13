import { createRoot } from "react-dom/client";
import { AccountWorkspace } from "@/features/workspaces/account-workspace";

createRoot(document.getElementById("root")!).render(<AccountWorkspace initialView="upload" />);
