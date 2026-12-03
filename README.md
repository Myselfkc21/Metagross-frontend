# Metagross Web

The web app for [Metagross](https://github.com/Myselfkc21/Metagross), a multi-agent workflow engine whose workflows improve themselves from human feedback. Design workflows of LLM agents on a canvas, run them, watch every step live, and approve or reject at human checkpoints. When a result is wrong, Autopilot finds the cause and proves a fix.

![Autopilot: root cause, the proposed fix as a diff, and the evidence from re-running the failing input](docs/screenshots/autopilot.png)

## Features

- **Autopilot: self-improving workflows.** Mark a result "Needs work" and say what was wrong, or reject it at an approval step. Autopilot then:
  - reads every step of the run and pinpoints the agent at fault
  - rewrites that agent's instructions, shown as a word-level diff
  - re-runs the failing input as a sandboxed test, and has an impartial AI judge score old against new

  You get the root cause, the evidence ("quality 4 → 8, cost −1%") and a one-click Apply, with Revert if needed.
- **Describe it, get a workflow.** Explain a business process in plain English ("screen job applicants and have HR approve the shortlist") and AI designs the agents, parallel branches and approval checkpoints. Preview the design, then open it in the editor with a sample input ready to run.
- **Cost and usage analytics.** Spend per day, runs by outcome, cost per workflow, model mix, and human-in-the-loop metrics (approval rate, time to decide) over 7, 30 or 90 days. Every run and step shows its tokens and estimated cost.
- **Sign in with Google, or try the demo.** Workflows are private to each account. Visitors can explore a shared demo account with sample workflows, with no sign-up; a daily quota keeps it from running up costs.
- **Visual editor.** Add agent and approval steps, then connect them by dragging. Connections that would create a cycle are blocked as you draw. Each step has its own instructions, model and tools.
- **Templates.** A parallel research brief, a vendor risk assessment with procurement sign-off, and a content pipeline with editorial approval.
- **Live runs.** Steps update in real time over Server-Sent Events. The canvas highlights what's running, and the final result appears as soon as the run completes.
- **Human in the loop.** Runs pause at approval steps. Review the content, add a note for the next step, then approve or reject.
- **Run history.** Filter executions by workflow and status (the filters live in the URL, so they can be shared). Re-run with the same input, or cancel a run in progress.
- **Dashboard.** Totals, success rate, average duration, and runs that are waiting for you.
- **Polish.** Light, dark and system themes; a warning before you leave with unsaved changes; keyboard shortcuts (<kbd>⌘/Ctrl</kbd>+<kbd>S</kbd> to save, <kbd>⌘/Ctrl</kbd>+<kbd>Enter</kbd> to run); responsive layout.

| Feedback → Autopilot | Analytics | AI workflow generator |
| --- | --- | --- |
| ![Rating a run and handing it to Autopilot](docs/screenshots/autopilot-feedback.png) | ![Analytics](docs/screenshots/analytics.png) | ![AI workflow generator](docs/screenshots/ai-generator.png) |

| Sign in | Dashboard | Editor |
| --- | --- | --- |
| ![Sign in](docs/screenshots/login.png) | ![Dashboard](docs/screenshots/dashboard.png) | ![Editor](docs/screenshots/editor.png) |

## Getting started

You need Node 20+ and a running [Metagross API](https://github.com/Myselfkc21/Metagross). Sign-in options come from the API: set `GOOGLE_CLIENT_ID` there to enable Google, and add this app's origin (e.g. `http://localhost:5173`) to the OAuth client's authorized JavaScript origins.

```bash
npm install
cp .env.example .env.local   # set VITE_API_URL if the API isn't on localhost:3000
npm run dev                  # http://localhost:5173
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server with hot reload |
| `npm run build` | Typecheck and build for production into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no emit |
| `npm test` | Unit tests (Vitest) |
| `npm run format` | Prettier |

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS, React Flow (canvas), Recharts (analytics), TanStack Query (server state), React Router, Google Identity Services (sign-in), Sonner (toasts), and Lucide (icons).

### Authentication

Signing in (with Google or the demo account) returns an access token from the API, kept in `localStorage` and sent as a bearer token on every request. The live-update stream passes it as a query parameter, because `EventSource` can't set headers. Any `401` signs the user out and returns them to the sign-in page, which then sends them back to where they were going.

## Project structure

The code is organised by feature. Each feature owns its pages, components, data hooks and logic; shared building blocks live outside `features/`.

```
src/
├── api/                    typed API client: fetch wrapper, endpoints, response types
├── app/                    app shell, router, providers, error and 404 pages
├── components/ui/          design-system primitives (button, dialog, field, badge…)
├── features/
│   ├── auth/               session provider, Google button, sign-in page, route guard, user menu
│   ├── autopilot/          run feedback, improvement list and review page, word-level diff (+ tests)
│   ├── analytics/          analytics page and charts
│   ├── dashboard/          overview page
│   ├── workflows/
│   │   ├── components/     canvas node, inspector, create (AI / template), run and delete dialogs
│   │   ├── lib/            graph conversion, auto-layout, validation (+ tests)
│   │   ├── pages/          workflow list, editor
│   │   └── queries.ts      React Query hooks
│   └── executions/
│       ├── components/     executions table, step timeline, approval panel
│       ├── hooks/          live SSE stream that patches the query cache
│       ├── pages/          execution list, live execution view
│       ├── queries.ts
│       └── status.ts       one source of truth for status labels, colours and icons
├── lib/                    formatting, theme, small hooks
└── config.ts               environment
```

### How live updates work

`useExecutionStream` opens an `EventSource` to `GET /stream/:id`. The server sends a snapshot of the run on every connect, followed by step and execution events. The hook applies each event directly to the React Query cache entry for that execution, so every component reading `useExecution(id)` re-renders with no extra state to keep in sync. A dropped connection reconnects automatically, and the new snapshot fills in anything missed. The stream closes once the run has finished and no step is still in flight.

## Deployment

The app is a static single-page app. `vercel.json` rewrites every path to `index.html` so client-side routes work on reload. `VITE_API_URL` is read at build time; `.env.production` holds the default for production builds.
