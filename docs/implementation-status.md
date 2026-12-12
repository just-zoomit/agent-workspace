# Implementation status

## Available locally

- Discovery, following, library, creator profile, collaboration preview, and settings.
- Seven-section MDX tutorial with contextual actions, section links, a collapsible outline, and previous and next navigation.
- Resizable exploration workspace with per-surface conversations, source browsing, links, flow diagrams, and a TypeScript/Python decision lab.
- Author Studio with local Monaco assets, a restricted MDX live preview, component insertion, metadata, section creation and ordering, and per-section MDX export.
- Local save, follow, and remix. Remix records source author and version.
- Author Moment playback and expansion for supported sources. The bundled tutorial uses recording placeholders.

## Demonstration data and current limits

Agent output is deterministic fixture content. The term performance refers to engineering considerations in the comparison and demonstration surfaces. Browser, terminal, and application preview provide labeled demonstration states without a connected environment. Community content is seeded. Drafts and activity stay in the current browser and are subject to its storage limits. Share links point to published repository-backed tutorial sections. Publishing, synchronization, GitHub import, multiauthor editing, real agent calls, and recording capture are future work.

## Verification

- ESLint and TypeScript passed.
- Vitest passed 15 tests covering restricted MDX, manifest loading, and deterministic action events.
- Next.js built successfully. Playwright passed four Chromium workflows against that build, including desktop and mobile reading, comparison, resizing, draft reload, MDX export, discovery filters, saves, and following.
- The production dependency audit reported no known vulnerabilities at verification time.
