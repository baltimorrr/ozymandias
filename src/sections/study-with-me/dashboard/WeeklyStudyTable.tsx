import type { StudyType } from "../lib/studyStorage";
import {
  formatHoursMinutes,
  formatWeekRange,
  type WeekSummary,
} from "../lib/studyWeeks";
import { getTypeColor, getTypeName } from "./typePalette";

export const WeeklyStudyTable = ({
  weeks,
  types,
  getTargetHours,
}: {
  /** Newest first. */
  weeks: WeekSummary[];
  types: StudyType[];
  getTargetHours: (weekStart: string) => number;
}) => (
  <div className="overflow-x-auto rounded-xl border border-white/10">
    <table className="w-full min-w-[40rem] text-sm">
      <thead className="bg-white/5 text-left text-muted-foreground">
        <tr>
          <th className="px-4 py-2 font-medium">Week</th>
          <th className="px-4 py-2 font-medium">Studied</th>
          <th className="px-4 py-2 font-medium">Target</th>
          <th className="px-4 py-2 font-medium">Progress</th>
          <th className="px-4 py-2 font-medium">By type</th>
        </tr>
      </thead>
      <tbody>
        {weeks.map((week) => {
          const targetHours = getTargetHours(week.weekStart);
          const progress =
            targetHours > 0
              ? `${Math.round((week.totalSeconds / (targetHours * 3600)) * 100)}%`
              : "—";
          const byType = Object.entries(week.byType).sort(
            ([, a], [, b]) => b - a,
          );

          return (
            <tr key={week.weekStart} className="border-t border-white/10 align-top">
              <td className="whitespace-nowrap px-4 py-3">
                {formatWeekRange(week.weekStart)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-medium tabular-nums">
                {formatHoursMinutes(week.totalSeconds)}
              </td>
              <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                {targetHours > 0 ? `${targetHours}h` : "—"}
              </td>
              <td className="whitespace-nowrap px-4 py-3 tabular-nums">
                {progress}
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-1.5">
                  {byType.length === 0 && (
                    <span className="text-muted-foreground">—</span>
                  )}
                  {byType.map(([typeId, seconds]) => (
                    <span
                      key={typeId}
                      className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2 py-0.5 text-xs"
                    >
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: getTypeColor(types, typeId) }}
                      />
                      {getTypeName(types, typeId)}
                      <span className="tabular-nums text-muted-foreground">
                        {formatHoursMinutes(seconds)}
                      </span>
                    </span>
                  ))}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
