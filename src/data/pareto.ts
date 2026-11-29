/* ============================================================
   VisionLab — Pareto data: mask mAP vs FPS for the featured chart
   Ported from the design prototype (cvexps/project/data.jsx).
   ============================================================ */

export interface ParetoPoint {
  model: string;
  map: number;
  fps: number;
  params: number;
  frontier: boolean;
}

export const PARETO: ParetoPoint[] = [
  { model: 'YOLOv26-n', map: 41.2, fps: 312, params: 3.1, frontier: true },
  { model: 'YOLOv26-s', map: 46.8, fps: 224, params: 9.4, frontier: true },
  { model: 'YOLOv26-m', map: 51.3, fps: 142, params: 22.4, frontier: true },
  { model: 'RF-DETR-b', map: 53.1, fps: 96, params: 29.0, frontier: true },
  { model: 'YOLOv11-m', map: 49.7, fps: 138, params: 22.4, frontier: false },
  { model: 'RT-DETR-l', map: 53.0, fps: 74, params: 32.0, frontier: false },
  { model: 'Faster R-CNN', map: 42.0, fps: 26, params: 41.5, frontier: false },
  { model: 'DETR-R50', map: 42.0, fps: 28, params: 41.0, frontier: false },
];
