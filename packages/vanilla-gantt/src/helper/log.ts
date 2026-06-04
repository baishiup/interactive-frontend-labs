const Log = {
  error(...args: unknown[]) {
    console.error("[vanilla-gantt]", ...args);
  },
  warn(...args: unknown[]) {
    console.warn("[vanilla-gantt]", ...args);
  },
  info(...args: unknown[]) {
    console.info("[vanilla-gantt]", ...args);
  },
};

export default Log;
