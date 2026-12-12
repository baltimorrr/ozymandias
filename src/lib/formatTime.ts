const pad = (value: number) => String(value).padStart(2, "0");

/**
 * Formats seconds as HH:MM:SS with unbounded hours (e.g. "1000:00:00").
 * Negative values mean overtime (studied beyond the bank) and get a "+" prefix.
 */
export const formatSecondsToHMS = (seconds: number) => {
  const total = Math.floor(Math.abs(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const sign = seconds < 0 ? "+" : "";
  return `${sign}${pad(hours)}:${pad(minutes)}:${pad(secs)}`;
};
