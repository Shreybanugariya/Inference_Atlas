# Inference Atlas: agent guide

A learning site for AI inference engineering (the main track, taught in depth), GPU/CPU
hardware, fine-tuning, and Designing Data-Intensive Applications (DDIA), built around
interactive 2D visualizations. The owner opens it every day to learn, and it also sits on
their portfolio.

Style references: bbycroft.net/llm, poloclub.github.io/transformer-explainer,
projector.tensorflow.org, systemdesignvisualizer.online, learn-arduino-red.vercel.app.

**Read `docs/ROADMAP.md` before starting work.** It has every module's spec and status, the
decision log, and the session log. Work on the item marked `next`; if none, the first
`todo` in the current phase, unless the owner asks for another.

## Stack (decided; change only with the owner's approval, and log it in the roadmap)

- pnpm workspace. `apps/web` is the site. `apps/api` (Node) is added in Phase B, not before.
- `apps/web`: Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + React Router 7
  (`react-router` ^7.18, library mode, `createBrowserRouter`). Builds to static files in `apps/web/dist`, so it
  deploys to Vercel, Render (static site), or nginx (Dockerfile) unchanged.
- SPA routing: every host rewrites unknown paths to `/index.html` (`vercel.json`,
  `render.yaml`, `deploy/nginx.conf`). `VITE_HASH_ROUTER=1` switches to hash routing for
  hosts that cannot rewrite.
- Lessons in MDX (`@mdx-js/rollup`) with remark-gfm, remark-math + rehype-katex, and Shiki
  (`@shikijs/rehype`, highlighted at build time).
- Visualizations: SVG + `motion` for animated 2D diagrams; add `@xyflow/react` for
  node/edge architecture graphs and `d3` (scales and shapes only; React owns the DOM) for
  charts when the first module needs them. `@react-three/fiber` only where 3D teaches
  something 2D cannot. In-browser real data where cheap (`gpt-tokenizer`,
  `@huggingface/transformers`), loaded lazily on the page that needs it and never on page load.
- Tests: Vitest for engines and pure logic, Playwright for smoke tests at desktop and 375px.

## Layout

```
apps/web/
  src/
    pages/                     Home (Today), Journey, Review, Glossary, Track, Lesson, NotFound
    content/curriculum.ts      registry: tracks, parts, modules, status, prerequisites
    content/lessons.ts         auto-loads content/<track>/<slug>.mdx
    content/<track>/<slug>.mdx lesson text
    content/<track>/<slug>.quiz.ts  the lesson's quiz (also feeds spaced repetition)
    content/glossary.ts        terms for <Term> hover cards, /glossary, and search
    content/curriculum.test.ts integrity checks (prereqs, glossary links, lesson files)
    components/lesson/         shared lesson parts (template below)
    components/viz/<slug>/     one folder per module's visualizations (rendering only)
    engines/<slug>/            pure TS math and step arrays, with index.test.ts
    engines/<slug>/lessonNumbers.ts  every number a lesson states, computed from the engine
    lib/colors.ts              concept -> color mapping
    lib/progress/              progress store, repository interface, streaks
    lib/review.ts              Leitner spaced repetition over stored quiz answers
    lib/workbench.ts           "your setup" shared by every lesson; stored in ProgressData.setup, validated on read
    lib/theme.ts               light / dark / system theme (device preference, local-only by design)
    lib/tokenizer.ts           lazy GPT-4 cl100k tokenizer (gpt-tokenizer)
    theme-light.css            generated light palette (scripts/gen-light-theme.py)
    data/models.ts             model configs from Hugging Face config.json
    data/hardware.ts           GPU specs (H100 SXM, H200 SXM so far), verified against NVIDIA pages
  e2e/                         Playwright tests
notebooks/                     Python/Colab notebooks (fine-tuning track)
docs/ROADMAP.md                plan, specs, status, decisions, session log
```

`content/curriculum.ts` is the single source of truth for navigation. Add or reorder
modules there, never by hardcoding links. Set `status: 'ready'` only when the module meets
the definition of done.

## Engines and views

- An engine is plain TypeScript in `src/engines/<slug>/` with no React. It computes every
  real number on the page (bytes, FLOPs, shapes, latency) and produces step arrays
  (each step: `caption` plus the data to draw).
- Each engine has Vitest tests whose expected values are worked out by hand in a comment.
  These tests are how we catch wrong facts. See `engines/memory-math` for the pattern.
- Numbers in lesson prose and `Predict` answers come from the engine too: export them from
  `engines/<slug>/lessonNumbers.ts` and import them in the MDX (`answer={MM.l8WeightsBf16GB}`).
  Never type a computed number into MDX by hand. A test pins each exported value.
- Show a spec from `src/data/` with `SourcedValue` (source on hover, "unverified" badge when
  `verified: false`). NVIDIA quotes Tensor Core FLOPS with sparsity; use `denseBf16Tflops()`.
- FLOPs per token = 2 x matmul parameters (`matmulParams()`: everything except the
  embedding table, which is a lookup). Link bandwidths (PCIe, NVLink) are stored per
  direction; vendor tables usually add both directions together.
- Components in `components/viz/` only draw engine output. No formulas in components.
- One engine can feed several views (memory-math feeds its lesson, KV cache, and planners).

## Lesson template

The page shell (`pages/Lesson.tsx`) renders the title, summary, prerequisites, the
`PipelineMap` "Where you are" strip (from the module's `journey` and `hardware` fields),
and the Mark complete button. The MDX file supplies these sections, in this order:

1. **Why it matters**: 2-4 sentences and at least one concrete number.
2. **Theory**: short paragraphs, defined terms, formulas in KaTeX.
3. **Interactive visualization**: the main event, then `Knob`s and a live `Calculator`
   where numbers matter.
4. **Code**: real Python (PyTorch / Hugging Face) with the exact input and the printed
   output. Run it to get the output; never invent output. Link a notebook when it should
   be run on a GPU.
5. **Numbers to remember**: `NumbersTable` with units and sources.
6. **Interview angle**: a `Callout type="interview"` with one question to answer out loud.
7. **Check yourself**: `Quiz`, 3-5 questions with explanations. Put the questions in
   `<slug>.quiz.ts` and import them (`<Quiz questions={quiz} />`); question ids must stay
   stable, because review history is keyed by them.
8. **Explain it back**: `ExplainBack` with one prompt and `keyPoints` (3-4 points, each a
   list of keyword groups) for the self-check.
9. **Go deeper**: `Sources`, each with a one-line reason.

Core path first: `CORE_PATH` in `content/curriculum.ts` lists the lessons to build next, in
order. Closed models (Claude, GPT, Gemini): never state sizes or architectures; teach what
their APIs expose, from provider docs, with the date checked.

Basics first: write for someone who has only read `inference/primer`. Introduce each new
term in one plain sentence before any formula, and link core terms to their primer card
(`/inference/primer#kv-cache`) or wrap them in `<Term>`. See the teaching principle in the
roadmap. `ConceptCard` (term, one-liner, analogy, why, deeper links, diagram) is the
format for introducing a core idea.

Available in MDX without imports: `Callout`, `ShapeTag`, `NumbersTable`, `Quiz`,
`ExplainBack`, `Sources`, `Term` (glossary hover card), `Predict` (guess, then reveal).
Import module-specific vizzes at the top of the MDX file.

Interactivity rules for every lesson:
- Put at least two `Predict` blocks before the numbers they ask about.
- Wrap the first use of each glossary term in `<Term id="...">`; add missing terms to
  `content/glossary.ts` (short, accurate, with the lesson `href`).
- Vizzes that take a model, precision, GPU memory, context, or batch read and write
  `useWorkbench()` instead of local state, so choices carry between lessons.

## Visualization rules

- Animated vizzes use `StepPlayer`: play/pause, step, scrub, reset, speed, caption,
  keyboard (Space, arrows, Home). Steps are data from an engine, not scattered timeouts.
- Deterministic: same input, same frames. Seed any randomness.
- Label illustrative values as "illustrative". Real specs come from `src/data/` with a
  source shown in a tooltip, footnote, or table.
- Works at 375px wide without horizontal page scroll, respects `prefers-reduced-motion`
  (`useReducedMotion` from motion), has keyboard-accessible controls and `aria-label`s.
- Colors come from `lib/colors.ts` (mirrored as `--color-*` in `styles.css`): weights
  blue, activations amber, KV cache emerald, compute rose, memory traffic violet, tokens
  cyan. The same concept looks the same on every page.
- Wrap self-styled components in `not-prose` so lesson typography does not leak into them.
- Theming: write dark-first Tailwind classes (`bg-slate-900`, `text-slate-100`). The light
  theme inverts each color scale underneath via CSS variables, so do not add `dark:`
  variants, and do not hardcode hex colors in classes (use `bg-page`, `bg-side`, or the
  scales). Concept colors from `lib/colors.ts` are mid-tones that read on both themes.
  Check every new viz in both themes.

## Accuracy

Wrong facts are the worst bug on a learning site. Hardware numbers, model dimensions, and
paper claims need a primary source (vendor datasheet, paper, official docs, model card).
Every value in `src/data/` carries `source`, `verifiedOn`, and `verified`. If you cannot
verify a value, set `verified: false` (the UI shows an "unverified" badge) or leave it
out. Never guess silently. Fast-moving specs (Rubin, NVLink 6, newest Apple chips) must be
re-checked in the session that uses them. Check every link before adding it. Prefer the
Hugging Face config.json and model card over blog summaries. Label simplifications with a
`Callout type="simplified"` that says what was left out.

## Content rules

- DDIA lessons are written in our own words, organized by concept, with a link to the book.
  Do not copy its text or redraw its figures; build original diagrams.
- Link to videos and articles; do not reproduce their content.
- No em dash characters anywhere: UI copy, lessons, docs, commit messages. Use `:`, `,`, or `-`.

## Progress and the future backend

- UI code talks only to `lib/progress/store.ts` (`progress.*` actions, `useProgress()`).
- Storage sits behind `ProgressRepository` (`lib/progress/types.ts`). Today it is
  `localStorageRepository`. In Phase B an `apiRepository` calls the Node API and is
  plugged in with `progress.useRepository(...)`. Do not call `localStorage` anywhere else.
- Keep `ProgressData` versioned (`version: 1`). Changing its shape needs a migration;
  adding an optional field (like `setup`) does not.
- All user data (progress, quiz answers, notes, your setup) goes through the progress
  store. Only device preferences (theme, hide-planned toggle) may use `localStorage`
  directly, and they stay local when the backend arrives.

## Commands (run from the repo root)

```
pnpm install
pnpm dev          # local dev server (http://localhost:5173)
pnpm lint
pnpm typecheck
pnpm test         # Vitest
pnpm e2e          # Playwright; PW_CHANNEL=chrome uses an installed Chrome
pnpm build        # static build to apps/web/dist
```

Definition of done for a module: lint, typecheck, test, build, and e2e pass; you have
opened the page at desktop and 375px and stepped through every visualization; every
number is in `src/data/` or derived by a tested engine; every link is checked; the module
is `ready` in the registry and has a route in `e2e/smoke.spec.ts`.

## Handoff between agents (Amp and Claude Code)

1. Read the session log at the bottom of `docs/ROADMAP.md` and `git log --oneline -10`.
2. Work on one module at a time. Commit each finished piece with a clear message
   (e.g. `feat(kv-cache): engine and tests`).
3. When you stop: update statuses in the roadmap (`todo`, `next`, `in progress`, `done`,
   `blocked`), mark the following item `next`, record architecture decisions in the
   decision log, and add a session log entry (date, agent, what changed, what is next,
   open questions). Keep entries to a few lines.
