import { z } from 'zod';

export const actions = {
  explain: ['Explain', 'explanation'],
  compare: ['Compare alternatives', 'comparison'],
  limitations: ['Explore limitations', 'explanation'],
  performance: ['Performance', 'performance'],
  reference: ['API reference', 'documentation'],
  execute: ['Execute', 'terminal'],
  visualize: ['Visualize', 'diagram'],
  examples: ['Examples', 'code'],
  checkpoint: ['Check understanding', 'explanation'],
  libraries: ['Compare libraries', 'comparison'],
  security: ['Security', 'explanation'],
  demonstrate: ['Demonstrate', 'preview'],
  why: ['Explain why', 'explanation'],
  troubleshoot: ['Troubleshoot', 'explanation'],
  summarize: ['Summarize', 'explanation'],
  discuss: ['Discuss', 'explanation'],
  deepDive: ['Deep dive', 'explanation'],
  related: ['Show related code', 'code'],
  custom: ['Ask a question', 'explanation'],
} as const;

export const actionId = z.enum(Object.keys(actions) as [keyof typeof actions, ...(keyof typeof actions)[]]);
export type Action = z.infer<typeof actionId>;
export const palettes = {
  code: ['explain', 'compare', 'limitations', 'performance', 'reference', 'execute'],
  concept: ['explain', 'visualize', 'compare', 'examples', 'checkpoint'],
  dependency: ['reference', 'libraries', 'limitations', 'performance', 'security'],
  configuration: ['demonstrate', 'why', 'limitations', 'troubleshoot'],
  video: ['summarize', 'discuss', 'deepDive', 'related'],
} satisfies Record<string, Action[]>;
export type ContentKind = keyof typeof palettes;

export const surfaceType = z.enum(['explanation', 'comparison', 'code', 'documentation', 'browser', 'terminal', 'diagram', 'performance', 'video', 'preview']);
export type SurfaceType = z.infer<typeof surfaceType>;
export type Block = {
  kind: ContentKind;
  title: string;
  text?: string;
  transcript?: string;
  source?: string;
  media?: string;
  presentation?: 'bubble' | 'inline';
  actions?: Action[];
};
export type ExplorationContext = {
  workspaceId: string;
  version: string;
  sectionId: string;
  block: Block;
  action: Action;
  objectives: string[];
  references: string[];
  messages: { role: 'learner' | 'agent'; text: string }[];
};
export const surfaceEvent = z.object({ type: z.literal('surface.open'), surface: surfaceType, title: z.string().min(1), response: z.string() });
export interface AgentAdapter {
  explore(context: ExplorationContext): Promise<z.infer<typeof surfaceEvent>>;
}

const notes: Record<string, string> = {
  introduction: 'The harness owns orchestration around a model call: when to call a tool, what to retain, when to stop, and what to report.',
  stack: 'TypeScript can share schemas across a web stack. Python can shorten integration with Python-native evaluation and data tooling. Choose based on ownership and deployment constraints.',
  loop: 'A bounded loop alternates model decisions and tool results. A turn limit caps tool rounds, while a deadline separately caps waiting.',
  tools: 'Expose narrow tools with validated arguments. Check authorization at dispatch time and return structured errors the model can reason about.',
  memory: 'Keep durable records separate from the context window. Summarize older turns while preserving provenance and keeping recent tool results intact.',
  frameworks: 'Evaluate the abstraction against your failure modes: inspectability, checkpointing, cancellation and the cost of replacing a provider.',
  timeout: 'A response timeout leaves the outcome unknown. Check the service’s operation status or rely on an explicit retry contract.',
  idempotency: 'Associate an operation identifier with its payload, then record the effect and identifier together where possible.',
  production: 'Use request budgets, cancellation, observability and idempotency keys to control cost and make retries predictable.',
};

const prompts: Partial<Record<Action, string>> = {
  limitations: 'Consider what happens on timeout, malformed input, or a repeated side effect.',
  security: 'Validate inputs at the boundary, enforce least privilege and treat tool and model output as untrusted data.',
  checkpoint: 'Which responsibility belongs to the application, and what would you test before shipping?',
  troubleshoot: 'Start by isolating the failing boundary and checking the structured input and result.',
  compare: 'Compare the same harness responsibilities in each language.',
  libraries: 'Compare ownership of schemas, runtime behavior and observability when selecting a library.',
  performance: 'Measure model latency, tool wait, serialization and cold starts independently under the same workload.',
  execute: 'Review the command and its expected inputs before running it in your own environment.',
  discuss: 'Which assumption in this commentary would change for your own team?',
};

export const mockAgent: AgentAdapter = {
  async explore(context) {
    const { action, block, sectionId, messages } = context;
    const question = messages.filter(message => message.role === 'learner').at(-1)?.text;
    const excerpt = (block.transcript ?? block.text)?.trim().slice(0, 220);
    const note = notes[sectionId] ?? 'Identify the inputs, the expected result and the boundary responsible for validation.';
    return surfaceEvent.parse({
      type: 'surface.open',
      surface: actions[action][1],
      title: block.title,
      response: [question ? `For your question “${question}”, apply this lens to ${block.title}:` : null, note, excerpt ? `Selected material: ${excerpt}` : null, prompts[action]].filter(Boolean).join('\n\n'),
    });
  },
};
