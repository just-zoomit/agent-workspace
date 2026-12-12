'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useDeferredValue, useRef, useState, useSyncExternalStore } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, BookOpen, Braces, Download, GitFork, Plus } from 'lucide-react';
import type { OnMount } from '@monaco-editor/react';
import { useLocal } from '@/lib/local-store';
import type { Draft } from '@/lib/workspace-types';
import { parseMdx } from '@/lib/mdx';
import { ReadingMdx } from './reading-mdx';
import { Button } from './ui/button';

const Editor = dynamic(async () => {
  const monaco = await import('@monaco-editor/react');
  monaco.loader.config({ paths: { vs: '/monaco/vs' } });
  return monaco.default;
}, { ssr: false });

export const snippets = {
  Explore: '<Explore topic="A topic to explore" actions={["explain", "compare"]} />',
  CodeExample: '<CodeExample file="src/agent.ts" language="typescript" />',
  AuthorMoment: '<AuthorMoment title="Why I chose this approach" presentation="bubble" />',
  Command: '<Command command="pnpm test" executable explorable />',
  Concept: '<Concept title="A core concept" description="Describe what the learner should know." />',
  Comparison: '<Comparison title="TypeScript versus Python for agents" />',
  Diagram: '<Diagram title="Request lifecycle" steps={["Input", "Validate", "Respond"]} />',
  Checkpoint: '<Checkpoint question="Who enforces policy?" answer="The application enforces policy at its boundaries." />',
  DeepDive: '<DeepDive topic="A trade-off worth exploring" />',
};

function subscribeHydration(callback: () => void) {
  return useLocal.persist.onFinishHydration(callback);
}

export function StudioHome({ create = false }: { create?: boolean }) {
  const drafts = useLocal(state => state.drafts);
  const createDraft = useLocal(state => state.createDraft);
  const router = useRouter();
  return <main id="main" className="page-width">
    <div className="intro compact"><h1>{create ? 'New workspace' : 'Author Studio'}</h1><p>Compose interactive MDX tutorials and keep drafts in this browser.</p>
      {create ? <Button variant="primary" onClick={() => router.push(`/studio/${createDraft()}/edit`)}><Plus size={16} /> Create local draft</Button> : <Button asChild variant="primary"><Link href="/studio/new"><Plus size={16} /> New workspace</Link></Button>}
    </div>
    {!create && <section className="browse"><h2 className="draft-list-heading">Local drafts</h2>
      {Object.values(drafts).length === 0 ? <div className="empty">Create a workspace or remix the <Link href="/workspace/agent-harness">featured tutorial <ArrowRight size={15} /></Link>.</div> : <div className="draft-list">{Object.values(drafts).map(draft => <Link key={draft.id} href={`/studio/${draft.id}/edit`} className="workspace-card"><span className="card-icon">{draft.origin ? <GitFork size={20} /> : <Braces size={20} />}</span><div className="card-content"><h3>{draft.title || 'Untitled workspace'}</h3><p>{draft.sections.length} sections{draft.origin && ` · Remix of ${draft.origin.title}`}</p></div><ArrowRight size={18} /></Link>)}</div>}
    </section>}
  </main>;
}

export function DraftEditor({ id }: { id: string }) {
  const draft = useLocal(state => state.drafts[id]);
  const hydrated = useSyncExternalStore(subscribeHydration, useLocal.persist.hasHydrated, () => false);
  if (!draft) return <main id="main" className="page-width settings">{hydrated ? <><h1>Draft unavailable</h1><p>Open this draft in the browser where it was created.</p><Button asChild><Link href="/studio">Back to Author Studio</Link></Button></> : <p role="status">Loading local draft…</p>}</main>;
  return <DraftForm key={id} draft={draft} />;
}

function DraftForm({ draft }: { draft: Draft }) {
  const update = useLocal(state => state.updateDraft);
  const dark = useLocal(state => state.theme === 'dark');
  const [sectionId, setSectionId] = useState(draft.sections[0].id);
  const [mode, setMode] = useState<'Editor' | 'Split' | 'Preview'>('Split');
  const [exportError, setExportError] = useState('');
  const editor = useRef<Parameters<OnMount>[0] | null>(null);
  const index = draft.sections.findIndex(item => item.id === sectionId);
  const section = draft.sections[index];
  const deferred = useDeferredValue(section);
  const preview = deferred.id === section.id ? deferred : section;

  const changeSection = (values: Partial<typeof section>) => {
    const current = useLocal.getState().drafts[draft.id];
    update({ ...current, sections: current.sections.map(item => item.id === sectionId ? { ...item, ...values } : item) });
    setExportError('');
  };
  function addSection() {
    const id = crypto.randomUUID();
    update({ ...draft, sections: [...draft.sections, { id, title: 'New section', mdx: '# New section\n\n', objectives: [] }] });
    setSectionId(id);
    setExportError('');
  }
  function move(offset: number) {
    const sections = [...draft.sections];
    const target = index + offset;
    if (!sections[target]) return;
    [sections[index], sections[target]] = [sections[target], sections[index]];
    update({ ...draft, sections });
  }
  function insert(component: keyof typeof snippets) {
    const snippet = `\n\n${snippets[component]}\n\n`;
    const instance = editor.current;
    const position = instance?.getPosition();
    const model = instance?.getModel();
    if (instance && position && model && model.getValue() === section.mdx) {
      const column = model.getLineMaxColumn(position.lineNumber);
      const range = { startLineNumber: position.lineNumber, startColumn: column, endLineNumber: position.lineNumber, endColumn: column };
      instance.pushUndoStop();
      instance.executeEdits('insert-component', [{ range, text: snippet, forceMoveMarkers: true }]);
      instance.pushUndoStop();
      instance.focus();
    } else {
      changeSection({ mdx: section.mdx.trimEnd() + snippet });
    }
  }
  function exportMdx() {
    try { parseMdx(section.mdx); }
    catch (error) { setExportError((error as Error).message); return; }
    const url = URL.createObjectURL(new Blob([section.mdx], { type: 'text/mdx' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${section.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section'}.mdx`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <main id="main" className="author-editor">
    <header className="workspace-header">
      <div className="workspace-heading"><Link href="/studio" aria-label="Back to Author Studio"><ArrowLeft size={17} /></Link><div><h1>{draft.title || 'Untitled workspace'}</h1><p>Local draft · Changes saved in this browser</p></div></div>
      <div className="workspace-actions"><div className="editor-mode" aria-label="Editor layout">{(['Editor', 'Split', 'Preview'] as const).map(value => <Button key={value} variant={value === mode ? 'outline' : 'quiet'} aria-pressed={value === mode} onClick={() => setMode(value)}>{value}</Button>)}</div>
        <Button onClick={exportMdx}><Download size={16} /> Export MDX</Button></div>
    </header>
    {exportError && <p role="alert" className="validation">{exportError}</p>}
    <div className={`author-grid mode-${mode.toLowerCase()}`}>
      <aside className="author-sidebar">
        <details open><summary>Workspace metadata</summary>
          <label className="field">Title<input value={draft.title} onChange={event => update({ ...draft, title: event.target.value })} /></label>
          <label className="field">Description<textarea value={draft.description} onChange={event => update({ ...draft, description: event.target.value })} rows={3} /></label>
          <label className="field">Technologies<input value={draft.tags.join(',')} onChange={event => update({ ...draft, tags: event.target.value.split(',') })} /></label>
          <label className="field">Author<input value={draft.author.name} onChange={event => update({ ...draft, author: { ...draft.author, name: event.target.value } })} /></label>
        </details>
        {draft.origin && <p className="attribution"><GitFork size={15} /><span>Remixed from <Link href={`/workspace/${draft.origin.id}`}>{draft.origin.title}</Link> by {draft.origin.author.name}, v{draft.origin.version}.</span></p>}
        <div className="author-section-label"><strong>Sections</strong><Button variant="quiet" className="icon-button" aria-label="Add section" onClick={addSection}><Plus /></Button></div>
        <nav aria-label="Draft sections">{draft.sections.map((item, position) => <button type="button" key={item.id} aria-current={item.id === sectionId ? 'step' : undefined} onClick={() => { setSectionId(item.id); setExportError(''); }}>{position + 1}. {item.title || 'Untitled section'}</button>)}</nav>
        <label className="field">Section title<input value={section.title} onChange={event => changeSection({ title: event.target.value })} /></label>
        <div className="reorder"><Button disabled={index === 0} onClick={() => move(-1)} aria-label="Move section up"><ArrowUp size={15} /></Button><Button disabled={index === draft.sections.length - 1} onClick={() => move(1)} aria-label="Move section down"><ArrowDown size={15} /></Button></div>
      </aside>
      <section className="editor-pane" hidden={mode === 'Preview'} aria-label="MDX editor">
        <div className="pane-bar"><Braces size={15} /> MDX <label className="insert"><select aria-label="Insert component" value="" onChange={event => insert(event.target.value as keyof typeof snippets)}><option value="" disabled>Insert component</option>{Object.keys(snippets).map(name => <option key={name}>{name}</option>)}</select></label></div>
        <div className="monaco"><Editor
          path={`${section.id}.mdx`}
          language="mdx"
          value={section.mdx}
          theme={dark ? 'vs-dark' : 'vs'}
          onChange={value => changeSection({ mdx: value ?? '' })}
          onMount={instance => { editor.current = instance; }}
          options={{ automaticLayout: true, ariaLabel: 'MDX source', minimap: { enabled: false }, wordWrap: 'on', scrollBeyondLastLine: false, fontSize: 14, padding: { top: 14 } }}
          loading={<p role="status" className="editor-loading">Loading editor…</p>}
        /></div>
      </section>
      <section className="preview-pane" hidden={mode === 'Editor'} aria-label="Rendered preview">
        <div className="pane-bar"><BookOpen size={15} /> Live preview</div>
        <div className="preview-content"><ReadingMdx source={preview.mdx} files={draft.files} author={draft.author.name} /></div>
      </section>
    </div>
  </main>;
}
