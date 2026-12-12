"use client";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useNow } from "@/hooks/useNow";
import { formatSecondsToHMS } from "@/lib/formatTime";
import { useMemo } from "react";
import {
  STORAGE_KEYS,
  type StudyLog,
  type StudySettings,
  type StudyTypesState,
  type WeeklyTopUpState,
} from "../lib/studyStorage";
import { normalizeTypesState } from "../lib/studyTypes";
import {
  aggregateWeeks,
  formatHoursMinutes,
  getWeekTargetHours,
  sanitizeWeeklyHours,
  type WeekSummary,
} from "../lib/studyWeeks";
import { StudyActivityHeatmap } from "./StudyActivityHeatmap";
import { WeeklyStudyChart } from "./WeeklyStudyChart";
import { WeeklyStudyTable } from "./WeeklyStudyTable";

const CHART_WEEKS = 12;

const StatCard = ({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) => (
  <Card className="gap-1 rounded-xl border-white/10 bg-white/5 py-4 shadow-none">
    <CardHeader className="gap-1 px-4">
      <CardDescription>{label}</CardDescription>
      <CardTitle className="text-2xl font-light tabular-nums">{value}</CardTitle>
      {detail && (
        <CardDescription className="text-xs">{detail}</CardDescription>
      )}
    </CardHeader>
  </Card>
);

/** Weekly study statistics; re-renders live as the running timer logs time. */
export const StudyDashboard = () => {
  const nowMs = useNow();
  const { value: log, isInitialized } = useLocalStorage<StudyLog>(
    STORAGE_KEYS.log,
  );
  const { value: typesState } = useLocalStorage<StudyTypesState>(
    STORAGE_KEYS.types,
  );
  const { value: topUp } = useLocalStorage<WeeklyTopUpState>(
    STORAGE_KEYS.weeklyTopUp,
  );
  const { value: settings } = useLocalStorage<StudySettings>(
    STORAGE_KEYS.settings,
  );
  const { value: timeLeft } = useLocalStorage<number>(STORAGE_KEYS.timeLeft);

  const types = useMemo(
    () => normalizeTypesState(typesState).types,
    [typesState],
  );
  const weeklyHours = sanitizeWeeklyHours(settings?.weeklyHours ?? 0);
  const getTargetHours = (weekStart: string) =>
    getWeekTargetHours(topUp?.targets, weekStart, weeklyHours);

  const chartWeeks = useMemo(
    () => aggregateWeeks(log ?? {}, nowMs, CHART_WEEKS),
    [log, nowMs],
  );
  const tableWeeks = useMemo(() => {
    const weeks = aggregateWeeks(log ?? {}, nowMs);
    const currentWeek = weeks[weeks.length - 1];
    return weeks
      .filter((week) => week.totalSeconds > 0 || week === currentWeek)
      .reverse();
  }, [log, nowMs]);

  if (!isInitialized || !nowMs) {
    return (
      <div className="flex h-40 items-center justify-center">
        <Spinner className="size-8" />
      </div>
    );
  }

  const thisWeek = chartWeeks[chartWeeks.length - 1];
  const lastWeek = chartWeeks[chartWeeks.length - 2];
  const firstActive = chartWeeks.findIndex((week) => week.totalSeconds > 0);
  const activeWeeks = firstActive < 0 ? [] : chartWeeks.slice(firstActive);
  const averageSeconds = activeWeeks.length
    ? activeWeeks.reduce((sum, week) => sum + week.totalSeconds, 0) /
      activeWeeks.length
    : 0;
  const hasData = chartWeeks.some((week) => week.totalSeconds > 0);
  const balance = typeof timeLeft === "number" ? timeLeft : 0;

  const progressDetail = (week: WeekSummary) => {
    const target = getTargetHours(week.weekStart);
    if (target <= 0) return "No weekly target";
    const percent = Math.round((week.totalSeconds / (target * 3600)) * 100);
    return `${percent}% of ${target}h`;
  };

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <section className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <StatCard
          label="This week"
          value={formatHoursMinutes(thisWeek.totalSeconds)}
          detail={progressDetail(thisWeek)}
        />
        <StatCard
          label="Last week"
          value={formatHoursMinutes(lastWeek.totalSeconds)}
          detail={progressDetail(lastWeek)}
        />
        <StatCard
          label="Average / week"
          value={formatHoursMinutes(averageSeconds)}
          detail={
            activeWeeks.length
              ? `Over ${activeWeeks.length} week${activeWeeks.length === 1 ? "" : "s"}`
              : "No data yet"
          }
        />
        <StatCard
          label="Balance"
          value={formatSecondsToHMS(balance)}
          detail={balance < 0 ? "Overtime" : "Hours left to study"}
        />
      </section>

      {hasData ? (
        <>
          <StudyActivityHeatmap log={log ?? {}} nowMs={nowMs} />

          <section className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
            <h2 className="mb-2 text-sm font-medium text-white/80">Last {CHART_WEEKS} weeks</h2>
            <WeeklyStudyChart
              weeks={chartWeeks}
              types={types}
              targetHours={weeklyHours}
            />
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="text-sm font-medium text-white/80">All weeks</h2>
            <WeeklyStudyTable
              weeks={tableWeeks}
              types={types}
              getTargetHours={getTargetHours}
            />
          </section>
        </>
      ) : (
        <section className="rounded-xl border border-white/10 p-8 text-center text-sm text-muted-foreground">
          No study time logged yet — start the timer.
        </section>
      )}
    </div>
  );
};
