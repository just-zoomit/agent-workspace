# MDX component reference

Use standard Markdown and place registered components on their own lines. Component property names are case sensitive. Strings can use quotes. Arrays, numbers, and booleans can use literal expressions in braces. Component schemas reject undeclared properties and type mismatches.

| Component | Required properties | Optional properties |
| --- | --- | --- |
| `Explore` | `topic` | `actions` |
| `CodeExample` | `file` under `src/` | `language`, `actions` |
| `AuthorMoment` | `title` | `instructor`, `presentation` (`bubble` or `inline`), `src`, `poster`, `duration` (seconds), `transcript`, `media` (object with `src` and optional `poster` and `duration`) |
| `Command` | `command` | `executable`, `explorable` |
| `Concept` | `title` | `description`, `kind` (`concept`, `dependency`, or `configuration`) |
| `DeepDive` | `topic` | `actions` |
| `Comparison` | `title` | |
| `Diagram` | `title` | `steps` (2–12 strings) |
| `Checkpoint` | `question`, `answer` | |

```mdx
# Request lifecycle

<Diagram title="From prompt to result" steps={["Request", "Validate", "Respond"]} />

<Explore topic="Validation boundaries" actions={["explain", "limitations"]} />

<AuthorMoment title="What I inspect first" presentation="bubble" />
```

Fenced Markdown code has the code action palette in Learning Studio. Commands marked executable open a demonstration surface. Comparison opens the seeded TypeScript and Python decision lab. Author Moment accepts local media paths or HTTPS URLs and displays a placeholder if there is no recording. For an explorable code file, include the source path in the manifest. New local drafts initially have an empty source list, so use fenced code for their original examples.

Author Studio reports parser and schema errors in the preview. Export validates and downloads the current section. See `src/lib/actions.ts` for action identifiers and `src/lib/mdx.ts` for component schemas.
