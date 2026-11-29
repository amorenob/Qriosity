# 07 — Generative Vision

> *Proposed pillar / chapter set.* The generative wave (GANs → diffusion → multimodal) reshaped the field and belongs in any modern curriculum. Source canon: Goodfellow et al. (ch. 20), Prince (ch. 14–18), the GAN/VAE/diffusion papers. The latent-space and denoising widgets here are unusually intuition-building.

## Ch. 1 — Generative modeling basics

- [ ] **Discriminative vs generative; what "modeling p(x)" means.**
- [ ] **The taxonomy** — autoregressive, latent-variable (VAE), implicit (GAN), score/diffusion, flows.
  - 🧭 `GenTaxonomy` — a map of model families with their tradeoffs (quality/diversity/speed/likelihood). **Aha:** every family trades something.
- [ ] **Evaluation** — IS, FID, KID, precision/recall for generative, CLIPScore.
  - 📊 `FidIntuition` — show two distributions of features; move them apart; watch FID rise. **Aha:** FID = distance between feature distributions.

## Ch. 2 — Autoencoders & VAEs

- [ ] **Autoencoders** — bottleneck reconstruction; the latent code.
  - 🎬 `LatentSlider` — slide latent dimensions of a trained AE; watch the decoded digit/face morph. **Aha:** the latent space is navigable.
- [ ] **Variational autoencoders** — the reparameterization trick, the KL term, the ELBO.
  - 🎬 `VaeLatentMap` — show a 2D VAE latent grid decoded into images; sample points. **Aha:** a smooth, sample-able manifold.
- [ ] **VQ-VAE & discrete latents** — codebooks (foundation for tokenized image models).

## Ch. 3 — GANs

- [ ] **The minimax game** — generator vs discriminator; the training objective.
  - 🎞️ `GanGame` — watch a 2D generator's samples chase a target distribution while the discriminator boundary adapts. **Aha:** an adversarial equilibrium.
- [ ] **Failure modes** — mode collapse, instability; fixes (WGAN, gradient penalty, spectral norm).
  - 🎬 `ModeCollapse` — toggle a stabilizer; watch samples collapse to one mode vs spread. **Aha:** what "mode collapse" actually looks like.
- [ ] **Architectures** — DCGAN, ProGAN, StyleGAN (style mixing, the W space), BigGAN.
  - 🎬 `StyleMixer` — mix coarse/middle/fine styles from two faces. **Aha:** disentangled control.
- [ ] **Conditional & image-to-image** — pix2pix, CycleGAN (unpaired).

## Ch. 4 — Diffusion models (the modern core)

- [ ] **Forward (noising) & reverse (denoising) processes; the noise schedule.**
  - 🎞️ `DiffusionDenoiser` — slide the timestep from pure noise → image along the reverse process; show the predicted x₀ at each step. **Manipulate:** the schedule, number of steps. **Aha:** generation = iterative denoising.
- [ ] **DDPM, DDIM, score-based SDEs** — sampling speed vs quality.
  - 📊 `StepsVsQuality` — plot sample quality vs number of sampling steps for DDPM vs DDIM. **Aha:** DDIM gets there in fewer steps.
- [ ] **Latent diffusion (Stable Diffusion)** — diffusing in VAE latent space.
  - 🧭 `LdmPipeline` — diagram text encoder → U-Net/DiT denoiser → VAE decoder. **Aha:** why it's fast enough to run locally.
- [ ] **Conditioning & guidance** — classifier-free guidance, the CFG scale.
  - 🎬 `CfgScale` — slide the guidance scale; trade prompt-adherence vs diversity/artifacts. **Aha:** more guidance = more literal, less natural.
- [ ] **Architectures** — U-Net vs DiT (diffusion transformers); flow matching.

## Ch. 5 — Controllable & multimodal generation

- [ ] **Text-to-image** — CLIP/T5 conditioning; prompt structure.
- [ ] **Spatial control** — ControlNet, T2I-Adapter (edges/pose/depth conditioning).
  - 🎬 `ControlNetDemo` — sketch an edge map or pose; show the generated image obeying it. **Aha:** structure in, image out.
- [ ] **Editing & personalization** — inpainting/outpainting, instruct-edit, DreamBooth/LoRA, IP-Adapter.
  - 🎬 `InpaintMask` — mask a region; regenerate just that area. **Aha:** local, prompt-driven editing.
- [ ] **Image tokenizers & autoregressive image models** — (VQ + transformer) lineage.

## Ch. 6 — Beyond images

- [ ] **3D generation** — text-to-3D, score distillation (DreamFusion); cross-ref Geometry NeRF/3DGS.
- [ ] **Video generation** — latent video diffusion, temporal consistency; cross-ref Motion & Video.

## Ch. 7 — Practice & responsibility

- [ ] **Sampling tricks** — schedulers, seeds, negative prompts, upscalers/refiners.
- [ ] **Compute & memory** — why generation is expensive (cross-ref Deployment/Hardware).
- [ ] **Watermarking, provenance (C2PA), deepfake detection, dataset & bias concerns.**
