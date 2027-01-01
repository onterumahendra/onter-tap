# Onter Tap

**Tap. Learn. Repeat.**

Onter Tap is a no-login, tap-only practice app for Class 1 children. It helps
children practise school worksheet content with a parent beside them. The app
uses React 19, TypeScript, hash-based routing, browser storage, Web Speech and
Web Audio. It supports offline use through a generated service worker.

Live app: https://onterumahendra.github.io/onter-tap/

## Quick start

For a new developer, the shortest path from a fresh computer to a running app
is:

```sh
git clone https://github.com/onterumahendra/onter-tap.git
cd onter-tap
nvm install 22
nvm use 22
npm ci
npm run dev
```

If `nvm` is not available on Windows, install Node.js 22 first and verify it:

```sh
node --version
npm --version
```

The Node version must begin with `22`, such as `22.15.0`.

## Project overview and tech stack

- **Framework:** React 19
- **Language:** TypeScript with strict compiler settings
- **Bundler:** Vite
- **Styling:** Tailwind CSS v4 through `@tailwindcss/vite`
- **Routing:** React Router v7 in hash mode
- **State:** Zustand v5 with persisted local/session storage
- **Content validation:** Zod
- **PWA:** `vite-plugin-pwa` and Workbox
- **Fonts and artwork:** `@fontsource/andika` and bundled OpenMoji SVGs
- **Unit/component tests:** Vitest, React Testing Library, jsdom, `vitest-axe`
- **End-to-end tests:** Playwright Test for Chromium and WebKit
- **Accessibility:** `@axe-core/playwright`
- **Package manager:** npm with `package-lock.json`
- **Release platform:** GitHub Pages

## Architecture and folder structure

The source is feature-oriented and component-driven. Pure practice engines are
kept separate from React, stores and DOM code.

```text
.
├── src/
│   ├── app/                 # Hash router, layout and app-level tests
│   ├── components/
│   │   ├── questions/       # Question-specific components and renderer
│   │   └── ui/              # Shared buttons, sheets, speech and progress UI
│   ├── content/
│   │   ├── chapters/        # Subject chapter JSON files
│   │   ├── __fixtures__/    # Content validation fixtures
│   │   ├── loader.ts        # Chapter loading and Zod parsing
│   │   ├── rules.ts         # Readability and content rules
│   │   └── schema.ts        # Zod content schemas
│   ├── engine/              # Framework-free session, scoring and learning logic
│   ├── features/
│   │   ├── home/
│   │   ├── chapters/
│   │   ├── setup/
│   │   ├── practice/
│   │   ├── learn/
│   │   ├── result/
│   │   ├── progress/
│   │   ├── about/
│   │   └── notfound/
│   ├── hooks/               # React hooks such as useSpeech
│   ├── lib/                 # Speech, sound, dates, flags, hash and emoji helpers
│   ├── store/               # Zustand settings, progress and session stores
│   ├── copy/en.ts           # Application text
│   ├── styles/index.css     # Tailwind import and semantic theme tokens
│   ├── theme/palette.ts      # Shared build and icon palette values
│   ├── test/                # Vitest setup and PWA mocks
│   └── main.tsx             # React entry point
├── tests/
│   ├── e2e/                 # Playwright specs and shared helpers
│   └── fixtures/content/     # E2E-only chapter content
├── scripts/                 # Content, icon, OpenMoji and bundle-budget scripts
├── public/
│   ├── icons/               # PWA icons
│   ├── openmoji/            # Bundled emoji SVGs
│   └── .nojekyll
├── docs/                    # Product specification and project documentation
└── .github/workflows/        # CI and GitHub Pages deployment
```

Most Vitest unit and component test files live beside their implementation under
`src/**/*.test.tsx` or `src/**/*.test.ts`. Playwright specs live in
`tests/e2e/`.

## Prerequisites

- Node.js **22.x** within the range declared in `package.json`
- npm, included with Node.js
- Git
- Playwright browsers for end-to-end tests
- A terminal: Command Prompt, PowerShell, macOS Terminal or Linux shell

No database, login service, API key or `.env` file is required for normal
development.

## Installation

```sh
npm ci
npx playwright install chromium webkit
```

`npm ci` is used instead of `npm install` because the repository includes
`package-lock.json`. It installs the exact locked dependency versions.

When Playwright browser downloads complete, the end-to-end setup is ready.
On Linux CI or a fresh Linux machine, system dependencies may also be needed:

```sh
npx playwright install --with-deps chromium webkit
```

Windows and macOS users normally do not need `--with-deps`.

## Environment variables

No `.env` file is included, and no application secret is required.

| Variable | Where used | Description |
|---|---|---|
| `VITE_BASE` | `vite.config.ts`, bundle budget script | Vite public base path. Defaults to `/onter-tap/`. |
| `VITE_E2E` | Test-only content and routes | Set to `1` by the Playwright web server to load E2E fixture content and expose the test gallery and correct-answer hooks. |
| `ANALYZE` | `vite.config.ts` | Set to `1` to generate `bundle-analysis.html` with the Rollup visualizer. |

Vite built-in variables used by the app include `import.meta.env.DEV`,
`import.meta.env.BASE_URL`, and `import.meta.env.VITE_E2E`. They do not require
manual environment files.

For GitHub Pages deployment, the deploy workflow sets:

```sh
VITE_BASE=/onter-tap/
```

PowerShell equivalent:

```powershell
$env:VITE_BASE='/onter-tap/'
npm run build
```

## Running and building the app

### Development

```sh
npm run dev
```

The `predev` hook copies the bundled OpenMoji assets before Vite starts.
After the command prints a local URL, open that URL in a browser. Development
features such as draft chapter items and the dev gallery are enabled by Vite's
`DEV` mode.

### Production build

```sh
npm run build
```

The `prebuild` hook copies OpenMoji assets and regenerates the PWA PNG icons and
favicon. The build runs TypeScript project compilation and Vite, then outputs
the production site to `dist/`.

### Preview the production build

```sh
npm run preview
```

To match the Playwright and GitHub Pages setup:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4173
```

Do not leave this preview server running when the Playwright web server needs
the same port. `npm run test:e2e` starts and stops its own server.

### Optional bundle analysis

```sh
ANALYZE=1 npm run build
```

On Windows PowerShell, set the variable before the build command with:

```powershell
$env:ANALYZE='1'; npm run build
```

## Testing guide

### Unit and component tests

Run all Vitest tests once:

```sh
npm test
```

This runs Vitest once and exits.

Watch mode:

```sh
npm run test:watch
```

Watch mode reruns tests after source or test files change. Press `q` in the
terminal to quit watch mode.

Coverage report:

```sh
npm run test:coverage
```

Coverage is configured for `src/engine/**/*.ts` and reports text, HTML, JSON
and LCOV output. The HTML report is written under `coverage/`.
Open `coverage/index.html` in a browser to view the coverage report.

The configured engine coverage thresholds are 95% for lines and 90% for
statements.

To run one Vitest file:

```sh
npx vitest run src/engine/engine.test.ts
```

To run tests matching a name:

```sh
npx vitest run -t "session"
```

Vitest uses:

- jsdom
- `@testing-library/react`
- `@testing-library/user-event`
- `vitest-axe`
- `src/test/setup.ts`

Playwright specs under `tests/e2e/` are excluded from Vitest.

### Content validation

Validate chapter JSON and content rules:

```sh
npm run content:check
```

There is no `npm run content` script in this repository; use
`npm run content:check`.

### End-to-end Playwright tests

Playwright starts the app automatically for tests. Its `webServer`:

1. Runs `npm run build`.
2. Starts `npm run preview -- --host 127.0.0.1 --port 4173`.
3. Sets `VITE_E2E=1`.
4. Uses `http://localhost:4173/onter-tap/` as the base URL.

The Playwright configuration has Chromium and WebKit projects. It does **not**
use a system Chrome or Safari install; it uses the browser binaries installed
by `npx playwright install`.

Run all Chromium and WebKit tests:

```sh
npm run test:e2e
```

Equivalent direct command:

```sh
npx playwright test
```

Run Playwright UI mode:

```sh
npx playwright test --ui
```

Run headed mode:

```sh
npx playwright test --headed
```

Run one browser project:

```sh
npx playwright test --project=chromium
npx playwright test --project=webkit
```

Run a specific spec:

```sh
npx playwright test tests/e2e/flow.spec.ts
npx playwright test tests/e2e/viewports.spec.ts --project=chromium
```

Run a specific test name:

```sh
npx playwright test -g "practice flow"
```

Debug a failing test:

```sh
npx playwright test tests/e2e/flow.spec.ts --project=chromium --headed
```

The Playwright configuration keeps traces for failed tests. Test HTML reports
and artifacts are written under `playwright-report/` and `test-results/`.
These directories are ignored by Git.

Open the HTML report after a run:

```sh
npx playwright show-report
```

Playwright writes traces for failed tests and retains trace files for debugging.
The HTML report is written to `playwright-report/`.

To view a trace archive:

```sh
npx playwright show-trace test-results/<test-folder>/trace.zip
```

Replace `<test-folder>` with the actual directory name under `test-results/`.

## Code quality

Run ESLint:

```sh
npm run lint
```

Run TypeScript project checks:

```sh
npm run typecheck
```

There is no npm formatting script. Prettier is installed and
`eslint-config-prettier` is present, but formatting is not currently exposed as
a package script.

The lint configuration includes:

- TypeScript ESLint
- React Hooks rules
- JSX accessibility rules
- A restriction against `input`, `textarea`, `select` and editable content
- A restriction against `console.log`
- Framework-free import restrictions for `src/engine/**/*.ts`

Check production bundle budgets:

```sh
npm run budget:check
```

The configured budgets are 150 KB gzip for JavaScript and 20 KB gzip for CSS.

## Recommended full local verification

Run these commands from the repository root before opening a pull request:

```sh
npm run lint
npm run typecheck
npm test
npm run content:check
npm run build
npm run budget:check
npm run test:e2e
```

The production build and E2E web server both prepare OpenMoji assets and PWA
icons automatically. `npm run test:e2e` will build and serve the app, so a
separate preview server is not required.

## CI/CD

The CI workflow is `.github/workflows/ci.yml`. Pull requests and pushes run:

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run content:check
npm run build
npm run budget:check
npx playwright install --with-deps chromium webkit
npm run test:e2e
```

The Playwright report is uploaded as `playwright-report/` if the E2E job fails.

The deploy workflow is `.github/workflows/deploy.yml`. Pushes to `main` build
with `VITE_BASE=/onter-tap/`, upload `dist/` as a Pages artifact and deploy it
with GitHub Pages.

## Troubleshooting

### `node` or `npm` uses the wrong version

Confirm the installed version:

```sh
node --version
npm --version
```

Use Node.js 22 before running `npm ci` or any npm script.

### Playwright says the browser is missing

Run:

```sh
npx playwright install chromium webkit
```

If the host is Linux, also try:

```sh
npx playwright install --with-deps chromium webkit
```

### Port 4173 is already in use

Stop the existing preview process or change both the Playwright configuration
and manual preview command consistently. The current Playwright setup uses
port `4173`.

### Playwright cannot find a test

Check that the spec is under `tests/e2e/` and that the filename ends in
`.spec.ts`. The configured `testDir` is `./tests/e2e`.

### An existing preview server conflicts with E2E

Stop the manual preview server, then run:

```sh
npm run test:e2e
```

## Licences and credits

- Source code: [MIT](./LICENSE)
- Practice content: [CC BY-SA 4.0](./src/content/LICENSE)
- Andika font: SIL Open Font License 1.1
- Emoji artwork: [OpenMoji](https://openmoji.org/), CC BY-SA 4.0
