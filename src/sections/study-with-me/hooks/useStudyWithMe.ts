import {
  readStorage,
  useLocalStorage,
  writeStorage,
} from "@/hooks/useLocalStorage";
import { useCountdown } from "@/hooks/useCountdown";
import { useForm } from "react-hook-form";
import { useEffect, useState } from "react";
import {
  STORAGE_KEYS,
  addStudySeconds,
  isBalanceChanged,
  readSelectedTypeId,
  readTimeLeft,
  settingsToSeconds,
  type StudySettings,
  type WeeklyTopUpState,
} from "../lib/studyStorage";
import { sanitizeWeeklyHours, setWeeklyTarget } from "../lib/studyWeeks";
import { useWeeklyTopUp } from "./useWeeklyTopUp";

const DEFAULT_BG =
  "https://images.unsplash.com/photo-1758132123976-6730692335f7?ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&q=80&w=1829";

const BASE_TITLE = "Study With Me";

// The selected type is read at tick time, so switching type mid-run
// sends the following seconds to the new type.
const logElapsedStudyTime = (seconds: number) =>
  addStudySeconds(readSelectedTypeId(), seconds, new Date());

const toNonNegativeNumber = (value: unknown) => Math.max(0, Number(value) || 0);

export const useStudyWithMe = () => {
  const [actionPopoverOpen, setActionPopoverOpen] = useState(false);

  const {
    value: studyWithMe,
    setItem: setStudyWithMeStorage,
    isInitialized: isStudyWithMeInitialized,
  } = useLocalStorage<StudySettings>(STORAGE_KEYS.settings);

  const form = useForm<StudySettings>({
    defaultValues: {
      backgroundImage: "",
      hours: 0,
      minutes: 0,
      weeklyHours: 0,
    },
  });

  const countdown = useCountdown({
    storageKey: STORAGE_KEYS.timeLeft,
    getInitialSeconds: readTimeLeft,
    onElapsed: logElapsedStudyTime,
  });

  useWeeklyTopUp({ enabled: isStudyWithMeInitialized });

  const onSubmit = (data: StudySettings) => {
    const previous = studyWithMe;
    const next: StudySettings = {
      ...data,
      hours: toNonNegativeNumber(data.hours),
      minutes: toNonNegativeNumber(data.minutes),
      weeklyHours: sanitizeWeeklyHours(data.weeklyHours),
    };

    setStudyWithMeStorage({ key: STORAGE_KEYS.settings, value: next });

    // Only a changed balance resets the bank; saving a new background or
    // weekly target must not wipe accumulated weekly hours.
    if (isBalanceChanged(previous, next)) {
      countdown.setIsRunning(false);
      countdown.setSeconds(settingsToSeconds(next));
    }

    if (Number(previous?.weeklyHours ?? 0) !== next.weeklyHours) {
      writeStorage(
        STORAGE_KEYS.weeklyTopUp,
        setWeeklyTarget(
          readStorage<WeeklyTopUpState>(STORAGE_KEYS.weeklyTopUp),
          next.weeklyHours ?? 0,
          new Date(),
        ),
      );
    }

    setActionPopoverOpen(false);
  };

  const backgroundImage =
    isStudyWithMeInitialized && studyWithMe?.backgroundImage
      ? studyWithMe.backgroundImage
      : DEFAULT_BG;

  useEffect(() => {
    document.title = `${countdown.display} | ${BASE_TITLE}`;
  }, [countdown.display]);

  return {
    actionPopoverOpen,
    setActionPopoverOpen,
    studyWithMe,
    isStudyWithMeInitialized,
    form,
    countdown,
    onSubmit,
    backgroundImage,
  };
};
