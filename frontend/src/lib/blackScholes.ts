// Abramowitz & Stegun 7.1.26 approximation, ~1e-7 max error — plenty for a
// display-only probability estimate.
function erf(x: number): number {
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const p = 0.3275911;
  const t = 1 / (1 + p * ax);
  const y = 1 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-ax * ax);
  return sign * y;
}

export function normCdf(x: number): number {
  return 0.5 * (1 + erf(x / Math.SQRT2));
}

// Risk-neutral probability this option finishes in the money, mirroring the
// same d1/d2 the backend's Black-Scholes pricer uses (backend/app/pricing/black_scholes.py).
export function probabilityITM(
  optionType: "call" | "put",
  spot: number,
  strike: number,
  sigma: number,
  years: number,
  riskFreeRate: number,
  dividendYield: number
): number {
  const T = Math.max(years, 1e-6);
  const s = Math.max(sigma, 1e-6);
  const d1 = (Math.log(spot / strike) + (riskFreeRate - dividendYield + (s * s) / 2) * T) / (s * Math.sqrt(T));
  const d2 = d1 - s * Math.sqrt(T);
  return optionType === "call" ? normCdf(d2) : normCdf(-d2);
}

export function probabilityWorthless(
  optionType: "call" | "put",
  spot: number,
  strike: number,
  sigma: number,
  years: number,
  riskFreeRate: number,
  dividendYield: number
): number {
  return 1 - probabilityITM(optionType, spot, strike, sigma, years, riskFreeRate, dividendYield);
}
