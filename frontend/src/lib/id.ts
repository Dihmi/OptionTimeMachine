// crypto.randomUUID() only exists in secure contexts (HTTPS or localhost) —
// it's undefined on mobile browsers loading the app over plain HTTP via a
// LAN IP. This falls back to a simple, dependency-free unique-enough id.
export function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
