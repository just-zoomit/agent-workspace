# Agent Workspace

Agent Workspace is a local-first developer learning studio. Read an MDX tutorial, use contextual actions to explore the code and decisions behind it, and remix it into an editable draft.

## Run locally

Use Node.js 22 or later and pnpm 9.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open [Agent Workspace](http://localhost:3000). Choose **Open workspace** for the sample tutorial and **Author Studio** to create a draft. Remixing the sample copies its content and preserves attribution. The browser stores drafts, saved workspaces, follows, reading position, and theme locally.

The install downloads development dependencies. The running application uses local Monaco assets and needs no model credentials or hosted backend. An author can optionally link remote HTTPS video or Markdown images.

## Verify

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
pnpm build
pnpm start
```

Set `WORKSPACE_CHROME_CHANNEL=chrome` to run Playwright against an installed Google Chrome. Set `WORKSPACE_E2E_PRODUCTION=1` after building to run the browser suite against the production server. Playwright normally starts its own server on port 3017. Use `WORKSPACE_E2E_PORT` to target a different port.

## Author a repository workspace

Create a directory beneath `workspaces/` using the [featured manifest](workspaces/agent-harness/workspace.json) as a template. Add ordered sections to `sections/`, list the files you want to expose under `src/`, and register the workspace ID in `src/lib/catalog.ts`. Restart the development server or rebuild for deployment. Author Studio can export an individual section as MDX.

- [Product vision](docs/product-vision.md)
- [Architecture](docs/architecture.md)
- [Design system](docs/design-system.md)
- [MDX component reference](docs/mdx-components.md)
- [Implementation status](docs/implementation-status.md)
- [Roadmap](docs/roadmap.md)

Licensed under the MIT License.
