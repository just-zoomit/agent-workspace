import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMdx from 'remark-mdx';
import remarkRehype from 'remark-rehype';
import rehypeSanitize from 'rehype-sanitize';
import { actionId } from './actions';
import { z } from 'zod';

const text = z.string().trim().min(1);
const actions = z.array(actionId).optional();
const sourcePath = text.regex(/^src\/(?:[\w-]+\/)*[\w.-]+$/);
const mediaUrl = text.refine(value => /^\/(?!\/)[\w./%-]+$/.test(value) || /^https:\/\//i.test(value) && URL.canParse(value), 'Use a local path or an HTTPS media URL.');

const media = z.strictObject({ src: mediaUrl, poster: mediaUrl.optional(), duration: z.number().positive().optional() });

export const components = {
  Explore: z.strictObject({ topic: text, actions }),
  CodeExample: z.strictObject({ file: sourcePath, language: text.optional(), actions }),
  AuthorMoment: z.strictObject({ title: text, instructor: text.optional(), presentation: z.enum(['bubble', 'inline']).optional(), src: mediaUrl.optional(), poster: mediaUrl.optional(), duration: z.number().positive().optional(), transcript: text.optional(), media: media.optional() }),
  Command: z.strictObject({ command: text, executable: z.boolean().optional(), explorable: z.boolean().optional() }),
  Concept: z.strictObject({ title: text, description: text.optional(), kind: z.enum(['concept', 'dependency', 'configuration']).optional() }),
  DeepDive: z.strictObject({ topic: text, actions }),
  Comparison: z.strictObject({ title: text }),
  Diagram: z.strictObject({ title: text, steps: z.array(text).min(2).max(12).optional() }),
  Checkpoint: z.strictObject({ question: text, answer: text }),
};
export type ComponentName = keyof typeof components;
export type Props<K extends ComponentName> = z.infer<(typeof components)[K]>;
export type Widget = { [K in ComponentName]: { name: K; props: Props<K> } }[ComponentName];

type Node = {
  type: string;
  name?: string;
  value?: unknown;
  children?: Node[];
  attributes?: Node[];
  data?: { estree?: { body: Expression[] } };
  position?: { start: { line: number; column: number } };
};
type Expression = {
  type: string;
  expression?: Expression;
  value?: unknown;
  elements?: (Expression | null)[];
  properties?: Expression[];
  key?: Expression;
  name?: string;
  computed?: boolean;
  shorthand?: boolean;
  method?: boolean;
  kind?: string;
  operator?: string;
  argument?: Expression;
};
type Literal = null | string | number | boolean | Literal[] | { [key: string]: Literal };

function literal(node?: Expression): Literal {
  if (node?.type === 'Literal' && (node.value === null || ['string', 'boolean'].includes(typeof node.value) || typeof node.value === 'number' && Number.isFinite(node.value))) return node.value as Literal;
  if (node?.type === 'UnaryExpression' && node.operator === '-' && node.argument?.type === 'Literal' && typeof node.argument.value === 'number' && Number.isFinite(node.argument.value)) return -node.argument.value;
  if (node?.type === 'ArrayExpression') return (node.elements ?? []).map(item => literal(item ?? undefined));
  if (node?.type === 'ObjectExpression') {
    const entries = new Map<string, Literal>();
    for (const property of node.properties ?? []) {
      const key = property.key?.type === 'Identifier' ? property.key.name : property.key?.value;
      if (property.type !== 'Property' || property.computed || property.shorthand || property.method || property.kind !== 'init' || typeof key !== 'string' || ['__proto__', 'prototype', 'constructor'].includes(key) || entries.has(key)) break;
      entries.set(key, literal(property.value as Expression));
    }
    if (entries.size === node.properties?.length) return Object.fromEntries(entries);
  }
  throw new Error('Use literal values only (strings, numbers, booleans, arrays, or objects).');
}

const parser = unified().use(remarkParse).use(remarkMdx);
const convert = unified().use(remarkRehype);
const sanitize = unified().use(rehypeSanitize);

export function parseMdx(source: string) {
  const widgets: Widget[] = [];
  const tree = parser.parse(source);
  function visit(node: Node) {
    const location = node.position?.start;
    try {
      if (node.type === 'mdxjsEsm' || node.type === 'mdxFlowExpression' || node.type === 'mdxTextExpression' || node.type === 'html') {
        throw new Error('Imports, exports, HTML, and executable expressions are unsupported.');
      }
      if (node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement') {
        if (!node.name || !Object.hasOwn(components, node.name)) throw new Error(`Unknown component ${node.name ?? 'fragment'}. Use a registered component.`);
        if (node.type === 'mdxJsxTextElement' || node.children?.length) throw new Error('Place a self-closing component on its own line.');
        const name = node.name as ComponentName;
        const values = new Map<string, Literal>();
        for (const attribute of node.attributes ?? []) {
          if (attribute.type !== 'mdxJsxAttribute' || !attribute.name || values.has(attribute.name)) throw new Error('Use unique named properties without spreads.');
          const value = attribute.value;
          values.set(attribute.name, value === null ? true : typeof value === 'string' ? value : literal((value as Node)?.data?.estree?.body[0]?.expression));
        }
        const result = components[name].safeParse(Object.fromEntries(values));
        if (!result.success) throw new Error(`${name}: ${result.error.issues.map(issue => `${issue.path.join('.') || 'properties'}: ${issue.message}`).join('; ')}`);
        const index = widgets.push({ name, props: result.data } as Widget) - 1;
        Object.assign(node, { type: 'workspaceWidget', data: { hName: 'div', hProperties: { id: `workspace-widget-${index}` } } });
        return;
      }
    } catch (error) {
      throw new Error(`${location ? `Line ${location.line}, column ${location.column}: ` : ''}${(error as Error).message}`);
    }
    node.children?.forEach(visit);
  }

  visit(tree as Node);
  return { tree: sanitize.runSync(convert.runSync(tree)), widgets };
}
