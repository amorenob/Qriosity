/* ============================================================
   Pareto frontier computation for accuracy vs throughput
   detector benchmarks.
   ============================================================ */

import type { ParetoPoint } from '../../data/pareto';

/** Compute the upper-right Pareto frontier (maximize both fps and map), sorted by fps ascending. */
export function computeParetoFrontier(points: ParetoPoint[]): ParetoPoint[] {
  const sortedDescFps = [...points].sort((a, b) => b.fps - a.fps || b.map - a.map);
  const frontier: ParetoPoint[] = [];
  let bestMap = -Infinity;
  for (const pt of sortedDescFps) {
    if (pt.map > bestMap) {
      frontier.push(pt);
      bestMap = pt.map;
    }
  }
  return frontier.sort((a, b) => a.fps - b.fps);
}
