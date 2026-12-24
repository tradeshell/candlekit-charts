import type { DrawingPoint, DrawingToolId } from "./types";

export type PositionTool = "LongPosition" | "ShortPosition";

/** The four persisted handles used by the position tools. */
export const POSITION_POINT = {
  entryLeft: 0,
  entryRight: 1,
  target: 2,
  stop: 3,
} as const;

export function isPositionTool(tool: DrawingToolId): tool is PositionTool {
  return tool === "LongPosition" || tool === "ShortPosition";
}

/**
 * Build a position from the two clicks used by the existing toolbar. The second
 * click supplies the distance and the right boundary. Target and stop are placed
 * that far on either side of the entry, on the sides the tool implies, whether
 * the second click landed above or below it.
 */
export function createPositionPoints(tool: PositionTool, first: DrawingPoint, second: DrawingPoint): DrawingPoint[] {
  const distance = Math.abs(second.price - first.price) || Math.max(Math.abs(first.price) * 0.01, 0.01);
  const up = tool === "LongPosition" ? distance : -distance;

  return [
    { ...first },
    { ...second, price: first.price },
    { ...first, price: first.price + up },
    { ...first, price: first.price - up },
  ];
}

/** Normalize legacy two-point position drawings without changing their storage until edited. */
export function positionPoints(tool: PositionTool, points: readonly DrawingPoint[]): DrawingPoint[] {
  if (points.length >= 4) return points.slice(0, 4).map((point) => ({ ...point }));
  if (points.length >= 2) return createPositionPoints(tool, points[0]!, points[1]!);
  return points.map((point) => ({ ...point }));
}

export interface PositionMetrics {
  entry: number;
  target: number;
  stop: number;
  targetPercent: number;
  stopPercent: number;
  riskReward: number;
}

export function positionMetrics(tool: PositionTool, points: readonly DrawingPoint[]): PositionMetrics | null {
  const normalized = positionPoints(tool, points);
  if (normalized.length < 4) return null;
  const entry = normalized[POSITION_POINT.entryLeft]!.price;
  const target = normalized[POSITION_POINT.target]!.price;
  const stop = normalized[POSITION_POINT.stop]!.price;
  const reward = Math.abs(target - entry);
  const risk = Math.abs(entry - stop);
  return {
    entry,
    target,
    stop,
    targetPercent: entry === 0 ? 0 : reward / Math.abs(entry) * 100,
    stopPercent: entry === 0 ? 0 : risk / Math.abs(entry) * 100,
    riskReward: risk === 0 ? 0 : reward / risk,
  };
}
