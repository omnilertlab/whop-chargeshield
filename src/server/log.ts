// Structured JSON logging (workers-best-practices).
// One JSON line per event: {"service":"chargeshield","level":"error",
// "event":"...","message":"...","error":"..."}. No secrets, no webhook
// URLs, no tokens — only event names and safe error messages.

export function logError(event: string, err?: unknown, extra?: Record<string, unknown>): void {
  const entry: Record<string, unknown> = {
    service: "chargeshield",
    level: "error",
    event,
    at: new Date().toISOString(),
  };
  if (err instanceof Error) entry.error = err.message;
  else if (typeof err === "string") entry.error = err;
  if (extra) Object.assign(entry, extra);
  console.error(JSON.stringify(entry));
}

export function logInfo(event: string, extra?: Record<string, unknown>): void {
  const entry: Record<string, unknown> = {
    service: "chargeshield",
    level: "info",
    event,
    at: new Date().toISOString(),
  };
  if (extra) Object.assign(entry, extra);
  console.log(JSON.stringify(entry));
}
