# 09 — Hardware

> Pillar F. The silicon that runs vision, from datacenter GPUs to the edge — with a data-driven **model × device matrix** of FPS, power and cost. Source canon: vendor architecture whitepapers, MLPerf, the roofline-model literature (Williams et al.). The signature deliverable is data-driven; widgets turn specs into decisions.

## Ch. 1 — How accelerators actually compute

- [ ] **The GPU execution model** — SMs, threads/warps, SIMT, occupancy.
  - 🧭 `GpuAnatomy` — a labeled GPU diagram; click a unit (SM, tensor core, L2, HBM) for its role. **Aha:** thousands of tiny cores, not a fast CPU.
- [ ] **Tensor cores & matrix engines** — what makes fp16/int8 matmul fast; systolic arrays (TPU).
  - 🎞️ `SystolicArray` — animate data flowing through a systolic matmul. **Aha:** reuse data in flight.
- [ ] **The memory hierarchy** — registers → shared/L1 → L2 → HBM/DRAM; bandwidth vs capacity.

## Ch. 2 — The roofline model (the key mental model)

- [ ] **Arithmetic intensity (FLOPs/byte); compute-bound vs memory-bound.**
  - 📊 `RooflineChart` — plot a kernel's arithmetic intensity against a device's roofline; drag the kernel to see it cross the ridge point. **Manipulate:** kernel, device. **Aha:** most vision layers are *memory-bound*.
- [ ] **Why batching, fusion & quantization move you along the roofline.**
- [ ] **Reading a spec sheet** — peak TFLOPS vs achievable; bandwidth; TDP.

## Ch. 3 — Datacenter & desktop GPUs

- [ ] **NVIDIA** — A100/H100/H200/Blackwell, consumer RTX (4090/5090); VRAM, NVLink, MIG.
- [ ] **AMD** (Instinct/ROCm) **& Intel** (Gaudi/Arc) — the alternatives & their software gaps.
- [ ] **TPUs** — the systolic design; pods; when they win.
  - 📊 `GpuCompare` — filterable cards: TFLOPS (fp16/int8), VRAM, bandwidth, TDP, price, perf/$ , perf/W. **Aha:** the "best" GPU depends on your axis.

## Ch. 4 — Edge & embedded accelerators

- [ ] **NVIDIA Jetson family** (Nano → Orin) — unified memory, DLA, power modes.
- [ ] **Google Coral / Edge TPU; Hailo-8/15; Intel Movidius/Myriad.**
- [ ] **Rockchip & mobile NPUs; Apple Neural Engine; Qualcomm Hexagon; ARM Ethos.**
- [ ] **Raspberry Pi + accelerator sticks; MCUs & TinyML (microcontrollers).**
  - 📊 `EdgeDeviceCards` — TOPS, power envelope, memory, supported precisions, price, toolchain maturity.

## Ch. 5 — The model × device benchmark matrix (signature feature)

- [ ] **Data-driven perf matrix** — model × device → FPS, latency, power, $/inference.
  - 📊 `HardwareMatrix` — a heatmap of FPS (or power, or $) across models × devices; filter by precision/task; click a cell for the experiment recipe. **Aha:** the same model is 50× different across hardware.
- [ ] **Perf/Watt & Perf/$ views** — the metrics that matter at the edge / at scale.
  - 📊 `EfficiencyFrontier` — perf/W vs perf/$ scatter; the device Pareto frontier.
- [ ] **Precision sweeps per device** — where INT8/INT4 actually pays off.

## Ch. 6 — Selection guide (decision support)

- [ ] **Pick-by-constraint** — given a target FPS, power budget, $ ceiling and task → recommended device(s).
  - 🎬 `DeviceSelector` — set sliders for FPS/power/budget/accuracy; the matrix filters to viable device+model pairs. **Aha:** constraints collapse the option space fast.
- [ ] **Total cost of ownership** — capex vs power vs cloud; on-prem vs cloud GPUs (spot/reserved).
- [ ] **Build vs buy; supply, availability, vendor lock-in & toolchain maturity.**

## Ch. 7 — Systems & scaling (overview)

- [ ] **Multi-GPU & distributed inference** — data/model/pipeline parallelism (overview; deep-dive lives in training).
- [ ] **Quantization/precision support per device; what compiles where.**
- [ ] **Reliability** — thermals, throttling, ECC, MTBF for always-on edge deployments.
