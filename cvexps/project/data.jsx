/* ============================================================
   VisionLab — content data
   ============================================================ */

const PILLARS = [
  {
    id: 'foundations', letter: 'A', name: 'Foundations',
    blurb: 'Images, sampling, classic operators, convolution, frequency domain — the solid base before deep learning.',
    chapters: 7, articles: 24, accent: '#4f46e5',
    topics: ['Digital images', 'Sampling & quantization', 'Gaussian · Sobel · Laplacian', 'Convolution & correlation', 'Fourier basics', 'SIFT / ORB / Hough'],
  },
  {
    id: 'deep-learning', letter: 'B', name: 'Deep Learning for Vision',
    blurb: 'From the neuron to backprop to optimizers, losses, normalization and the training dynamics that make it all work.',
    chapters: 6, articles: 19, accent: '#0d9488',
    topics: ['MLP → why convolutions', 'Backpropagation', 'SGD · Adam · schedulers', 'CE · focal · IoU · dice', 'Augmentation & regularization', 'Transfer & fine-tuning'],
  },
  {
    id: 'architectures', letter: 'C', name: 'Architectures',
    blurb: 'The backbone library. Every architecture is a navigable diagram — click a layer, read its tensor shape, params and FLOPs.',
    chapters: 8, articles: 31, accent: '#b45309',
    topics: ['ResNet · ConvNeXt · MobileNet', 'ViT · Swin · DeiT', 'YOLO family · RT-DETR', 'U-Net · Mask R-CNN · SAM', 'FPN / PAN necks', 'CLIP · DINOv2 · VLMs'],
  },
  {
    id: 'tasks', letter: 'D', name: 'Tasks & Benchmarks',
    blurb: 'The experimentation core. Each task carries a live leaderboard and a log of reproducible experiment entries.',
    chapters: 9, articles: 28, accent: '#be123c',
    topics: ['Classification · detection', 'Segmentation (all kinds)', 'Pose · tracking · OCR', 'mAP · IoU · AP50:95 · FPS', 'COCO · ImageNet · ADE20K', 'Experiment logs'],
  },
  {
    id: 'deploy', letter: 'E', name: 'Deployment & Optimization',
    blurb: 'Get models off the workstation: export formats, quantization, pruning, distillation, serving, throughput vs latency.',
    chapters: 5, articles: 16, accent: '#7c3aed',
    topics: ['ONNX · TensorRT · CoreML', 'PTQ & QAT quantization', 'Pruning & distillation', 'Triton · ONNX Runtime', 'Throughput vs latency'],
  },
  {
    id: 'hardware', letter: 'F', name: 'Hardware',
    blurb: 'GPUs, TPUs and the edge: Jetson, Coral, Hailo, Rockchip. A model × device matrix of FPS, power and cost.',
    chapters: 4, articles: 14, accent: '#0369a1',
    topics: ['Datacenter vs consumer GPUs', 'Jetson · Coral · Hailo', 'Mobile & RPi NPUs', 'Selection guide', 'Model × device matrix'],
  },
];

const EXPERIMENTS = [
  { id: 'yolo26-seg-test', title: 'YOLOv26-seg vs YOLOv11-seg on COCO', task: 'Instance seg', hw: 'RTX 4090', date: 'Feb 1, 2026', delta: '+3.2 mAP', up: true },
  { id: 'rfdetr-jetson', title: 'RF-DETR on Jetson Orin Nano — INT8', task: 'Detection', hw: 'Orin Nano', date: 'Jan 24, 2026', delta: '38 FPS', up: true },
  { id: 'sam2-latency', title: 'SAM2 prompt latency across precisions', task: 'Segmentation', hw: 'RTX 4090', date: 'Jan 18, 2026', delta: '−41% lat', up: true },
  { id: 'convnext-ptq', title: 'ConvNeXt-T PTQ accuracy cliff', task: 'Classification', hw: 'A100', date: 'Jan 9, 2026', delta: '−0.6 top-1', up: false },
];

/* Pareto data: mAP vs FPS for the featured detection chart */
const PARETO = [
  { model: 'YOLOv26-n', map: 41.2, fps: 312, params: 3.1, frontier: true },
  { model: 'YOLOv26-s', map: 46.8, fps: 224, params: 9.4, frontier: true },
  { model: 'YOLOv26-m', map: 51.3, fps: 142, params: 22.4, frontier: true },
  { model: 'RF-DETR-b', map: 53.1, fps: 96, params: 29.0, frontier: true },
  { model: 'YOLOv11-m', map: 49.7, fps: 138, params: 22.4, frontier: false },
  { model: 'RT-DETR-l', map: 53.0, fps: 74, params: 32.0, frontier: false },
  { model: 'Faster R-CNN', map: 42.0, fps: 26, params: 41.5, frontier: false },
  { model: 'DETR-R50', map: 42.0, fps: 28, params: 41.0, frontier: false },
];

/* Glossary terms used for hover-links in prose */
const GLOSSARY = {
  stride: 'The step size the kernel moves between applications. Stride 2 halves the output resolution.',
  padding: 'Extra border pixels (often zeros) added so the kernel can sit on edge pixels, controlling output size.',
  'receptive field': 'The region of the input that influences a single output value. It grows with depth, stride and dilation.',
  'feature map': 'The output of applying a kernel across an input — one channel of activations.',
  dilation: 'Spacing inserted between kernel taps, enlarging the receptive field without adding parameters.',
  kernel: 'A small matrix of learnable (or fixed) weights slid across the input; also called a filter.',
};

Object.assign(window, { PILLARS, EXPERIMENTS, PARETO, GLOSSARY });
