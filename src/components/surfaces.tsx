'use client';

import { useState, type ComponentType } from 'react';
import { ArrowRight, ExternalLink } from 'lucide-react';
import type { Block, SurfaceType } from '@/lib/actions';
import type { Workspace } from '@/lib/workspace-types';
import { Code, Flow } from './reading-mdx';
import { Button } from './ui/button';

type SurfaceProps = { workspace: Workspace; block: Block };
const dimensions = [
  ['Ecosystem', 'Shared web schemas, streaming UI, and npm packages.', 'Python-native data, evaluation, and ML tooling.'],
  ['Deployment', 'Deploy to Node or a compatible runtime. Check runtime API compatibility.', 'Deploy to a Python service or worker. Check native dependencies and packaging.'],
  ['Performance', 'Async I/O supports overlapping network calls. Measure model and tool latency first.', 'Async I/O also overlaps network calls. Offload CPU-heavy work from the event loop.'],
  ['Maintainability', 'Static checks and shared types help web teams keep contracts aligned.', 'Type hints and runtime validation help data and service teams keep contracts clear.'],
  ['Advantages', 'One language across UI, API, and orchestration.', 'Direct access to Python-native libraries and evaluation tools.'],
  ['Limitations', 'Some libraries require Node APIs and do not run in every edge runtime.', 'Sharing contracts with a TypeScript UI requires separate generation or validation.'],
  ['When to use', 'Your team owns a web product and already deploys TypeScript.', 'Your team owns evaluation or data workflows and already operates Python.'],
];

const typescript = `type Step =
  | { answer: string }
  | { tool: string; args: unknown };

async function run(
  decide: (state: unknown[]) => Promise<Step>,
  dispatch: (step: Step & { tool: string }) => Promise<unknown>,
) {
  const history: unknown[] = [];
  for (let turn = 0; turn < 6; turn++) {
    const next = await decide(history);
    if ("answer" in next) return { answer: next.answer };
    history.push(await dispatch(next));
  }
  return { status: "turn-limit" };
}`;
const python = `async def run(decide, dispatch):
    history = []
    for turn in range(6):
        step = await decide(history)
        if "answer" in step:
            return {"answer": step["answer"]}
        history.append(await dispatch(step))
    return {"status": "turn-limit"}`;
function Comparison() {
  return <section className="surface-section">
    <h3>Engineering Decision Lab</h3><p>TypeScript and Python implement the same bounded agent loop. The examples use abbreviated contracts. Apply a deadline in the caller in either runtime. Pass an AbortSignal in TypeScript or use an async timeout in Python.</p>
    <div className="comparison-code"><div><h4>TypeScript</h4><Code value={typescript} language="typescript" /></div><div><h4>Python</h4><Code value={python} language="python" /></div></div>
    <div className="comparison-table"><table><thead><tr><th scope="col">Decision</th><th scope="col">TypeScript</th><th scope="col">Python</th></tr></thead><tbody>{dimensions.map(([title, ts, py]) => <tr key={title}><th scope="row">{title}</th><td>{ts}</td><td>{py}</td></tr>)}</tbody></table></div>
    <p className="muted">Performance notes describe general considerations. This workspace includes no measured benchmark results.</p>
  </section>;
}

function Source({ workspace, block }: SurfaceProps) {
  const [file, setFile] = useState(block.source ?? '');
  return <section className="surface-section">
    <label className="field">Workspace source<select value={file} onChange={event => setFile(event.target.value)}><option value="">Selected material</option>{Object.keys(workspace.files).map(path => <option key={path}>{path}</option>)}</select></label>
    <Code value={(file ? workspace.files[file] : block.text) ?? Object.values(workspace.files)[0] ?? 'No source material available.'} language="typescript" />
  </section>;
}

function References({ workspace }: SurfaceProps) {
  return <section className="surface-section"><h3>Workspace references</h3><ul className="reference-list">{workspace.references.map(reference => <li key={reference}><a href={reference} target="_blank" rel="noreferrer">{reference} <ExternalLink size={14} /></a></li>)}</ul></section>;
}

function Diagram({ block }: SurfaceProps) {
  const steps = block.text?.includes(' → ') ? block.text.split(' → ') : ['Gather input', 'Choose an action', 'Validate the action', 'Record the result'];
  return <section className="surface-section"><Flow steps={steps} /></section>;
}

function Demo({ title, detail }: { title: string; detail: string }) {
  return <div className="demo"><strong>Demonstration · {title}</strong><p>{detail}</p></div>;
}

export const surfaces: Record<SurfaceType, ComponentType<SurfaceProps>> = {
  explanation: () => null,
  comparison: Comparison,
  code: Source,
  documentation: References,
  diagram: Diagram,
  browser: () => <Demo title="Browser" detail="This prototype has no live browsing session." />,
  terminal: ({ block }) => <><Demo title="Terminal" detail="The command is shown for inspection. No command was run." /><Code value={block.text ?? 'No command selected.'} /></>,
  performance: () => <Demo title="Performance" detail="No measurements were collected. Compare model time, tool time, cold starts, and resource use in your own workload." />,
  preview: () => <Demo title="Application preview" detail="This prototype has no running application to display." />,
  video: ({ block }) => block.media ? <section className="surface-section"><video controls src={block.media} aria-label={block.title} className={block.presentation === 'bubble' ? 'video-bubble' : ''} />{block.transcript && <details><summary>Transcript</summary><p>{block.transcript}</p></details>}</section> : <Demo title="Author Moment" detail="No recording is available for this moment." />,
};

export function Followup({ submit, busy }: { submit: (text: string) => void; busy: boolean }) {
  const [value, setValue] = useState('');
  return <form className="question surface-question" onSubmit={event => {
    event.preventDefault();
    if (value.trim() && !busy) { submit(value.trim()); setValue(''); }
  }}><input aria-label="Follow-up question" placeholder="Ask a follow-up…" value={value} onChange={event => setValue(event.target.value)} /><Button className="icon-button" variant="primary" aria-label="Send follow-up" disabled={!value.trim() || busy}><ArrowRight /></Button></form>;
}
