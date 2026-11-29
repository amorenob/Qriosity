# Syllabus — what to build

One file per book (the vision shelf keeps its original per-area files in `vision/`). Each chapter lists its scope and, for every topic that earns a visual, a **figure spec**: *shows · manipulate · aha*. These specs are the starting point for a chapter's `chapter-spec.md`. Treat them as proposals and improve them in the spec.

Legend: 🎬 interactive figure · 📊 data chart · 🧭 navigable diagram · 🎞️ stepper/sim · ⭐ flagship (build first, proves the book's engine) · ✅ built

## Shelves

### Vision
| Book id | Title | Syllabus | Status |
|---|---|---|---|
| `optics-cameras` | Optics & Cameras | [optics-cameras.md](optics-cameras.md) | planned |
| `image-processing` | Seeing in Numbers | [vision/01-foundations.md](vision/01-foundations.md) | 10/10 chapters shipped (VisionLab format; migrate in P3) |
| `deep-learning-vision` | Deep Learning for Vision | [vision/02](vision/02-deep-learning.md) · [03](vision/03-architectures.md) · [07](vision/07-generative-vision.md) | 10 shipped (part I), rest planned |
| `geometry-motion` | Geometry, 3D & Motion | [vision/05](vision/05-geometry-3d.md) · [06](vision/06-motion-video.md) | planned |
| `vision-practice` | Vision in Practice | [vision/04](vision/04-tasks-benchmarks.md) · [08](vision/08-deployment-optimization.md) · [09](vision/09-hardware.md) | planned |

Vision shelf overview and engine inventory: [vision/00-overview.md](vision/00-overview.md).

**Mapping notes.** The Foundations chapter *Image formation & sensing* stays in *Seeing in Numbers* as the short version, and *Optics & Cameras* goes deep. *Geometry 3D ch.1 Camera models* moves to *Optics & Cameras* ch.10, and *Geometry, 3D & Motion* opens with a recap that links to it.

### Engineering
| Book id | Title | Syllabus | Status |
|---|---|---|---|
| `naval-architecture` | Why Boats Float | [naval-architecture.md](naval-architecture.md) | planned |
| `flight` | How Things Fly | [flight.md](flight.md) | planned |

### Chess
| Book id | Title | Syllabus | Status |
|---|---|---|---|
| `chess-endgames` | The Endgame Atlas | [chess-endgames.md](chess-endgames.md) | planned |
| `chess-openings` | Opening Ideas | [chess-openings.md](chess-openings.md) | planned |

## Proposing a book
Use [`docs/handbook/templates/book-proposal.md`](../docs/handbook/templates/book-proposal.md) and see [`06-workflow.md` §4](../docs/handbook/06-workflow.md).
