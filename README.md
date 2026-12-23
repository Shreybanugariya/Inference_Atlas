# Inference Atlas

Learn AI inference engineering from silicon to sentence: how a prompt becomes tokens,
vectors, matrix multiplies on a GPU, and a streamed answer, and how to make that fast and
cheap at scale. Every lesson has an interactive visualization, real numbers from model
configs and vendor datasheets, runnable code with its output, and a quiz.

Tracks: Inference Engineering (main, 46 lessons), Hardware for AI, Fine-tuning, and
Designing Data-Intensive Applications.

## Run locally

```bash
corepack enable          # provides pnpm
pnpm install
pnpm dev                 # http://localhost:5173
```

## Checks

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
pnpm e2e                 # needs `npx playwright install chromium`, or PW_CHANNEL=chrome
```

## Deploy

- **Vercel**: import the repo. `vercel.json` sets the build and SPA rewrites. No settings needed.
- **Render**: New > Blueprint, pick the repo. `render.yaml` creates a static site.
- **Self-host**: `docker build -t inference-atlas . && docker run -p 8080:80 inference-atlas`

## Working on it

`AGENTS.md` has the conventions (read by Amp and Claude Code; `CLAUDE.md` imports it).
`docs/ROADMAP.md` has the build queue, module specs, decisions, and session log.

## Author

Created by Shrey Banugaria ([LinkedIn](https://in.linkedin.com/in/shrey-banugaria)). The project is open source: issues and pull requests are welcome at [github.com/Shreybanugariya/Inference_Atlas](https://github.com/Shreybanugariya/Inference_Atlas).
