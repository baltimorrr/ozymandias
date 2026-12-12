"use client";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { ChartColumnIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { glass } from "./glass";

// Loaded on first open so recharts stays out of the timer page bundle.
const StudyDashboard = dynamic(
  () => import("./dashboard/StudyDashboard").then((mod) => mod.StudyDashboard),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-40 items-center justify-center">
        <Spinner className="size-8" />
      </div>
    ),
  },
);

/** Weekly stats in a modal over the timer, which keeps running underneath. */
export const StudyStatsDialog = () => (
  <Dialog>
    <DialogTrigger asChild>
      <button
        type="button"
        aria-label="Weekly stats"
        title="Weekly stats"
        className={cn(glass.iconButton, glass.focusRing)}
      >
        <ChartColumnIcon className="size-5" />
      </button>
    </DialogTrigger>
    <DialogContent
      className={cn(
        glass.overlayPanel,
        "max-h-[90vh] overflow-y-auto p-6 sm:max-w-5xl md:p-8",
      )}
    >
      <DialogHeader>
        <DialogTitle className="text-xl font-light">
          Weekly study stats
        </DialogTitle>
        <DialogDescription className="text-white/60">
          Weeks run Monday to Sunday.
        </DialogDescription>
      </DialogHeader>
      <StudyDashboard />
    </DialogContent>
  </Dialog>
);
