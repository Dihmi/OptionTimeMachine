import { useEffect, useRef } from "react";
import {
  createChart,
  createSeriesMarkers,
  CandlestickSeries,
  LineSeries,
  LineStyle,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useChartColors } from "@/lib/theme";
import { sma } from "@/lib/indicators";
import type { Candle, RevealPoint } from "@/lib/types";

function toTime(dateStr: string): UTCTimestamp {
  return (Date.parse(`${dateStr}T00:00:00Z`) / 1000) as UTCTimestamp;
}

// lightweight-charts spaces bars by index, not by elapsed calendar time — a
// single future point with nothing in between would render as "the next
// bar," i.e. right next to the last candle, regardless of how many real
// days out it actually is. We approximate the missing trading days with
// business-day placeholders so the expiry marker lands the correct visual
// distance away.
function businessDaysAfter(startDate: string, endDate: string): UTCTimestamp[] {
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  const days: UTCTimestamp[] = [];
  const cursor = new Date(start);
  cursor.setUTCDate(cursor.getUTCDate() + 1);
  while (cursor <= end) {
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) {
      days.push((cursor.getTime() / 1000) as UTCTimestamp);
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  if (days.length === 0 || days[days.length - 1] !== toTime(endDate)) {
    days.push(toTime(endDate));
  }
  return days;
}

export function PriceChart({
  history,
  decisionDate,
  revealPath,
  playToken,
  previewStrike,
  previewExpiryDate,
  showMovingAverages = true,
  onRevealDone,
}: {
  history: Candle[];
  decisionDate: string;
  revealPath?: RevealPoint[] | null;
  playToken?: number;
  previewStrike?: number | null;
  previewExpiryDate?: string | null;
  showMovingAverages?: boolean;
  onRevealDone?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const candleSeriesRef = useRef<ISeriesApi<"Candlestick"> | null>(null);
  const revealSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const expiryAnchorSeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const sma20SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const sma50SeriesRef = useRef<ISeriesApi<"Line"> | null>(null);
  const markersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const expiryMarkersRef = useRef<ISeriesMarkersPluginApi<Time> | null>(null);
  const strikeLineRef = useRef<IPriceLine | null>(null);
  const colors = useChartColors();

  // Create the chart once on mount; never recreated (theme changes are
  // applied in-place below) so data survives a theme toggle.
  useEffect(() => {
    if (!containerRef.current) return;
    const chart = createChart(containerRef.current, {
      timeScale: { timeVisible: false, rightOffset: 6 },
      rightPriceScale: { scaleMargins: { top: 0.18, bottom: 0.18 } },
      crosshair: { mode: 0 },
      handleScroll: false,
      handleScale: false,
      autoSize: true,
    });
    // lastValueVisible is off: the floating price label would otherwise sit
    // at the exact same point as the "Decision" marker (the last bar) and
    // constantly collide with it. Spot price is already shown prominently
    // above the chart.
    const candles = chart.addSeries(CandlestickSeries, { borderVisible: false, lastValueVisible: false });
    const reveal = chart.addSeries(LineSeries, {
      lineWidth: 3,
      lastValueVisible: true,
      priceLineVisible: false,
    });
    // Invisible series used purely to anchor a marker (and extend the time
    // axis) at the expiry date, which has no candle of its own during the
    // decision phase.
    const expiryAnchor = chart.addSeries(LineSeries, {
      lineVisible: false,
      lastValueVisible: false,
      priceLineVisible: false,
      crosshairMarkerVisible: false,
    });
    // Thin, muted overlay lines — secondary context, shouldn't compete with
    // the candles or the decision/expiry/strike markers.
    const sma20 = chart.addSeries(LineSeries, {
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });
    const sma50 = chart.addSeries(LineSeries, {
      lineWidth: 1,
      priceLineVisible: false,
      lastValueVisible: false,
      crosshairMarkerVisible: false,
    });
    chartRef.current = chart;
    candleSeriesRef.current = candles;
    revealSeriesRef.current = reveal;
    expiryAnchorSeriesRef.current = expiryAnchor;
    sma20SeriesRef.current = sma20;
    sma50SeriesRef.current = sma50;
    markersRef.current = createSeriesMarkers(candles, []);
    expiryMarkersRef.current = createSeriesMarkers(expiryAnchor, []);

    return () => {
      chart.remove();
      chartRef.current = null;
      candleSeriesRef.current = null;
      revealSeriesRef.current = null;
      expiryAnchorSeriesRef.current = null;
      sma20SeriesRef.current = null;
      sma50SeriesRef.current = null;
      markersRef.current = null;
      expiryMarkersRef.current = null;
      strikeLineRef.current = null;
    };
  }, []);

  // Re-apply theme colors in place whenever the theme changes.
  useEffect(() => {
    chartRef.current?.applyOptions({
      layout: { background: { color: "transparent" }, textColor: colors.text, fontFamily: "Inter, sans-serif" },
      grid: { vertLines: { color: colors.grid }, horzLines: { color: colors.grid } },
      rightPriceScale: { borderColor: colors.grid },
      timeScale: { borderColor: colors.grid },
    });
    candleSeriesRef.current?.applyOptions({
      upColor: colors.up,
      downColor: colors.down,
      wickUpColor: colors.up,
      wickDownColor: colors.down,
    });
    revealSeriesRef.current?.applyOptions({ color: colors.violet });
    strikeLineRef.current?.applyOptions({ color: colors.amber });
    sma20SeriesRef.current?.applyOptions({ color: colors.sma20 });
    sma50SeriesRef.current?.applyOptions({ color: colors.sma50 });
  }, [colors]);

  useEffect(() => {
    if (!candleSeriesRef.current || !chartRef.current) return;
    candleSeriesRef.current.setData(
      history.map((c) => ({
        time: toTime(c.date),
        open: c.open,
        high: c.high,
        low: c.low,
        close: c.close,
      }))
    );
    markersRef.current?.setMarkers([
      {
        time: toTime(decisionDate),
        position: "belowBar",
        color: colors.cyan,
        shape: "arrowUp",
      },
    ]);
    revealSeriesRef.current?.setData([]);
    expiryAnchorSeriesRef.current?.setData([]);
    expiryMarkersRef.current?.setMarkers([]);
    if (strikeLineRef.current && candleSeriesRef.current) {
      candleSeriesRef.current.removePriceLine(strikeLineRef.current);
      strikeLineRef.current = null;
    }
    chartRef.current.timeScale().fitContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [history, decisionDate, colors.cyan]);

  // Moving-average overlay — kept in its own effect (rather than folded into
  // the scenario-load effect above) so toggling it on/off doesn't also wipe
  // the reveal path, expiry anchor/marker, or strike line, which have
  // nothing to do with the SMA display.
  useEffect(() => {
    if (!chartRef.current) return;
    if (showMovingAverages) {
      const closes = history.map((c) => c.close);
      const sma20Values = sma(closes, 20);
      const sma50Values = sma(closes, 50);
      const sma20Data = history
        .map((c, i) => ({ time: toTime(c.date), value: sma20Values[i] }))
        .filter((p): p is { time: UTCTimestamp; value: number } => p.value !== null);
      const sma50Data = history
        .map((c, i) => ({ time: toTime(c.date), value: sma50Values[i] }))
        .filter((p): p is { time: UTCTimestamp; value: number } => p.value !== null);
      sma20SeriesRef.current?.setData(sma20Data);
      sma50SeriesRef.current?.setData(sma50Data);
    } else {
      sma20SeriesRef.current?.setData([]);
      sma50SeriesRef.current?.setData([]);
    }
  }, [history, showMovingAverages]);

  // Marker at the (expiry date, strike price) intersection, so the user can
  // see exactly where the stock needs to be for the trade to matter. Falls
  // back to the last known close (as a pure date marker) before a strike is
  // chosen, since only the expiry is known at that point.
  useEffect(() => {
    if (!expiryAnchorSeriesRef.current || !expiryMarkersRef.current || !chartRef.current) return;
    if (!previewExpiryDate) {
      expiryAnchorSeriesRef.current.setData([]);
      expiryMarkersRef.current.setMarkers([]);
      return;
    }
    const lastClose = history[history.length - 1]?.close;
    const anchorValue = previewStrike ?? lastClose;
    if (anchorValue == null) return;
    const spacerDays = businessDaysAfter(decisionDate, previewExpiryDate);
    expiryAnchorSeriesRef.current.setData(
      spacerDays.map((time, i) => ({
        time,
        value: i === spacerDays.length - 1 ? anchorValue : lastClose,
      }))
    );
    expiryMarkersRef.current.setMarkers([
      {
        time: toTime(previewExpiryDate),
        position: "inBar",
        color: colors.pink,
        shape: "circle",
      },
    ]);
    chartRef.current.timeScale().fitContent();
  }, [previewExpiryDate, previewStrike, history, decisionDate, colors.pink]);

  // Horizontal reference line at the selected strike price.
  useEffect(() => {
    const series = candleSeriesRef.current;
    if (!series) return;
    if (previewStrike == null) {
      if (strikeLineRef.current) {
        series.removePriceLine(strikeLineRef.current);
        strikeLineRef.current = null;
      }
      return;
    }
    if (strikeLineRef.current) {
      strikeLineRef.current.applyOptions({
        price: previewStrike,
        title: "",
      });
    } else {
      strikeLineRef.current = series.createPriceLine({
        price: previewStrike,
        color: colors.amber,
        lineWidth: 2,
        lineStyle: LineStyle.Dashed,
        axisLabelVisible: true,
        title: "",
      });
    }
  }, [previewStrike, colors.amber]);

  useEffect(() => {
    if (!revealPath || revealPath.length === 0 || !revealSeriesRef.current) return;
    const series = revealSeriesRef.current;
    series.setData([]);

    const first = history[history.length - 1];
    const points = [
      { time: toTime(decisionDate), value: first?.close ?? revealPath[0].close },
      ...revealPath.map((p) => ({ time: toTime(p.date), value: p.close })),
    ];

    let i = 0;
    let cancelled = false;
    const step = () => {
      if (cancelled) return;
      if (i >= points.length) {
        onRevealDone?.();
        return;
      }
      series.update(points[i]);
      chartRef.current?.timeScale().fitContent();
      i += 1;
      const delay = Math.max(20, Math.min(90, 1600 / points.length));
      window.setTimeout(step, delay);
    };
    step();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playToken]);

  return <div ref={containerRef} className="h-full w-full" />;
}
