## Spec
<!-- For chapters, paste docs/handbook/templates/chapter-spec.md here. For kit PRs, summarize scope. -->

## What changed
-

## Sources
<!-- List textbooks, standards, or papers actually used to check numbers and models. -->
-

## Checks
- [ ] `npm test` passes
- [ ] `npm run build` passes
- [ ] Checked at 1280px, 900px, and 360px widths
- [ ] Checked with `prefers-reduced-motion: reduce`
- [ ] Tabbed through every interactive control with keyboard
- [ ] No edits outside chapter/PR scope (and `cvexps/` untouched)

## Motion checklist (`docs/handbook/03-motion.md` §8)
- [ ] Every animation corresponds to a sentence in the text.
- [ ] Nothing moves when the reader is idle and no step is changing.
- [ ] Only kit durations/easings are used.
- [ ] Dragging is 1:1, and release snaps via spring if snapping exists.
- [ ] Reduced motion tested: usable, no tweens over 120ms, periodic paused.
- [ ] Loops stop off-screen and stop when settled.
- [ ] No parallax, scroll-linked transforms or autoplay video.

## Open questions
-

## Screenshots
<!-- Attach desktop (1280px), tablet (900px), and mobile (360px) screenshots if available. -->
