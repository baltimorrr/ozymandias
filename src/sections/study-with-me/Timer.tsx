import type { Countdown } from "@/hooks/useCountdown";
import { useSpaceToggle } from "@/hooks/useSpaceToggle";
import { cn } from "@/lib/utils";
import { PauseIcon, PlayIcon } from "lucide-react";
import { glass } from "./glass";
import { useWeekProgress } from "./hooks/useWeekProgress";

const TIMER_MODES = ["Pomodoro", "Short Break", "Long Break"] as const;

/** Fixed-width cells so proportional Poppins digits don't shift each second. */
const TimerDigits = ({ value }: { value: string }) => (
  <span aria-hidden className="inline-flex">
    {[...value].map((char, index) => (
      <span
        key={index}
        className={cn(
          "inline-block text-center",
          char === ":" ? "w-[0.32em]" : "w-[0.62em]",
        )}
      >
        {char}
      </span>
    ))}
  </span>
);

export const Timer = ({
  countdown,
  resetSeconds,
  chromeClassName,
}: {
  countdown: Countdown;
  /** Balance restored by Reset/Save: the configured hours + minutes. */
  resetSeconds: number;
  /** Focus-mode fade for controls; the time and captions never fade. */
  chromeClassName?: string;
}) => {
  const { display, isOvertime, isRunning, setIsRunning, toggle, setSeconds } =
    countdown;

  const weekProgress = useWeekProgress();

  useSpaceToggle(toggle);

  const resetBalance = () => {
    setIsRunning(false);
    setSeconds(resetSeconds);
  };

  return (
    <div className="flex flex-col items-center gap-8">
      <div
        role="group"
        aria-label="Timer modes"
        className={cn("flex flex-wrap justify-center gap-1", chromeClassName)}
      >
        {TIMER_MODES.map((mode) => (
          <button
            key={mode}
            type="button"
            className={cn(glass.ghostButton, glass.focusRing)}
          >
            {mode}
          </button>
        ))}
      </div>

      <div className="flex flex-col items-center gap-3">
        <h1 className="text-[clamp(3.25rem,14vw,11rem)] leading-none font-extralight tracking-tight drop-shadow-[0_2px_24px_rgba(0,0,0,0.25)]">
          <span className="sr-only">{display}</span>
          <TimerDigits value={display} />
        </h1>
        {isOvertime && (
          <p className={cn(glass.caption, "text-amber-200")}>Overtime</p>
        )}
        {weekProgress && <p className={glass.caption}>{weekProgress}</p>}
      </div>

      <div className={cn("flex items-center gap-4", chromeClassName)}>
        <button
          type="button"
          onClick={resetBalance}
          className={cn(glass.ghostButton, glass.focusRing)}
        >
          Reset
        </button>

        <button
          type="button"
          onClick={toggle}
          aria-label={isRunning ? "Pause" : "Start"}
          className={cn(
            glass.pill,
            glass.focusRing,
            "grid size-16 place-items-center",
          )}
        >
          {isRunning ? (
            <PauseIcon className="size-6" />
          ) : (
            <PlayIcon className="size-6 translate-x-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={resetBalance}
          className={cn(glass.ghostButton, glass.focusRing)}
        >
          Save
        </button>
      </div>

      <p className={cn("text-xs text-white/70", chromeClassName)}>
        Press{" "}
        <kbd className="rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 font-sans text-[11px]">
          Space
        </kbd>{" "}
        to start / pause
      </p>
    </div>
  );
};
