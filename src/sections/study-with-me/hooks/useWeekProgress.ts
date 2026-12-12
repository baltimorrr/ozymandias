"use client";
import { useMemo } from "react";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useNow } from "@/hooks/useNow";
import {
  STORAGE_KEYS,
  type StudyLog,
  type StudySettings,
  type WeeklyTopUpState,
} from "../lib/studyStorage";
import {
  aggregateWeeks,
  formatWeekProgress,
  getWeekTargetHours,
  sanitizeWeeklyHours,
} from "../lib/studyWeeks";

/**
 * "3h 30m of 20h this week" for the current ISO week; null until the clock is
 * known on the client. Re-renders as the running timer writes to the log.
 */
export const useWeekProgress = () => {
  const nowMs = useNow();
  const { value: log } = useLocalStorage<StudyLog>(STORAGE_KEYS.log);
  const { value: topUp } = useLocalStorage<WeeklyTopUpState>(
    STORAGE_KEYS.weeklyTopUp,
  );
  const { value: settings } = useLocalStorage<StudySettings>(
    STORAGE_KEYS.settings,
  );

  return useMemo(() => {
    if (!nowMs) return null;
    const [week] = aggregateWeeks(log ?? {}, nowMs, 1);
    const targetHours = getWeekTargetHours(
      topUp?.targets,
      week.weekStart,
      sanitizeWeeklyHours(settings?.weeklyHours ?? 0),
    );
    return formatWeekProgress(week.totalSeconds, targetHours);
  }, [log, topUp, settings, nowMs]);
};
