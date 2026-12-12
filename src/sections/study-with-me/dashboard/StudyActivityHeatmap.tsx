"use client";
import { cn } from "@/lib/utils";
import { format, parseISO } from "date-fns";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import type { StudyLog } from "../lib/studyStorage";
import {
  ACTIVITY_LEVEL_LABELS,
  buildActivityCalendar,
  type ActivityLevel,
} from "../lib/studyActivity";
import { formatHoursMinutes } from "../lib/studyWeeks";

// One hue at rising opacity; --chart-2 is green in the overlay's dark scope.
const LEVEL_CLASSES: Record<ActivityLevel, string> = {
  0: "bg-white/[0.06]",
  1: "bg-chart-2/30",
  2: "bg-chart-2/55",
  3: "bg-chart-2/80",
  4: "bg-chart-2",
};
const LEVELS = [0, 1, 2, 3, 4] as const;
const DAY_LABELS = ["Mon", "", "Wed", "", "Fri", "", ""];
const CELL = "aspect-square rounded-[3px]";

type HoveredCell = { column: number; row: number; left: number; top: number };

/** GitHub-style year heatmap: one square per day, darker for more hours. */
export const StudyActivityHeatmap = ({
  log,
  nowMs,
}: {
  log: StudyLog;
  nowMs: number;
}) => {
  const calendar = useMemo(() => buildActivityCalendar(log, nowMs), [log, nowMs]);
  const { weeks, months, totalSeconds, activeDays } = calendar;
  const sectionRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<HoveredCell | null>(null);

  // On narrow screens the grid scrolls; start at the current week.
  useEffect(() => {
    const scroller = scrollRef.current;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
  }, []);

  const showTooltip = (event: PointerEvent<HTMLDivElement>) => {
    const cell = (event.target as HTMLElement).closest<HTMLElement>(
      "[data-column]",
    );
    const section = sectionRef.current;
    if (!cell || !section) return;
    const cellBox = cell.getBoundingClientRect();
    const sectionBox = section.getBoundingClientRect();
    setHovered({
      column: Number(cell.dataset.column),
      row: Number(cell.dataset.row),
      left: cellBox.left - sectionBox.left + cellBox.width / 2,
      top: cellBox.top - sectionBox.top,
    });
  };

  // Read the day at render time so the tooltip follows the live log.
  const hoveredDay = hovered && weeks[hovered.column]?.[hovered.row];
  const summary = `${formatHoursMinutes(totalSeconds)} over ${activeDays} study day${activeDays === 1 ? "" : "s"} in the last year`;

  return (
    <section
      ref={sectionRef}
      className="relative rounded-xl border border-white/10 bg-white/[0.03] p-4"
    >
      <h2 className="mb-3 text-sm font-medium text-white/80">{summary}</h2>

      <div ref={scrollRef} className="overflow-x-auto pb-1">
        <div
          role="img"
          aria-label={`Study activity heatmap: ${summary}`}
          className="grid min-w-[44rem] grid-flow-col grid-rows-[auto_repeat(7,auto)] gap-[3px]"
          style={{
            gridTemplateColumns: `auto repeat(${weeks.length}, minmax(0, 1fr))`,
          }}
          onPointerOver={showTooltip}
          onPointerLeave={(event) => {
            // Touch fires leave right after a tap; keep the tooltip readable.
            if (event.pointerType !== "touch") setHovered(null);
          }}
        >
          <span />
          {DAY_LABELS.map((label, row) => (
            <span
              key={row}
              className="self-center pr-2 text-[10px] leading-none text-white/60"
            >
              {label}
            </span>
          ))}

          {weeks.map((days, column) => {
            const month = months.find((item) => item.column === column);
            return [
              <span
                key={`month-${column}`}
                className="h-4 whitespace-nowrap text-xs leading-4 text-white/60"
              >
                {month?.label}
              </span>,
              ...days.map((day, row) =>
                day ? (
                  <div
                    key={day.dateKey}
                    data-column={column}
                    data-row={row}
                    className={cn(CELL, LEVEL_CLASSES[day.level])}
                  />
                ) : (
                  <div key={`empty-${column}-${row}`} />
                ),
              ),
            ];
          })}
        </div>
      </div>

      <div className="mt-2 flex items-center justify-end gap-1 text-xs text-white/60">
        <span className="mr-1">Less</span>
        {LEVELS.map((level) => (
          <span
            key={level}
            title={ACTIVITY_LEVEL_LABELS[level]}
            className={cn(CELL, "size-3", LEVEL_CLASSES[level])}
          >
            <span className="sr-only">{ACTIVITY_LEVEL_LABELS[level]}</span>
          </span>
        ))}
        <span className="ml-1">More</span>
      </div>

      {hovered && hoveredDay && (
        <div
          className="pointer-events-none absolute z-10 whitespace-nowrap rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl"
          style={{
            left: hovered.left,
            top: hovered.top - 6,
            // Slide from left- to right-anchored across the year so the
            // tooltip never runs past the panel edges.
            transform: `translate(-${(hovered.column / Math.max(weeks.length - 1, 1)) * 100}%, -100%)`,
          }}
        >
          <span className="font-medium tabular-nums">
            {hoveredDay.seconds > 0
              ? formatHoursMinutes(hoveredDay.seconds)
              : "No study"}
          </span>
          <span className="text-muted-foreground">
            {" "}
            on {format(parseISO(hoveredDay.dateKey), "EEE, MMM d, yyyy")}
          </span>
        </div>
      )}
    </section>
  );
};
