import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { localDay } from "@/lib/hub";

/**
 * Counts the seconds a study page is open and visible, and saves them every 30 seconds
 * and when the page is left. Hidden tabs do not count.
 */
export function useStudyTimer(topicId: string | null, activity: "topic" | "coding" | "hr" = "topic", enabled = true) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    let pending = 0;
    const flush = () => {
      if (pending < 5) return;
      const seconds = pending;
      pending = 0;
      void supabase
        .rpc("add_study_time", { _topic: topicId as string, _activity: activity, _seconds: seconds, _day: localDay() })
        .then(({ error }) => {
          if (error) pending += seconds;
          else void queryClient.invalidateQueries({ queryKey: ["activity"] });
        });
    };
    const tick = window.setInterval(() => {
      if (document.visibilityState === "visible") pending += 1;
      if (pending >= 30) flush();
    }, 1000);
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.clearInterval(tick);
      document.removeEventListener("visibilitychange", onHide);
      flush();
    };
  }, [topicId, activity, enabled, queryClient]);
}
