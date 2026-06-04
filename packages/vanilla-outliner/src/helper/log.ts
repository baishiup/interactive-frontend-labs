export default {
  info: (...args: unknown[]) => console.info("[outliner]", ...args),
  warn: (...args: unknown[]) => console.warn("[outliner]", ...args),
  error: (...args: unknown[]) => console.error("[outliner]", ...args),
};
