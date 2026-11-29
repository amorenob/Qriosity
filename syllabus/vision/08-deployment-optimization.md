# 08 — Deployment & Optimization

> Pillar E. Getting a model off the workstation and into production at the right latency, size and cost. Source canon: the efficient-ML literature (MIT 6.5940 TinyML), vendor docs (TensorRT, ONNX Runtime, OpenVINO). The widgets here make invisible tradeoffs (size vs accuracy, latency vs throughput) tangible.

## Ch. 1 — From research code to a deployable artifact

- [ ] **The export problem** — eager PyTorch vs a frozen graph; `torch.export`, TorchScript, tracing vs scripting.
  - 🧭 `ExportPipeline` — diagram model → IR → runtime; show where ops can break. **Aha:** export is where the surprises live.
- [ ] **Intermediate representations & formats** — ONNX, the op-set problem, custom ops.
- [ ] **Graph optimizations** — operator/conv-bn fusion, constant folding, layout transforms, dead-node elimination.
  - 🎞️ `GraphFusion` — show conv+bn+relu collapsing into one fused node; tally the latency saved. **Aha:** fewer kernel launches = faster.
- [ ] **Re-parameterization at inference** — RepVGG-style train/deploy graph swaps.

## Ch. 2 — Quantization

- [ ] **Number formats** — fp32/fp16/bf16, int8/int4, fp8; dynamic range vs precision.
  - 🎬 `FloatBits` — flip sign/exponent/mantissa bits; show the represented value + the fp16/bf16/fp8 range/precision tradeoff. **Aha:** bf16 trades precision for range.
- [ ] **Post-training quantization (PTQ)** — calibration, per-tensor vs per-channel, symmetric vs asymmetric.
  - 🎬 `QuantizationStudio` — slide bit-width; show a weight histogram getting bucketed + the accuracy/size tradeoff curve. **Manipulate:** bits, per-channel toggle. **Aha:** per-channel saves the accuracy cliff.
- [ ] **Quantization-aware training (QAT)** — fake-quant, straight-through estimator.
- [ ] **The accuracy cliff** — which layers/models are sensitive; mixed-precision quantization.
  - 📊 `BitWidthSweep` — accuracy vs bit-width per layer; highlight the fragile layers. **Aha:** not all layers quantize equally.

## Ch. 3 — Pruning & sparsity

- [ ] **Unstructured vs structured pruning** — magnitude pruning, channel/filter pruning.
  - 🎬 `PruningSlider` — slide sparsity %; show weights zeroing out + accuracy holding then collapsing. **Aha:** the knee of the curve.
- [ ] **The Lottery Ticket Hypothesis; iterative magnitude pruning.**
- [ ] **Hardware-friendly sparsity** — 2:4 structured sparsity (Ampere+); why unstructured rarely speeds up.
  - 🧭 `TwoFourSparsity` — visualize the 2:4 pattern a tensor core can exploit. **Aha:** speedups need the *right* sparsity.

## Ch. 4 — Knowledge distillation

- [ ] **Teacher → student; soft targets & temperature; feature/response/relation distillation.**
  - 🎬 `DistillationTemp` — slide temperature; show the teacher's softened logits the student learns from. **Aha:** dark knowledge in the soft labels.
- [ ] **Self-distillation; distilling big ViTs into small CNNs.**

## Ch. 5 — Compilation & runtimes

- [ ] **Runtimes** — TensorRT, ONNX Runtime, OpenVINO, TFLite, CoreML, ExecuTorch.
- [ ] **Compilers** — `torch.compile`/TorchInductor, XLA, TVM, Triton; kernel autotuning.
- [ ] **Kernel-level wins** — FlashAttention, fused kernels, memory planning, CUDA graphs.
  - 📊 `CompileSpeedup` — bar-chart latency: eager → fused → compiled → TRT for one model. **Aha:** the same weights, 3–5× faster.

## Ch. 6 — Serving & systems

- [ ] **Batching** — static vs dynamic batching; the latency/throughput tradeoff.
  - 🎬 `DynamicBatching` — slide batch size + arrival rate; show throughput up, p99 latency up. **Aha:** batching is a dial, not a free win.
- [ ] **Serving stacks** — Triton Inference Server, TorchServe, KServe, Ray Serve; multi-model & ensembles.
- [ ] **Concurrency, autoscaling, the cold-start problem; CPU vs GPU serving.**
- [ ] **Pre/post-processing on-device** — NVDEC/DALI, zero-copy, where the real latency hides.

## Ch. 7 — Profiling & measurement

- [ ] **Latency vs throughput vs p50/p99; warmup; measuring correctly.**
  - 🎞️ `LatencyAnatomy` — break one inference into H2D copy / compute / D2H / pre / post. **Aha:** compute is often not the bottleneck.
- [ ] **Tools** — Nsight Systems/Compute, the PyTorch profiler, trace timelines.
- [ ] **Roofline analysis** — compute-bound vs memory-bound (cross-ref Hardware).

## Ch. 8 — Edge & on-device (bridge to Hardware)

- [ ] **Memory & power budgets; thermal throttling; INT8/INT4 on NPUs.**
- [ ] **Model selection for the edge** — picking the right point on the Pareto frontier for a device.
  - 📊 `ParetoScatter` ✅ filtered to a target device/budget.
- [ ] **End-to-end pipeline optimization** — capture → preprocess → infer → post → act.
