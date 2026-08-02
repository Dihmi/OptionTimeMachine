import type { DecisionRequest, RevealResponse, Scenario, TickerInfo } from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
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
