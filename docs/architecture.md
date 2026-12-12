# Architecture

The Next.js App Router serves routes from one application. Server code loads and validates public manifests and reads explicitly listed source files. The browser receives the workspace as serializable data. Interactive state lives in React and Zustand.

## Content and rendering

`src/lib/workspaces.ts` validates workspace IDs, manifests, paths, and section uniqueness. `src/lib/mdx.ts` parses Markdown and MDX with Remark, replaces registered widgets with inert markers, converts to HAST, and sanitizes the result with Rehype. `ReadingMdx` maps sanitized HTML and validated widgets to React for both studios.

MDX input can describe literal component props. JavaScript expressions, HTML, imports, exports, JSX spreads, computed keys, and unregistered components are rejected. The renderer uses JSX runtime element creation from sanitized HAST. Keep any future upload, import, or publish flow on the same validation boundary, add payload limits before accepting remote input, and validate media provenance before publishing. Consider an isolated rendering origin and content security policy for hosted publishing.

## Register a contextual action

Add its identifier, label, and destination to `src/lib/actions.ts`. List it in the applicable content palettes and add mock response behavior. The contextual selection captures the workspace version, section, learning objective, references, selected block, and conversation. All workspace opening events pass through the Zod event schema.

## Register a workspace surface

Extend `surfaceType`, add a React renderer in `src/components/surfaces.tsx`, and expose it in the workspace capability list or attach it to an action. Learning Studio manages opening, closing, focus, maximization, and conversations. Surface components receive the selected block and workspace. Keep operational permissions at service boundaries when adding real capabilities.

## Integrate an agent provider

Implement `AgentAdapter.explore` with the existing `ExplorationContext` and validated event result. Keep network calls and provider credentials on the server. A future streaming transport can carry versioned workspace events without coupling surfaces to a model SDK. Preserve cancellation, per-run limits, and message provenance in that transport.

## Persistence and attribution

`src/lib/local-store.ts` owns browser persistence. A remix receives a new UUID and an origin record containing the source workspace ID, version, title, and author. Only shipped public fixtures enter the current remix flow. Future publishing should store immutable versions, scoped attachments, a stable origin reference, and permissions in a persistence adapter. Real instructor video is rendered through standard video elements. A future recording service can add storage IDs, transcript state, and synchronized replay metadata.
