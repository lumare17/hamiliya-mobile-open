export const LAUNCH_DURATION_MS = 2200;

// A shared monotonic clock keeps a delayed JS bundle from restarting the cover.
export function resolveLaunchStart(previous: number | undefined, now: number) {
  return typeof previous === "number" &&
    Number.isFinite(previous) &&
    previous >= 0 &&
    previous <= now
    ? previous
    : now;
}

export function remainingLaunchTime(startedAt: number, now: number) {
  return Math.ceil(
    Math.max(0, LAUNCH_DURATION_MS - Math.max(0, now - startedAt)),
  );
}
