import type { DecisionRequest, RevealResponse, Scenario, TickerInfo } from "./types";

// In local dev, Vite's server.proxy forwards /api to localhost:8010 (see
// vite.config.ts), so a relative path works. In production the frontend and
// backend are separate deployments with different domains, so this must be
// set at build time to the backend's full URL.
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.detail ?? `Request failed: ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  newScenario: () => request<Scenario>("/scenario/new"),
  tickers: () => request<TickerInfo[]>("/tickers"),
  reveal: (req: DecisionRequest) =>
    request<RevealResponse>("/decision/reveal", {
      method: "POST",
      body: JSON.stringify(req),
    }),
};
