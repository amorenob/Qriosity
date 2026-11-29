/* ============================================================
   VisionLab — the six content pillars (taxonomy skeleton)
   Ported from the design prototype (cvexps/project/data.jsx).
   ============================================================ */

export interface Pillar {
  id: string;
  letter: string;
  name: string;
  blurb: string;
  chapters: number;
  articles: number;
  accent: string;
  topics: string[];
  /** route the pillar card / nav link resolves to */
  href: string;
}

export const PILLARS: Pillar[] = [
  {
    id: 'foundations', letter: 'A', name: 'Foundations',
    blurb: 'Images, sampling, classic operators, convolution, frequency domain — the solid base before deep learning.',
    chapters: 7, articles: 24, accent: '#4f46e5',
    topics: ['Digital images', 'Sampling & quantization', 'Gaussian · Sobel · Laplacian', 'Convolution & correlation', 'Fourier basics', 'SIFT / ORB / Hough'],
    href: '/foundations',
  },
  {
    id: 'deep-learning', letter: 'B', name: 'Deep Learning for Vision',
    blurb: 'From the neuron to backprop to optimizers, losses, normalization and the training dynamics that make it all work.',
    chapters: 6, articles: 19, accent: '#0d9488',
    topics: ['MLP → why convolutions', 'Backpropagation', 'SGD · Adam · schedulers', 'CE · focal · IoU · dice', 'Augmentation & regularization', 'Transfer & fine-tuning'],
    href: '/deep-learning',
  },
  {
    id: 'architectures', letter: 'C', name: 'Architectures',
    blurb: 'The backbone library. Every architecture is a navigable diagram — click a layer, read its tensor shape, params and FLOPs.',
    chapters: 8, articles: 31, accent: '#b45309',
    topics: ['ResNet · ConvNeXt · MobileNet', 'ViT · Swin · DeiT', 'YOLO family · RT-DETR', 'U-Net · Mask R-CNN · SAM', 'FPN / PAN necks', 'CLIP · DINOv2 · VLMs'],
    href: '/architectures',
  },
  {
    id: 'tasks', letter: 'D', name: 'Tasks & Benchmarks',
    blurb: 'The experimentation core. Each task carries a live leaderboard and a log of reproducible experiment entries.',
    chapters: 9, articles: 28, accent: '#be123c',
    topics: ['Classification · detection', 'Segmentation (all kinds)', 'Pose · tracking · OCR', 'mAP · IoU · AP50:95 · FPS', 'COCO · ImageNet · ADE20K', 'Experiment logs'],
    href: '/tasks',
  },
  {
    id: 'deploy', letter: 'E', name: 'Deployment & Optimization',
    blurb: 'Get models off the workstation: export formats, quantization, pruning, distillation, serving, throughput vs latency.',
    chapters: 5, articles: 16, accent: '#7c3aed',
    topics: ['ONNX · TensorRT · CoreML', 'PTQ & QAT quantization', 'Pruning & distillation', 'Triton · ONNX Runtime', 'Throughput vs latency'],
    href: '/deploy',
  },
  {
    id: 'hardware', letter: 'F', name: 'Hardware',
    blurb: 'GPUs, TPUs and the edge: Jetson, Coral, Hailo, Rockchip. A model × device matrix of FPS, power and cost.',
    chapters: 4, articles: 14, accent: '#0369a1',
    topics: ['Datacenter vs consumer GPUs', 'Jetson · Coral · Hailo', 'Mobile & RPi NPUs', 'Selection guide', 'Model × device matrix'],
    href: '/hardware',
  },
];
