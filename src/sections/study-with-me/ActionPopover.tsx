import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useEffect } from "react";
import { Controller, UseFormReturn } from "react-hook-form";
import { STORAGE_KEYS, type StudySettings } from "./lib/studyStorage";
import { MAX_WEEKLY_HOURS } from "./lib/studyWeeks";
import { cn } from "@/lib/utils";
import { glass } from "./glass";

const FIELD_LABEL = "text-xs text-white/60";
const FIELD_INPUT =
  "w-full border-white/10 bg-white/5 focus-visible:border-white/30";

export const ActionPopover = ({
  form,
  triggerEl,
  onSubmit,
  open,
  setOpen,
}: {
  form: UseFormReturn<StudySettings>;
  triggerEl: React.ReactNode;
  onSubmit: (data: StudySettings) => void;
  open: boolean;
  setOpen: (open: boolean) => void;
}) => {
  const { handleSubmit, control, setValue } = form;
  const { value: studyWithMeStorage } = useLocalStorage<StudySettings>(
    STORAGE_KEYS.settings,
  );

  useEffect(() => {
    if (!studyWithMeStorage) return;

    setValue("backgroundImage", studyWithMeStorage?.backgroundImage || "");
    setValue("hours", studyWithMeStorage?.hours || 0);
    setValue("minutes", studyWithMeStorage?.minutes || 0);
    setValue("weeklyHours", studyWithMeStorage?.weeklyHours || 0);
  }, [setValue, studyWithMeStorage]);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{triggerEl}</PopoverTrigger>
      <PopoverContent
        align="end"
        className={cn(glass.overlayPanel, "w-80 max-w-[calc(100vw-2rem)] p-4")}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <p className={cn(glass.caption, "text-white/60")}>Settings</p>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="background-image" className={FIELD_LABEL}>
              Background image
            </label>
            <Controller
              name="backgroundImage"
              control={control}
              render={({ field }) => (
                <Input
                  id="background-image"
                  type="text"
                  placeholder="Background Image URL"
                  className={FIELD_INPUT}
                  {...field}
                />
              )}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <span className={FIELD_LABEL}>
              Starting balance (Reset restores it)
            </span>
            <div className="flex items-center gap-2">
              <Controller
                name="hours"
                control={control}
                render={({ field }) => (
                  <Input
                    type="number"
                    min={0}
                    placeholder="Hours"
                    aria-label="Balance hours"
                    className={FIELD_INPUT}
                    {...field}
                  />
                )}
              />

              <Controller
                name="minutes"
                control={control}
                render={({ field }) => (
                  <Input
                    type="number"
                    min={0}
                    placeholder="Minutes"
                    aria-label="Balance minutes"
                    className={FIELD_INPUT}
                    {...field}
                  />
                )}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="weekly-hours" className={FIELD_LABEL}>
              Study hours per week (added every Monday)
            </label>
            <Controller
              name="weeklyHours"
              control={control}
              render={({ field }) => (
                <Input
                  id="weekly-hours"
                  type="number"
                  min={0}
                  max={MAX_WEEKLY_HOURS}
                  step={0.5}
                  placeholder="Weekly hours"
                  className={FIELD_INPUT}
                  {...field}
                />
              )}
            />
          </div>

          <div className="flex items-center gap-2 border-t border-white/10 pt-4">
            <Button className="flex-1" type="submit">
              Save
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="flex-1"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  );
};
