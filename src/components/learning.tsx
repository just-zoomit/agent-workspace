'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, Link2, Maximize2, Minimize2, PanelRight, Sparkles, X } from 'lucide-react';
import { Panel, PanelGroup, PanelResizeHandle, type ImperativePanelHandle } from 'react-resizable-panels';
import { actions, mockAgent, surfaceEvent, type Block, type ExplorationContext, type SurfaceType } from '@/lib/actions';
import { useLocal } from '@/lib/local-store';
import type { Workspace } from '@/lib/workspace-types';
import { SaveRemix } from './community';
import { ReadingMdx, type Explore } from './reading-mdx';
import { Followup, surfaces } from './surfaces';
import { Button } from './ui/button';

type Exploration = { id: number; context: ExplorationContext; surface: SurfaceType; title: string };
const capabilities: { label: string; surface: SurfaceType }[] = [
  { label: 'Explanation', surface: 'explanation' }, { label: 'Decision Lab', surface: 'comparison' },
  { label: 'Source code', surface: 'code' }, { label: 'Documentation', surface: 'documentation' },
  { label: 'Diagram', surface: 'diagram' }, { label: 'Browser', surface: 'browser' },
  { label: 'Terminal', surface: 'terminal' }, { label: 'Performance', surface: 'performance' },
  { label: 'Video', surface: 'video' }, { label: 'App preview', surface: 'preview' },
];

export function Learning({ workspace }: { workspace: Workspace }) {
  const [index, setIndex] = useState(0);
  const [toc, setToc] = useState(true);
  const [open, setOpen] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [tabs, setTabs] = useState<Exploration[]>([]);
  const [activeId, setActiveId] = useState<number>();
  const [pending, setPending] = useState(0);
  const [error, setError] = useState('');
  const [shared, setShared] = useState(false);
  const readerPanel = useRef<ImperativePanelHandle>(null);
  const workspacePanel = useRef<ImperativePanelHandle>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const serial = useRef(0);
  const preferredWidth = useRef(40);
  const setProgress = useLocal(state => state.setProgress);
  const section = workspace.sections[index];
  const active = tabs.find(tab => tab.id === activeId);

  useEffect(() => {
    function restore(initial: boolean) {
      const sectionId = window.location.hash.slice(1) || (initial ? useLocal.getState().progress[workspace.id] : undefined);
      const found = workspace.sections.findIndex(item => item.id === sectionId);
      setIndex(found < 0 ? 0 : found);
    }
    restore(true);
    const unsubscribe = useLocal.persist.onFinishHydration(() => restore(true));
    const handleHash = () => { restore(false); scroller.current?.scrollTo(0, 0); };
    window.addEventListener('hashchange', handleHash);
    return () => {
      unsubscribe();
      window.removeEventListener('hashchange', handleHash);
    };
  }, [workspace]);

  function navigate(next: number) {
    if (!workspace.sections[next]) return;
    setIndex(next);
    setShared(false);
    setProgress(workspace.id, workspace.sections[next].id);
    window.history.pushState(null, '', `#${workspace.sections[next].id}`);
    scroller.current?.scrollTo(0, 0);
  }

  function toggle() {
    if (open) setMaximized(false);
    setOpen(value => !value);
  }

  useEffect(() => {
    if (open) {
      if (maximized) {
        workspacePanel.current?.expand();
        readerPanel.current?.collapse();
      } else {
        const width = preferredWidth.current;
        readerPanel.current?.expand();
        workspacePanel.current?.resize(width);
      }
    } else {
      readerPanel.current?.expand();
      workspacePanel.current?.collapse();
    }
  }, [open, maximized]);

  const explore = useCallback<Explore>(async (block, action, question, requestedSurface) => {
    const id = ++serial.current;
    setOpen(true);
    setPending(value => value + 1);
    setError('');
    const context: ExplorationContext = {
      workspaceId: workspace.id, version: workspace.version, sectionId: section.id, block, action,
      objectives: section.objectives, references: workspace.references,
      messages: question ? [{ role: 'learner', text: question }] : [],
    };
    try {
      const event = surfaceEvent.parse(await mockAgent.explore(context));
      setTabs(items => [...items, {
        id, context: { ...context, messages: [...context.messages, { role: 'agent', text: event.response }] },
        title: event.title, surface: requestedSurface ?? event.surface,
      }]);
      if (serial.current === id) setActiveId(id);
    } catch {
      setError('The exploration could not be opened. Try the action again.');
    } finally {
      setPending(value => value - 1);
    }
  }, [section, workspace]);

  async function followup(text: string) {
    if (!active) return;
    const context: ExplorationContext = { ...active.context, messages: [...active.context.messages, { role: 'learner', text }] };
    setPending(value => value + 1);
    setError('');
    try {
      const event = surfaceEvent.parse(await mockAgent.explore(context));
      setTabs(items => items.map(item => item.id === active.id ? { ...item, context: { ...context, messages: [...context.messages, { role: 'agent', text: event.response }] } } : item));
    } catch {
      setError('The follow-up could not be opened. Try asking again.');
    } finally {
      setPending(value => value - 1);
    }
  }

  async function share() {
    const link = new URL(window.location.href);
    link.hash = section.id;
    try {
      await navigator.clipboard.writeText(link.href);
      setShared(true);
    } catch {
      window.prompt('Copy this section link', link.href);
    }
  }

  function closeActive() {
    const remaining = tabs.filter(tab => tab.id !== activeId);
    setTabs(remaining);
    setActiveId(remaining.at(-1)?.id);
  }

  const Renderer = active ? surfaces[active.surface] : undefined;

  return <main id="main" className="learning">
    <header className="workspace-header">
      <div className="workspace-heading"><Link href="/explore" aria-label="Back to Explore"><ArrowLeft size={17} /></Link><div><h1>{workspace.title}</h1><p>By <Link href={`/u/${workspace.author.username}`}>{workspace.author.name}</Link></p></div></div>
      <div className="workspace-actions">
        <div className="progress" title={`Section ${index + 1} of ${workspace.sections.length}`}><progress aria-label="Tutorial position" max={workspace.sections.length} value={index + 1} /> <span>{index + 1} / {workspace.sections.length}</span></div>
        <SaveRemix workspace={workspace} />
        <Button variant="quiet" onClick={share}><Link2 size={16} /> {shared ? 'Copied' : 'Share'}</Button>
        <Button aria-expanded={open} aria-controls="workspace-surface" onClick={toggle}><PanelRight size={16} /> Workspace</Button>
      </div>
    </header>
    <PanelGroup direction="horizontal" className="learning-group" style={{ flex: 1 }}>
      <Panel id="reader" order={1} ref={readerPanel} defaultSize={100} minSize={28} collapsible>
        <div className="reader-scroll" ref={scroller} inert={maximized}>
          <div className={`reader-grid ${!toc ? 'toc-closed' : ''}`}>
            <aside className="toc"><button type="button" aria-expanded={toc} onClick={() => setToc(!toc)}><BookOpen size={16} /> Contents <ChevronDown size={14} /></button>
              {toc && <nav aria-label="Tutorial sections"><ol>{workspace.sections.map((item, position) => <li key={item.id}><button type="button" aria-current={position === index ? 'step' : undefined} onClick={() => navigate(position)}><span>{position + 1}.</span>{item.title}</button></li>)}</ol></nav>}
            </aside>
            <article className="tutorial">
              <div className="eyebrow section-count">SECTION {String(index + 1).padStart(2, '0')} / {String(workspace.sections.length).padStart(2, '0')}</div>
              <ReadingMdx source={section.mdx} files={workspace.files} author={workspace.author.name} explore={explore} />
              <div className="section-navigation"><Button disabled={index === 0} onClick={() => navigate(index - 1)}><ArrowLeft size={16} /> Previous</Button><Button disabled={index === workspace.sections.length - 1} onClick={() => navigate(index + 1)}>Next section <ArrowRight size={16} /></Button></div>
            </article>
          </div>
        </div>
      </Panel>
      <PanelResizeHandle className={open && !maximized ? 'resize-handle' : 'hidden'} aria-label="Resize workspace" disabled={!open || maximized} />
      <Panel id="exploration" order={2} ref={workspacePanel} defaultSize={0} minSize={30} collapsible onResize={size => { if (size >= 30 && size <= 72) preferredWidth.current = size; }} onCollapse={() => { setOpen(false); setMaximized(false); }} className="exploration-panel">
        <aside id="workspace-surface" className="workspace-surface" hidden={!open} aria-label="Exploration workspace">
          <div className="surface-bar">
            <h2 tabIndex={-1} ref={title}><Sparkles size={16} /> Workspace</h2>
            <Button variant="quiet" className="icon-button" aria-label={maximized ? 'Restore workspace' : 'Maximize workspace'} onClick={() => setMaximized(!maximized)}>{maximized ? <Minimize2 /> : <Maximize2 />}</Button>
            <Button variant="quiet" className="icon-button" aria-label="Collapse workspace" onClick={toggle}><X /></Button>
          </div>
          {!!tabs.length && <div className="surface-tabs" aria-label="Open explorations">
            {tabs.map(tab => <Button key={tab.id} variant={tab.id === activeId ? 'outline' : 'quiet'} aria-pressed={tab.id === activeId} title={tab.title} onClick={() => { setActiveId(tab.id); title.current?.focus(); }}>{capabilities.find(item => item.surface === tab.surface)?.label}</Button>)}
            <Button variant="quiet" className="icon-button" aria-label="Close current exploration" disabled={!active} onClick={closeActive}><X /></Button>
          </div>}
          <div className="surface-body">
            {error && <p role="alert" className="validation">{error}</p>}
            {!active && <div className="capabilities">{capabilities.map(({ label, surface }) => <Button key={surface} onClick={() => explore({ kind: 'concept', title: section.title }, 'explain', undefined, surface)}>{label}</Button>)}</div>}
            {active && Renderer && <>
              <div className="surface-intro"><span className="eyebrow">SEEDED EXPLORATION</span><h3>{active.title}</h3><p>{actions[active.context.action][0]} · {workspace.sections.find(item => item.id === active.context.sectionId)?.title}</p></div>
              <Renderer key={active.id} workspace={workspace} block={active.context.block} />
              <div className="messages" aria-live="polite">{active.context.messages.map((message, position) => <div key={position} className={`message ${message.role}`}><strong>{message.role === 'agent' ? 'Local exploration' : 'You'}</strong><p>{message.text}</p></div>)}</div>
            </>}
            {pending > 0 && <p role="status">Opening exploration…</p>}
          </div>
          {active && <Followup key={active.id} submit={followup} busy={pending > 0} />}
        </aside>
      </Panel>
    </PanelGroup>
  </main>;
}
