/* ============================================================
   VisionLab — experiment log (the "heartbeat")
   Ported from the design prototype (cvexps/project/data.jsx).
   ============================================================ */

export interface Experiment {
  id: string;
  title: string;
  task: string;
  hw: string;
  date: string;
  delta: string;
  up: boolean;
}

export const EXPERIMENTS: Experiment[] = [
  { id: 'yolo26-seg-test', title: 'YOLOv26-seg vs YOLOv11-seg on COCO', task: 'Instance seg', hw: 'RTX 4090', date: 'Feb 1, 2026', delta: '+3.2 mAP', up: true },
  { id: 'rfdetr-jetson', title: 'RF-DETR on Jetson Orin Nano — INT8', task: 'Detection', hw: 'Orin Nano', date: 'Jan 24, 2026', delta: '38 FPS', up: true },
  { id: 'sam2-latency', title: 'SAM2 prompt latency across precisions', task: 'Segmentation', hw: 'RTX 4090', date: 'Jan 18, 2026', delta: '−41% lat', up: true },
  { id: 'convnext-ptq', title: 'ConvNeXt-T PTQ accuracy cliff', task: 'Classification', hw: 'A100', date: 'Jan 9, 2026', delta: '−0.6 top-1', up: false },
];
