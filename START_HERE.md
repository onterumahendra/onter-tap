# Onter Tap: Copilot build kit

**Onter Tap: "Tap. Learn. Repeat."** This kit has everything GitHub Copilot (Agent mode) needs to build Phase 1, one phase at a time.

## What's in the kit
| File | Purpose |
|---|---|
| `.github/copilot-instructions.md` | **Permanent project rules.** Copilot reads this automatically on every request, so you never repeat them. |
| `docs/SPEC.md` | Full product spec: screens, 9 question types, content schema, engine, storage and **about 90 numbered edge cases (EC-…)** |
| `docs/prompts/phase-0 … phase-7` | **The prompts.** Paste one at a time into Agent mode. |
| `docs/prompts/worksheet-to-chapter.md` | Reusable prompt for turning each new school worksheet into a chapter file |
| `docs/CONTENT_REVIEW.md` | Review checklist, plus the open items in the starter content |
| `src/content/…` | Starter content: 3 subjects, 4 chapters, about 75 original questions plus word banks (all marked **draft**) |

## Steps
1. Create an empty GitHub repo called **`onter-tap`** and clone it.
2. Copy **everything in this kit** into the repo root, keeping the folders. Commit with the message "Add Copilot kit".
3. In `.github/copilot-instructions.md`, nothing needs changing. In Phase 0, Copilot creates `src/config.ts`; put your GitHub username there.
4. Open VS Code → Copilot Chat → choose **Agent** mode. Pick the strongest model you have.
5. Paste `phase-0-scaffold.md` (everything below its line). Let Copilot run it, review the changes, run the app, then **commit**.
6. Repeat for phases 1 → 7, **in order, one per chat session**. Start a new chat for each phase so the context stays clean.
7. After Phase 0, enable GitHub Pages: repo **Settings → Pages → Source: GitHub Actions**.
8. Review the starter content using `docs/CONTENT_REVIEW.md`, then change `"draft"` to `"approved"`. Drafts only appear in `npm run dev`, not on the live site.

## Tips for working with Copilot
- If Copilot asks a question, answer it. It's told to ask instead of guessing.
- If something fails, paste the error back and say: *"Fix this without weakening any test or rule."*
- Don't skip the acceptance criteria at the end of each phase. They're what catches edge cases.
- After each phase, ask: *"List any EC IDs from SPEC that this phase should cover but doesn't yet."*

## Phase overview
| Phase | Result you can see |
|---|---|
| 0 Scaffold | Empty app deployed to GitHub Pages |
| 1 Content | `npm run content:check` validates every question |
| 2 Engine | Sessions, shuffling and smart repeat, fully unit-tested |
| 3 Shell | Subject → Chapters (choose several) → Setup works |
| 4 Practice | All 8 question types, tap only, no scroll, read-aloud |
| 5 Learn, Result, Progress | Flashcards, stars, mistakes review, progress, flag |
| 6 Offline app and accessibility | Installable, works offline, accessible, fast |
| 7 End-to-end tests and release | Viewport, offline and flow tests; v0.1.0 live |
