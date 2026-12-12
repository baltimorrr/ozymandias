"use client";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { format, parseISO } from "date-fns";
import { useMemo } from "react";
import { Bar, BarChart, CartesianGrid, ReferenceLine, XAxis, YAxis } from "recharts";
import type { StudyType } from "../lib/studyStorage";
import type { WeekSummary } from "../lib/studyWeeks";
import { getTypeColor, getTypeName } from "./typePalette";

const toHours = (seconds: number) => Math.round(seconds / 360) / 10;

export const WeeklyStudyChart = ({
  weeks,
  types,
  targetHours,
}: {
  weeks: WeekSummary[];
  types: StudyType[];
  targetHours: number;
}) => {
  // Keys are type ids, never names: they become CSS vars (--color-<id>).
  const typeIds = useMemo(() => {
    const ids = new Set<string>();
    weeks.forEach((week) => Object.keys(week.byType).forEach((id) => ids.add(id)));
    const order = (id: string) => {
      const index = types.findIndex((type) => type.id === id);
      return index < 0 ? Number.MAX_SAFE_INTEGER : index;
    };
    return [...ids].sort((a, b) => order(a) - order(b));
  }, [weeks, types]);

  const config = useMemo(
    () =>
      Object.fromEntries(
        typeIds.map((id) => [
          id,
          { label: getTypeName(types, id), color: getTypeColor(types, id) },
        ]),
      ) satisfies ChartConfig,
    [typeIds, types],
  );

  const data = useMemo(
    () =>
      weeks.map((week) => ({
        week: format(parseISO(week.weekStart), "MMM d"),
        ...Object.fromEntries(
          Object.entries(week.byType).map(([id, seconds]) => [id, toHours(seconds)]),
        ),
      })),
    [weeks],
  );

  return (
    <ChartContainer config={config} className="aspect-auto h-72 w-full">
      <BarChart data={data} margin={{ top: 16, right: 8, left: -8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={48}
          tickFormatter={(value) => `${value}h`}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value, name, item) => (
                <div className="flex w-full items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-[2px]"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-muted-foreground">
                    {config[String(name)]?.label ?? name}
                  </span>
                  <span className="ml-auto font-mono font-medium tabular-nums text-foreground">
                    {Number(value).toFixed(1)}h
                  </span>
                </div>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        {typeIds.map((id) => (
          <Bar key={id} dataKey={id} stackId="hours" fill={`var(--color-${id})`} />
        ))}
        {targetHours > 0 && (
          <ReferenceLine
            y={targetHours}
            ifOverflow="extendDomain"
            stroke="var(--foreground)"
            strokeDasharray="4 4"
            label={{
              value: `Target ${targetHours}h`,
              position: "insideTopRight",
              fontSize: 11,
              fill: "var(--muted-foreground)",
            }}
          />
        )}
      </BarChart>
    </ChartContainer>
  );
};
