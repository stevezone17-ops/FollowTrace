import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { apiRequest } from "@/lib/api-client";

function Requests() {
  const controller = useRef<AbortController | null>(null);
  const [status, setStatus] = useState("");
  async function run(mode: "abort" | "timeout" | "blob") {
    controller.current = new AbortController(); setStatus("Pending");
    try {
      const value = await apiRequest<Blob>("/transport-" + mode, {
        signal: controller.current.signal, timeoutMs: mode === "timeout" ? 100 : 10000,
        responseType: mode === "blob" ? "blob" : "json",
      });
      setStatus(mode === "blob" ? await value.text() : "Completed");
    } catch (error) { setStatus(error instanceof Error ? error.message : "Failed"); }
  }
  return <><button onClick={() => void run("abort")}>Start cancellable request</button>
    <button onClick={() => controller.current?.abort()}>Cancel request</button>
    <button onClick={() => void run("timeout")}>Start timeout</button>
    <button onClick={() => void run("blob")}>Read blob</button><output aria-label="Request result">{status}</output></>;
}
createRoot(document.getElementById("root")!).render(<Requests />);
