import { useEffect, useState } from "react";
import type { Day } from "../data/calendar";

type Graph = { username: string; days: Day[]; saved: boolean };
const interval = 300_000;

export function useGitHubCalendar(username: string) {
  const [result, setResult] = useState<{ graph?: Graph; stale: boolean }>();
  useEffect(() => {
    const controller = new AbortController();
    let pending = false;
    let last = 0;
    async function refresh() {
      if (document.hidden || pending || Date.now() - last < interval) return;
      pending = true;
      last = Date.now();
      try {
        const response = await fetch("/api/contributions", {
          signal: controller.signal,
        });
        if (!response.ok) throw Error("Calendar unavailable");
        const graph: Graph = await response.json();
        if (
          graph.saved ||
          graph.username.toLowerCase() !== username.toLowerCase() ||
          !graph.days.length
        )
          throw Error("No current graph");
        if (!controller.signal.aborted) setResult({ graph, stale: false });
      } catch {
        if (!controller.signal.aborted)
          setResult((previous) => ({ graph: previous?.graph, stale: true }));
      } finally {
        pending = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, interval);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [username]);
  return result;
}
