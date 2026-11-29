# Computer Vision Knowledge Base — Design Document

> **Status:** Draft v1 (design / scoping session)
> **Decided this session:** Stack = Astro + MDX + React islands · Audience = Beginner → Advanced (progressive disclosure) · Benchmarks = static JSON/YAML data files · Deliverable = this design doc
> **Out of scope for now:** Per-chapter content scoping (separate session)

---

## 1. Vision & Positioning

A modern, experimentation-first computer vision knowledge base: the place where someone can learn CV from "what is an image / a convolution" all the way to "here's the YOLOv26-seg vs RF-DETR latency/mAP tradeoff on my Jetson Orin." Three things make it different from existing resources (PyImageSearch, Papers With Code, fast.ai, distill.pub):

1. **Interactive-by-default.** Concepts like stride, convolution, backprop, gradient descent are explorable widgets, not static diagrams. Architectures are navigable graphs.
2. **Reproducible experimentation.** Every benchmark/leaderboard is backed by a versioned data file + a documented experiment recipe ("YOLO26-seg test"), not a screenshot.
3. **Full-stack CV.** Theory → architectures → training → benchmarks → deployment → edge hardware, under one taxonomy, kept fresh.

### Editorial principles
- **Progressive disclosure:** every article has an "Intuition" layer (no math), a "Mechanics" layer (math + code), and a "Deep dive / paper" layer. Reader chooses depth.
- **Code is runnable or copyable**, paired with prose — never a wall of code or a wall of text.
- **Every claim is dated and sourced.** Benchmarks show hardware, dataset, date, and version.
- **Show the experiment, not just the result.**

### Working name candidates
`VisionForge` · `ConvLab` · `Stride` · `RetinaDocs` · `OpenVision Handbook` · `pixels.dev`. (Pick later; affects domain + branding only.)

---

## 2. Information Architecture (content taxonomy)

Six top-level pillars. Each pillar is a section with chapters; chapters contain articles, interactive demos, and experiment entries. (Chapter-level scoping is deferred to a later session — this is the skeleton.)

### Pillar A — Foundations
The "solid bases" layer.
- What is a digital image (pixels, channels, color spaces, bit depth)
- Image formation, sampling, quantization
- Base filters & classic operators (Gaussian, Sobel, Laplacian, median, bilateral)
- Convolution & correlation (stride, padding, dilation, kernels) — **interactive**
- Frequency domain basics (Fourier, why it matters)
- Classic CV (edges, corners, SIFT/ORB, Hough, morphology) — context before deep learning
- Math toolkit (linear algebra, gradients, probability) — optional refreshers

### Pillar B — Deep Learning for Vision
- The neuron → MLP → why convolutions
- Backpropagation — **interactive**
- Gradient descent & optimizers (SGD, Adam, schedulers) — **interactive**
- Loss functions per task (CE, focal, IoU/GIoU/DIoU, dice, contrastive)
- Normalization, regularization, augmentation
- Training dynamics, overfitting, transfer learning, fine-tuning

### Pillar C — Architectures (the "backbone" library)
- Backbones: ResNet, EfficientNet, ConvNeXt, MobileNet, RegNet
- Vision Transformers: ViT, Swin, DeiT, hybrid CNN-ViT
- Detection: YOLO family (…v8, v11, v26), RT-DETR / RF-DETR, DETR, Faster R-CNN, SSD
- Segmentation: U-Net, Mask R-CNN, DeepLab, SAM / SAM2, YOLO-seg
- Classification heads, FPN/PAN necks, anchor vs anchor-free
- Foundation/multimodal: CLIP, DINOv2, SAM, Grounding DINO, VLMs
- **Each architecture = an interactive, navigable diagram** (layers, shapes, data flow)

### Pillar D — Tasks & Benchmarks (experimentation core)
Organized by task, each with a **leaderboard** + **experiment log**.
- Classification · Object detection · Instance/semantic/panoptic segmentation · Keypoint/pose · Tracking · OCR · Depth · Anomaly detection
- Per task: SOTA leaderboard, dataset reference (COCO, ImageNet, ADE20K, etc.), metrics explainer (mAP, IoU, AP50:95, FPS)
- **Experiment entries** ("YOLO26-seg test", "RF-DETR vs YOLO11 on custom dataset"): reproducible recipe + results + charts

### Pillar E — Deployment & Optimization
- Export formats (ONNX, TensorRT, OpenVINO, CoreML, TFLite)
- Quantization (PTQ, QAT), pruning, distillation
- Runtime/serving (Triton, ONNX Runtime, Torch compile)
- Batching, throughput vs latency, profiling

### Pillar F — Hardware
- GPUs (datacenter vs consumer), TPUs
- **Edge**: Jetson family, Coral, Hailo, RPi, Rockchip NPUs, mobile NPUs
- Hardware selection guide per use case
- **Hardware × model benchmark matrix** (FPS/power/cost) — static data driven

### Cross-cutting
- **Glossary** (linkable terms, hover definitions)
- **Datasets index** · **Metrics index** · **Papers/references index**
- **Tools & libraries directory** (PyTorch, OpenCV, Ultralytics, timm, MMxx, Detectron2, Albumentations, etc.)

### URL structure
```
/foundations/convolutions/
/architectures/yolo/yolov26/
/tasks/segmentation/
/tasks/segmentation/leaderboard/
/experiments/yolo26-seg-test/
/hardware/jetson-orin-nano/
/deploy/quantization/
/glossary/stride/
```
Flat, human-readable, stable (good for SEO and deep-linking).

---

## 3. Tech Stack & Rationale

| Layer | Choice | Why |
|---|---|---|
| Framework | **Astro** | Static-first, ships zero JS by default; perfect for content-heavy site that needs *selective* interactivity |
| Content | **MDX** | Markdown prose + embedded React components; authors write naturally, drop in `<ConvDemo/>` where needed |
| Interactivity | **React islands** | Heavy widgets hydrate only where used → fast pages |
| Styling | **Tailwind CSS** + a small design-token layer | Consistent, dark-mode native (CV folks live in dark mode) |
| Code blocks | **Shiki** (build-time highlight) + **Expressive Code** | Syntax highlight, line highlights, copy button, file tabs; runnable variants via Pyodide/StackBlitz embeds where useful |
| Math | **KaTeX** (remark-math/rehype-katex) | Fast LaTeX rendering for the Mechanics layer |
| Charts | **Recharts** or **Observable Plot** | Benchmark leaderboards, scatter (mAP vs FPS), bars |
| Architecture graphs | **React Flow** (interactive) + Mermaid (simple static) | Navigable backbone diagrams with zoom/pan/inspect |
| Search | **Pagefind** | Static, fast, zero-backend full-text search |
| Diagrams of tensors | Custom SVG/Canvas React components | Conv/stride/pooling animations |

### Why not the alternatives (recorded for future-you)
- **Next.js**: more power, but you don't need a server yet; static data files cover benchmarks. Revisit if you add accounts, live ingestion, or user-submitted results.
- **Docusaurus/VitePress**: faster to start but fights you on custom interactive viz, which is the whole point here.

### Repo shape
```
/src
  /content/        # MDX articles, organized by pillar (Astro content collections)
    foundations/
    architectures/
    tasks/
    experiments/
    hardware/
    deploy/
  /components/
    interactive/   # ConvDemo, BackpropViz, GradientDescent, ArchGraph...
    charts/        # Leaderboard, ParetoScatter, HardwareMatrix
    layout/        # DepthToggle (intuition/mechanics/deep), Callout, CodeTabs
  /data/           # ← benchmark + hardware data lives here (versioned)
    leaderboards/  # per-task JSON/YAML
    hardware/      # device specs + perf matrix
    experiments/   # results from each experiment entry
    models/        # model registry (params, FLOPs, license, links)
  /lib/            # schema validation (Zod), loaders
/public
```

---

## 4. Data Model (static benchmarks)

Everything benchmark-related is typed data validated at build time (Zod schemas via Astro content collections), so charts/leaderboards are generated, not hand-built.

### `models/*.yaml` — model registry (single source of truth)
```yaml
id: yolov26-seg-m
family: yolo
variant: v26
task: instance-segmentation
params_m: 22.4
flops_g: 110
license: AGPL-3.0
release_date: 2026-01-15
paper: https://...
repo: https://github.com/ultralytics/...
```

### `leaderboards/segmentation.yaml`
```yaml
task: instance-segmentation
dataset: COCO val2017
metric_primary: mask mAP@50:95
entries:
  - model: yolov26-seg-m
    mAP: 45.1
    fps: 142
    hardware: rtx-4090
    precision: fp16
    source: experiment:yolo26-seg-test   # links to recipe
    date: 2026-02-01
```

### `experiments/yolo26-seg-test.yaml` — the "entry"
```yaml
title: "YOLOv26-seg vs YOLOv11-seg on COCO"
date: 2026-02-01
hardware: rtx-4090
env: { torch: "2.6", cuda: "12.4", trt: "10.x" }
dataset: COCO val2017
recipe_url: /experiments/yolo26-seg-test/   # full MDX writeup
results: [...]   # rows charted automatically
```

### `hardware/jetson-orin-nano.yaml` + `hardware/perf-matrix.yaml`
Device specs (TOPS, power, memory, price) + model×device FPS/power rows → renders the Hardware × Model matrix.

**Why this matters:** add a row of data → leaderboard, Pareto scatter (mAP vs FPS), and hardware matrix all update. No chart editing. Fully diffable in git.

---

## 5. Interactive Component Inventory

The signature feature. Priority-ordered.

**Tier 1 (foundational concepts — build first)**
- `ConvDemo` — drag kernel over an image, adjust stride/padding/dilation, watch output feature map + receptive field live
- `GradientDescent` — pick a loss surface, step size; watch the ball descend; compare SGD vs momentum vs Adam
- `BackpropViz` — tiny network, forward pass lights up, backward pass shows gradients flowing
- `FilterPlayground` — upload/pick image, apply Sobel/Gaussian/etc., see kernel + result
- `ArchGraph` — React Flow diagram of a backbone; click a layer → shows tensor shape, params, FLOPs

**Tier 2 (benchmarks & comparison)**
- `Leaderboard` — sortable/filterable table (by task, hardware, precision) from data files
- `ParetoScatter` — mAP vs FPS (or accuracy vs latency), per hardware; the money chart
- `HardwareMatrix` — model × device heatmap (FPS / power / $)
- `ModelCompare` — side-by-side two+ models (params, FLOPs, mAP, license)

**Tier 3 (depth & polish)**
- `DepthToggle` — global Intuition / Mechanics / Deep-dive switch on each article
- `TensorShapeTracer` — paste a model, see shapes flow through
- `AugmentationDemo` — see Albumentations transforms live
- `ReceptiveFieldCalc`, `IoUExplorer`, `NMSDemo`, `AnchorVisualizer`

Each component: self-contained, mobile-responsive, dark-mode, accessible, and lazy-hydrated.

---

## 6. Page Types & Templates

1. **Article / concept page** — prose + code + math + embedded demos; DepthToggle; prev/next; "related" rail; glossary hover-links.
2. **Architecture page** — interactive ArchGraph up top, then layer-by-layer explanation, then variants/benchmarks.
3. **Task hub** — overview + metrics explainer + embedded Leaderboard + ParetoScatter + linked experiments.
4. **Experiment entry** — reproducible recipe (env, hardware, dataset, command), results charts, takeaways. The "lab notebook" page.
5. **Hardware page** — specs, the perf matrix filtered to this device, buy/use guidance.
6. **Index/reference pages** — glossary, datasets, metrics, library directory.
7. **Home** — pillar entry points, "start here" path for beginners, latest experiments feed, featured Pareto chart.

---

## 7. Content Strategy & Freshness

- **Layered authoring:** write Intuition first (ships value fast), add Mechanics + Deep-dive over time. A stub with intuition > nothing.
- **Experiment cadence:** experiments are the heartbeat — a steady stream of "X test" entries keeps the site fresh and is your SEO/traffic engine ("yolov26 seg benchmark" is a real search). Each is small and self-contained.
- **Versioning:** architectures evolve (YOLO releases). Use a model registry + dated benchmarks so old content stays accurate-as-of-date rather than silently wrong.
- **Freshness signals:** show "last verified" date on benchmark pages; a `/changelog` or "recently updated" feed.
- **Contribution-ready:** schema-validated data + MDX means others (or future-you) add a benchmark via a PR with one data file.

---

## 8. Deployment, SEO, Performance

- **Hosting:** Cloudflare Pages or Vercel — static output, global CDN, free tier, instant rollbacks. Build on git push.
- **Search:** Pagefind index generated at build (no backend).
- **SEO:** stable URLs, auto sitemap, OpenGraph images per page (Astro can generate), JSON-LD for articles, fast Core Web Vitals (Astro's whole pitch). Benchmark pages target long-tail queries.
- **Analytics:** privacy-friendly (Plausible/Umami).
- **Performance budget:** islands hydrate on visible/interaction; images optimized via Astro `<Image>`; KaTeX/Shiki run at build, not runtime.
- **Accessibility & dark mode:** first-class, not afterthought.

---

## 9. Phased Roadmap

**Phase 0 — Skeleton (1–2 wks)**
Astro + MDX + Tailwind scaffold, content collections + Zod schemas, layout/nav, dark mode, one sample article end-to-end, deploy pipeline.

**Phase 1 — Foundations + first interactives**
ConvDemo + GradientDescent + FilterPlayground; write Foundations pillar intuition layer; DepthToggle.

**Phase 2 — Architectures + ArchGraph**
React Flow architecture pages for 2–3 backbones + YOLO; model registry data.

**Phase 3 — Benchmarks engine**
Leaderboard + ParetoScatter + data schemas; first task hub (detection or segmentation); first experiment entry ("YOLO26-seg test").

**Phase 4 — Hardware + Deployment pillars**
HardwareMatrix, edge device pages, deployment/optimization articles.

**Phase 5 — Scale & polish**
Search, glossary cross-linking, more experiments, OG images, contribution docs.

---

## 10. Open Questions (for the per-chapter scoping session)

1. **Branding/name + domain** — pick from §1 candidates or your own.
2. **Runnable code** — copy-only (simplest), Pyodide in-browser (cool, heavy), or StackBlitz/Colab links? Suggest: Colab/Copy now, Pyodide for select foundational demos later.
3. **Comments / community** — none, Giscus (GitHub-backed), or full forum? Suggest Giscus later.
4. **Your own experiments** — what hardware do you actually have to benchmark on (so the perf matrix reflects real numbers)?
5. **License of content** — CC-BY? Affects reuse and contributions.
6. **Solo vs open contributions** — changes how strict the data schemas/CI need to be.
7. **Per-pillar chapter lists & ordering** — the next session.

---

*End of design v1. Next session: scope chapters within each pillar and lock the Phase 0 build list.*
