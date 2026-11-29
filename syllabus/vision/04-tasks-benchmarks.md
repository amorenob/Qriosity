# 04 — Tasks & Benchmarks

> Pillar D, the experimentation core. Organized by task, each with a **leaderboard + experiment log**. The metric explainers are some of the most reusable interactives on the site — every practitioner mixes up mAP at some point. Source canon: COCO/ImageNet/ADE20K eval protocols, Szeliski ch. 6, papers-with-code conventions.

## Ch. 1 — The experiment mindset

- [ ] **What makes a benchmark trustworthy** — fixed dataset/split, hardware, precision, version, date.
- [ ] **Reproducible experiment entries** — the recipe = env + command + data file (the "lab notebook").
- [ ] **Train/val/test discipline; leakage; cross-validation.**
- [ ] **Statistical significance** — variance across seeds, confidence intervals on metrics.
  - 📊 `SeedSpread` — plot the same model's metric across N seeds with error bars. **Aha:** a 0.2-point "win" can be noise.

## Ch. 2 — Metrics explainers (the reusable core)

- [ ] **Confusion matrix; accuracy, precision, recall, F1, specificity.**
  - 🎬 `ConfusionMatrix` — slide the decision threshold; watch TP/FP/FN/TN and the derived metrics update. **Aha:** precision/recall trade off against each other.
- [ ] **ROC & PR curves; AUC; average precision.**
  - 🎬 `PrecisionRecallCurve` — drag the threshold along a PR/ROC curve; show the operating point. **Aha:** AP is the area under PR.
- [ ] **IoU (Jaccard)** — the overlap metric behind detection & segmentation.
  - 🎬 `IoUExplorer` — drag two boxes; the intersection/union regions and the IoU value update live. **Aha:** "0.5 IoU" looks looser than people expect.
- [ ] **mAP, AP@50, AP@[.50:.95], per-scale AP** — the COCO protocol, demystified.
  - 🎞️ `mAPWalkthrough` — step: match predictions↔GT by IoU → sort by confidence → PR curve → AP → average over classes & IoU thresholds. **Aha:** mAP is a *stack* of averages.
- [ ] **Non-max suppression** — how duplicate boxes are pruned (also a model component).
  - 🎬 `NMSDemo` — show overlapping detections; slide the IoU threshold; watch suppression; toggle soft-NMS. **Aha:** the threshold trades duplicates vs missed neighbors.
- [ ] **Segmentation metrics** — pixel accuracy, mean IoU, Dice, boundary-F; PQ for panoptic.
- [ ] **Throughput vs latency, FPS, batch effects** — system metrics (bridge to Hardware).
  - 📊 `LatencyThroughput` — show how batching raises throughput but also latency. **Aha:** they're different axes.

## Ch. 3 — Image classification

- [ ] **Top-1/Top-5; ImageNet-1k/21k; long-tail; fine-grained.**
- [ ] **Robustness benchmarks** — ImageNet-C/-A/-R, calibration (ECE, reliability diagrams).
  - 🎬 `ReliabilityDiagram` — show confidence vs accuracy bins; over/under-confidence. **Aha:** models are often overconfident.
- 📊 `Leaderboard` + `ModelCompare` for this task.

## Ch. 4 — Object detection

- [ ] **Datasets** — COCO, Pascal VOC, Objects365, LVIS (long-tail).
- [ ] **Metrics** — see Ch. 2 (mAP/AP variants, NMS).
- [ ] **The speed/accuracy frontier.**
  - 📊 `ParetoScatter` ✅ (`ParetoMini`) — mAP vs FPS; hover a model; toggle hardware/precision.

## Ch. 5 — Segmentation (all kinds)

- [ ] **Semantic / instance / panoptic** — definitions & where they diverge.
  - 🎬 `SegTaskToggle` — same scene shown as semantic vs instance vs panoptic labels. **Aha:** the difference, at a glance.
- [ ] **Datasets** — ADE20K, Cityscapes, COCO-Stuff, Mapillary.

## Ch. 6 — Keypoints & pose

- [ ] **2D human pose** — COCO keypoints, OKS metric; top-down vs bottom-up.
  - 🎬 `PoseSkeleton` — show predicted keypoints + skeleton; perturb a joint to see OKS drop. **Aha:** OKS is IoU for points.
- [ ] **3D pose & hand/face landmarks; animal pose.**

## Ch. 7 — Tracking (bridge to Motion & Video)

- [ ] **Single & multi-object tracking** — SORT/DeepSORT/ByteTrack; the tracking-by-detection paradigm.
- [ ] **Metrics** — MOTA, IDF1, HOTA.
  - 📊 `TrackingMetrics` — animate ID switches and show how each metric reacts. **Aha:** HOTA balances detection + association.

## Ch. 8 — OCR & document AI

- [ ] **Text detection + recognition** — CTC, attention decoders; scene text vs documents.
- [ ] **Metrics** — CER/WER, end-to-end F1; layout analysis.

## Ch. 9 — Depth, geometry & beyond (bridge to Geometry/3D)

- [ ] **Monocular & stereo depth estimation** — metrics: AbsRel, RMSE, δ-thresholds.
- [ ] **Surface normals, optical flow (EPE), 3D detection (nuScenes/KITTI).**

## Ch. 10 — Specialized tasks

- [ ] **Anomaly / defect detection** — MVTec-AD; AUROC, per-region overlap.
- [ ] **Image retrieval & re-ID** — mAP, CMC/rank-k.
- [ ] **Super-resolution & restoration** — PSNR, SSIM, LPIPS (perceptual).
  - 🎬 `PsnrSsimLpips` — degrade an image; show the three metrics disagreeing. **Aha:** pixel metrics ≠ perceptual quality.
- [ ] **Medical/satellite/industrial domains** — domain-specific protocols & gotchas.

## Ch. 11 — Datasets index (cross-cutting)

- [ ] **Catalog** — ImageNet, COCO, ADE20K, Cityscapes, Open Images, LAION, etc.: size, license, splits, known issues.
  - 📊 `DatasetCards` — filterable cards (modality, size, license, task).
- [ ] **Data quality, label noise, bias & dataset documentation (datasheets).**
