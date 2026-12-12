import { describe, expect, it } from 'vitest';
import { parseMdx } from '../src/lib/mdx';
import { loadWorkspace } from '../src/lib/workspaces';
import { mockAgent, palettes, surfaceEvent } from '../src/lib/actions';

describe('restricted MDX', () => {
  it('renders markdown and validated components to sanitized HAST', () => {
    const parsed = parseMdx('# Heading\n\n<Diagram title="Flow" steps={["Input", "Output"]} />\n\n<Command command="pnpm test" executable />');
    expect(parsed.widgets).toEqual([
      { name: 'Diagram', props: { title: 'Flow', steps: ['Input', 'Output'] } },
      { name: 'Command', props: { command: 'pnpm test', executable: true } },
    ]);
    expect(parsed.tree.children).toEqual(expect.arrayContaining([
      expect.objectContaining({ tagName: 'h1' }),
      expect.objectContaining({ tagName: 'div', properties: { id: 'user-content-workspace-widget-0' } }),
    ]));
  });

  it.each([
    ['import Thing from "./thing"', /Imports/],
    ['export const foo = 1', /exports/],
    ['{"expression"}', /expressions/],
    ['<Explore topic={String("x")} />', /literal values/],
    ['<Explore topic="x" actions={[...["compare"]]} />', /literal values/],
    ['<Explore topic="x" {...{}} />', /without spreads/],
    ['<iframe src="https://example.com" />', /Unknown component/],
    ['<AuthorMoment title="x" src="javascript:alert(1)" />', /HTTPS media URL/],
    ['<CodeExample file="src/../secret" />', /file/],
    ['<Explore topic="x" actions={["unknown"]} />', /actions/],
  ])('rejects %s', (source, message) => {
    expect(() => parseMdx(source)).toThrow(message);
  });

  it('removes unsafe link protocols', () => {
    const parsed = parseMdx('[unsafe](javascript:alert%281%29)');
    expect(JSON.stringify(parsed.tree)).not.toContain('javascript:');
  });

  it('loads all sections and source files in manifest order', () => {
    const workspace = loadWorkspace('agent-harness');
    expect(workspace.sections.map(section => section.id)).toEqual(['introduction', 'stack', 'loop', 'tools', 'memory', 'frameworks', 'production']);
    expect(workspace.files['src/agent.ts']).toContain('runAgent');
    expect(() => loadWorkspace('../agent-harness')).toThrow();
  });
});

it('uses distinct palettes and returns deterministic, typed, contextual events', async () => {
  expect(palettes.code).toContain('execute');
  expect(palettes.video).not.toContain('execute');
  const context = {
    workspaceId: 'agent-harness', version: '0.1.0', sectionId: 'loop', objectives: [], references: [],
    block: { kind: 'code', title: 'Turn limit', text: 'maxTurns = 6' },
    action: 'compare', messages: [{ role: 'learner', text: 'Can it stop early?' }],
  } as const;
  const input = { ...context, objectives: [], references: [], messages: [...context.messages] };
  const event = await mockAgent.explore(input);
  expect(event).toEqual(await mockAgent.explore(input));
  expect(surfaceEvent.parse(event).surface).toBe('comparison');
  expect(event.response).toContain('Can it stop early?');
  expect(event.response).toContain('maxTurns = 6');
});

it('accepts nested literal media props and rejects computed object keys', () => {
  const content = '<AuthorMoment title="Example" media={{src: "/recording.mp4", duration: 15}} />';
  expect(parseMdx(content).widgets[0]).toEqual({ name: 'AuthorMoment', props: { title: 'Example', media: { src: '/recording.mp4', duration: 15 } } });
  expect(() => parseMdx('<AuthorMoment title="Example" media={{["src"]: "/recording.mp4"}} />')).toThrow(/literal values/);
});
