# Onter Tap: Copilot instructions

**Onter Tap: "Tap. Learn. Repeat."** is an open source web app with no login. Class 1 (ICSE) children use it to practise their school worksheet content by tapping answers, with a parent beside them.
Phase 1 covers The Bishop's School Class 1: **Computers, English Literature and Social Studies**.

The full product spec is in `docs/SPEC.md`. Read it before you change any behaviour.
Edge cases have IDs (for example `EC-I02`). Mention those IDs in code comments and tests where they apply.
If a prompt contradicts `docs/SPEC.md`, or the spec is ambiguous, **stop and ask**. Don't guess.

## Product rules (always apply)

1. **No typing, ever.** Never render `<input>` (any type), `<textarea>`, `<select>`, `contenteditable`, or anything else that opens the on-screen keyboard. Only `<button>` elements and links. Show toggles as buttons with `aria-pressed`.
2. **Single tap, or tap then tap.** No double-tap, long-press, drag, swipe-only gestures, hover-only actions or timers.
3. **Practice, Learn and Result screens fit the viewport** with no vertical or horizontal scroll at every viewport listed in SPEC §12. Setup screens may scroll vertically.
4. **Tap targets are at least 56 × 56 CSS px**, with at least 8 px between them.
5. **Every child-facing screen has a 🔊 read-aloud button** (hidden only when the device can't speak).
6. **Gentle feedback:** no red crosses, no "Wrong!", no buzzer, no negative scores, no timers or leaderboards.
7. **No backend, login, analytics, ads, cookies, trackers or third-party requests at runtime.** Fonts and images are bundled.
8. **No personal data about the child** (no name, age or photo). Only anonymous progress is kept, in browser storage.
9. **One subject per session**, with one or more chapters.
10. **Child-facing text uses simple Indian English** (colour, favourite, practise as the verb). All UI text lives in `src/copy/en.ts`.

## Tech stack (don't substitute)

- Vite, React 19, TypeScript (`strict`, `noUncheckedIndexedAccess`)
- **Tailwind CSS v4** through `@tailwindcss/vite`. Configure it in CSS with `@import "tailwindcss";` and `@theme { … }`. **No `tailwind.config.js`**, no other CSS framework, no CSS-in-JS.
- `clsx` for conditional classes
- **Zustand v5** with the `persist` middleware
- **React Router v7 in hash mode:** `createHashRouter` and `RouterProvider` from `react-router`
- **Zod** for the content schema, with types inferred through `z.infer`
- `vite-plugin-pwa`, `@fontsource/andika`, and SVGs from the `openmoji` npm package (copied at build time)
- Browser Web Speech API and Web Audio API (no audio libraries or audio files in Phase 1)
- Vitest, React Testing Library, jsdom and `@testing-library/user-event`; Playwright for end-to-end tests
- ESLint (flat config, with `typescript-eslint`, `react-hooks` and `jsx-a11y`) and Prettier
- `tsx` for Node scripts
- GitHub Actions deploying to GitHub Pages

Install the latest stable versions with `npm`. Don't add other **runtime** dependencies without asking.
Development dependencies are fine if you explain why in your summary.

## Code conventions

- Folder layout:
  ```
  src/
    app/            router, layout, providers
    features/       home, chapters, setup, practice, learn, result, progress, about
    components/
      questions/    one component per question type, plus QuestionRenderer
      ui/           Button, OptionButton, Sheet, SpeakButton, StarBurst, ProgressDots …
    engine/         pure TypeScript: rng, shuffle, wordbank, session, scoring, repeat, learn
    content/        schema.ts, rules.ts, loader.ts, subjects.json, chapters/<subject>/<slug>.json
    store/          settings.ts, progress.ts, session.ts, safeStorage.ts
    lib/            speech.ts, sound.ts, date.ts, emoji.ts, flag.ts, hash.ts
    copy/en.ts
    styles/index.css
  scripts/          check-content.ts, copy-openmoji.ts
  tests/e2e/        Playwright specs
  ```
- **`src/engine` is pure:** no React, DOM, `Date.now()` or `Math.random()`. Inject `rng` and `now` as parameters so tests can be deterministic.
- **Write Tailwind class names out in full.** Never build them by joining strings, such as `"bg-" + color`. Use lookup maps instead.
- **Zustand v5:** select single values, or wrap object and array selectors in `useShallow`, to avoid infinite re-renders.
- Use `import.meta.env.BASE_URL` for every asset path. Never hard-code `/onter-tap/`.
- No `any`. Avoid the non-null `!` operator outside tests.
- Hover styles only inside `@media (hover: hover)`. Every tap target uses `touch-action: manipulation` and `select-none`.
- Accessibility: semantic buttons, `aria-live="polite"` for feedback, a visible focus ring, never colour alone (always pair it with ✓ or an icon), contrast of at least 4.5:1, and `motion-reduce:` variants for every animation.

## How to work (Copilot agent mode)

- Work **only on the current phase prompt**. Don't start the next phase.
- Before you code, list your plan and the files you'll create or change.
- When you've finished, run `npm run lint`, `npm run typecheck`, `npm test`, `npm run content:check` and `npm run build`. From Phase 7 onwards, also run `npm run test:e2e`. Fix any failure before you report back.
- Your report should cover: what changed, which edge case IDs you covered, the tests you added, and any open questions.
- **Don't edit `src/content/chapters/**`** unless the prompt explicitly asks you to. People review that content.
- **Never weaken a test, a readability rule or a product rule to make something pass.** Ask instead.
