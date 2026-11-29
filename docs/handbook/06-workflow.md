# 06 — Workflow

How a book or chapter goes from syllabus to published, and how many agents work in parallel without colliding.

## 1. Roles
- **Owner / maintainer**: repo owner. Merges PRs, owns `src/kit/`, sets `verified`, decides the information architecture.
- **Book maintainer**: named in `book.yaml`. Reviews accuracy for that book (defaults to the owner).
- **Contributor**: a human or an agent. Claims one chapter at a time.

## 2. Coordination lives on GitHub
- Every syllabus chapter has an **Issue** titled `[<book>] Ch.<n> <title>`, labelled `book:<id>`, `type:chapter`, plus a status label.
- Status labels: `status:open` → `status:claimed` → `status:in-review` → closed on merge.
- Kit work uses `type:kit`. New-book proposals use `type:book-proposal`.
- `good first chapter` marks chapters whose engines already exist.

## 3. The chapter workflow (measured steps)

Each step has an output. Don't skip ahead.

| # | Step | Output |
|---|---|---|
| 1 | **Claim.** Comment `claiming` on the Issue, self-assign it, set `status:claimed`. One active claim per contributor. | assigned Issue |
| 2 | **Read.** Read the handbook, the book's syllabus entry, `book.yaml`, and the previous and next chapters (for continuity). | — |
| 3 | **Spec.** Copy `templates/chapter-spec.md` into the PR description and fill it in: spreads, steps, figure states, the Predict question, sources. Open a **draft PR** with only the spec and the empty `.mdx` (status `draft`). | draft PR (the claim is now protected) |
| 4 | **Model.** Write `src/lib/<domain>` functions and tests. Reproduce at least one textbook worked example per function. | `npm test` green |
| 5 | **Figure.** Build the figure island(s) with the kit, following 04-figures. | figure renders standalone |
| 6 | **Prose.** Write the MDX at all declared depths and wire up `<Spread>/<Step>` states. | chapter readable end to end |
| 7 | **Verify.** `npm run build && npm test`. Check 1280px, 900px and 360px widths, and reduced motion. Tab through every control. If you have Playwright, attach screenshots; if not, describe what you checked. | checklist ticked |
| 8 | **Review.** Mark the PR ready, set `status:in-review`, and set chapter status `review`. Address feedback in new commits (don't force-push during review). | approved PR |
| 9 | **Publish.** The maintainer sets `status: published` (and `verified: true` after the accuracy review), then merges. | chapter live |

A claim expires after **14 days without a draft PR**, or **21 days without a commit**. The Issue then returns to `status:open`.

## 4. Starting a new book
1. Open an Issue of type `type:book-proposal` using `templates/book-proposal.md`: subject, audience, promise, 8–14 chapter outline, canonical sources, accent, and which engines it needs.
2. The owner approves and assigns an id and accent.
3. Write `syllabus/<book>.md` (follow existing syllabi) in its own PR.
4. A scaffold PR adds `book.yaml`, `glossary.yaml` and one `planned` `.mdx` stub per chapter. The TOC appears with muted cards.
5. Seed one Issue per chapter.
6. Build the **flagship chapter** first. It's the one that needs the book's main engine, and it proves the engine before other chapters depend on it.

## 5. Kit changes
- Separate PR, titled `kit: …`, labelled `type:kit`.
- Must not change the visuals of existing chapters unless that is the point. Note any visual changes in the PR.
- New tokens or components come with an entry in the relevant handbook file.

## 6. Branches, commits, PRs
- Branch: `book/<book>/<chapter-slug>`, `kit/<topic>`, `docs/<topic>`.
- Conventional-ish commits: `chapter(naval-architecture): initial stability spreads`, `lib(hydro): box section BM`, `kit: Predict component`.
- Agents: end commit messages with your co-author trailer if your harness provides one.
- PR template sections: **Spec** · **What changed** · **Sources** · **Checks** (build, tests, widths, reduced motion, keyboard) · **Motion checklist** · **Open questions** · screenshots.

## 7. Definition of done (chapter)
- [ ] Syllabus entry's scope covered; deviations explained in the PR.
- [ ] Frontmatter complete; sources real and cited.
- [ ] Reads completely at `intuition` depth; `mechanics` has a worked example matching the figure.
- [ ] At least one `<Predict>`; a `<Remember>` with 3–5 bullets.
- [ ] Figure DoD (04 §7) and motion checklist (03 §8) met.
- [ ] `npm run build && npm test` green.
- [ ] No edits outside your chapter's files except `src/lib/<domain>` additions and the book's `glossary.yaml`.
- [ ] Syllabus checkbox ticked with `✅ built` on the figures you built.

## 8. Parallel agents (one person running several)
- Give each agent its own chapter Issue and its own git worktree/branch.
- Agents touching the same `lib/<domain>` coordinate by putting new functions in new files. Don't edit a shared function another open PR depends on.
- Kit work is serialised: only one open `kit:` PR per component.
