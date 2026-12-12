import type { StudyType } from "../lib/studyStorage";

const PALETTE = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
  "oklch(0.62 0.19 300)",
  "oklch(0.7 0.15 140)",
  "oklch(0.55 0.2 25)",
];

const UNKNOWN_COLOR = "var(--muted-foreground)";

// The types array is append-only (types are archived, never deleted),
// so a type's index — and therefore its color — never changes.
export const getTypeColor = (types: StudyType[], typeId: string) => {
  const index = types.findIndex((type) => type.id === typeId);
  return index < 0 ? UNKNOWN_COLOR : PALETTE[index % PALETTE.length];
};

export const getTypeName = (types: StudyType[], typeId: string) =>
  types.find((type) => type.id === typeId)?.name ?? "Unknown";
