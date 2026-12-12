"use client";
import { Spinner } from "@/components/ui/spinner";
import { useIdle } from "@/hooks/useIdle";
import { cn } from "@/lib/utils";
import { Settings2Icon } from "lucide-react";
import { ActionPopover } from "./ActionPopover";
import { StudyStatsDialog } from "./StudyStatsDialog";
import { StudyTypeSelect } from "./StudyTypeSelect";
import { Timer } from "./Timer";
import { glass } from "./glass";
import { useStudyWithMe } from "./hooks/useStudyWithMe";
import { settingsToSeconds } from "./lib/studyStorage";

const FOCUS_MODE_IDLE_MS = 3000;

export const StudyWithMeContainer = () => {
  const {
    backgroundImage,
    isStudyWithMeInitialized,
    form,
    onSubmit,
    actionPopoverOpen,
    setActionPopoverOpen,
    studyWithMe,
    countdown,
  } = useStudyWithMe();

  // Focus mode: chrome fades while the timer runs and the user is idle.
  const chromeHidden = useIdle(FOCUS_MODE_IDLE_MS, countdown.isRunning);
  const chromeClassName = cn(
    "transition-opacity duration-500 motion-reduce:transition-none",
    chromeHidden && "pointer-events-none opacity-0",
  );

  return (
    <div
      suppressHydrationWarning
      className={cn(
        "relative h-dvh w-full overflow-hidden bg-neutral-950 bg-cover bg-center bg-no-repeat text-white",
        chromeHidden && "cursor-none",
      )}
      style={{ backgroundImage: `url(${backgroundImage})` }}
    >
      {/* Scrim + vignette keep white text readable on bright photos */}
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-black/45" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(0,0,0,0.45))]"
      />

      {!isStudyWithMeInitialized ? (
        <div className="relative flex h-full items-center justify-center">
          <Spinner className="size-8 text-white/70" />
        </div>
      ) : (
        <>
          <header
            className={cn(
              "absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-3 p-4 md:p-6",
              chromeClassName,
            )}
          >
            <StudyTypeSelect />
            <div className="flex items-center gap-1">
              <StudyStatsDialog />
              <ActionPopover
                form={form}
                triggerEl={
                  <button
                    type="button"
                    aria-label="Settings"
                    title="Settings"
                    className={cn(glass.iconButton, glass.focusRing)}
                  >
                    <Settings2Icon className="size-5" />
                  </button>
                }
                onSubmit={onSubmit}
                open={actionPopoverOpen}
                setOpen={setActionPopoverOpen}
              />
            </div>
          </header>

          <main className="relative z-10 flex h-full flex-col items-center justify-center px-4">
            <Timer
              countdown={countdown}
              resetSeconds={settingsToSeconds(studyWithMe)}
              chromeClassName={chromeClassName}
            />
          </main>
        </>
      )}
    </div>
  );
};
