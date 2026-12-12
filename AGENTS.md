# Agent Workspace development

- Use pnpm and keep the Next.js App Router application in `src/`.
- Keep repository content in `workspaces/`, with a validated manifest and ordered MDX sections.
- Run user-authored and repository MDX through the same restricted parser. Add a schema for every new component, keep props literal, and render sanitized HAST.
- Keep integrations behind the typed agent adapter and use validated surface events. Label fixture responses and simulated execution in the UI.
- Keep browser persistence in the local store. Copy public workspace content and attribution when remixing.
- Run lint, type checking, unit and browser tests, and the production build before changing implementation status.
