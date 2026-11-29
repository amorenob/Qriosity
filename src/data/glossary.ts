/* ============================================================
   VisionLab — glossary terms used for hover-links in prose
   Ported from the design prototype (cvexps/project/data.jsx).
   ============================================================ */

export const GLOSSARY: Record<string, string> = {
  stride: 'The step size the kernel moves between applications. Stride 2 halves the output resolution.',
  padding: 'Extra border pixels (often zeros) added so the kernel can sit on edge pixels, controlling output size.',
  'receptive field': 'The region of the input that influences a single output value. It grows with depth, stride and dilation.',
  'feature map': 'The output of applying a kernel across an input — one channel of activations.',
  dilation: 'Spacing inserted between kernel taps, enlarging the receptive field without adding parameters.',
  kernel: 'A small matrix of learnable (or fixed) weights slid across the input; also called a filter.',
};
