// Shared cold-start clock; a delayed watchdog must preserve a React fallback.
if (typeof window.__hamiliyaLaunchStartedAt !== "number") {
  const now = performance.now();
  const firstPaint = performance.getEntriesByName("first-contentful-paint")[0];
  window.__hamiliyaLaunchStartedAt = firstPaint ? firstPaint.startTime : now;
}

// Recovery remains available if JS or fonts take unusually long to load.
function watchLaunch() {
  const retry = document.getElementById("launch-retry");
  retry?.addEventListener("click", () => window.location.reload());
  window.setTimeout(() => {
    const recovery = document.getElementById("launch-recovery");
    if (recovery) recovery.hidden = false;
  }, 12000);
}
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", watchLaunch, { once: true });
else watchLaunch();
