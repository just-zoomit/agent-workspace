'use client';

import { memo, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Fragment, jsx, jsxs } from 'react/jsx-runtime';
import { toJsxRuntime, type Components } from 'hast-util-to-jsx-runtime';
import { ArrowDown, ArrowRight, BookOpen, Braces, ChartNoAxesColumn, CircleHelp, GitCompare, Play, Sparkles, Terminal, Workflow } from 'lucide-react';
import { actions, palettes, type Action, type Block, type SurfaceType } from '@/lib/actions';
import { parseMdx, type Widget } from '@/lib/mdx';
import { Button } from './ui/button';

export type Explore = (block: Block, action: Action, question?: string, surface?: SurfaceType) => void;
const icons = { explanation: CircleHelp, comparison: GitCompare, code: Braces, documentation: BookOpen, terminal: Terminal, diagram: Workflow, performance: ChartNoAxesColumn, preview: Play };

export function Palette({ block, explore }: { block: Block; explore?: Explore }) {
  const [anchor, setAnchor] = useState<{ left: number; top: number; above: boolean }>();
  const open = !!anchor;
  const [question, setQuestion] = useState('');
  const popover = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    popover.current?.querySelector('button')?.focus();
    function dismiss(event: PointerEvent) {
      if (!popover.current?.contains(event.target as Node) && !trigger.current?.contains(event.target as Node)) setAnchor(undefined);
    }
    function closeOnResize() { setAnchor(undefined); }
    function closeOnScroll(event: Event) {
      if (!popover.current?.contains(event.target as Node)) setAnchor(undefined);
    }
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('scroll', closeOnScroll, true);
    window.addEventListener('resize', closeOnResize);
    return () => {
      document.removeEventListener('pointerdown', dismiss);
      document.removeEventListener('scroll', closeOnScroll, true);
      window.removeEventListener('resize', closeOnResize);
    };
  }, [open]);

  if (!explore) return null;
  const select = (action: Action, text?: string) => {
    setAnchor(undefined);
    setQuestion('');
    explore(block, action, text);
    trigger.current?.focus();
  };
  return <span className="palette-wrap" onKeyDown={event => {
    if (open && event.key === 'Escape') {
      event.stopPropagation();
      setAnchor(undefined);
      trigger.current?.focus();
    }
  }}>
    <button type="button" ref={trigger} className="spark-trigger" aria-label={`Explore ${block.title}`} aria-expanded={open} aria-haspopup="dialog" aria-controls={open ? id : undefined} onClick={event => {
      const rect = event.currentTarget.getBoundingClientRect();
      const width = Math.min(285, window.innerWidth * .76);
      const above = window.innerHeight - rect.bottom < 220 && rect.top > window.innerHeight - rect.bottom;
      setAnchor(open ? undefined : { left: Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)), top: above ? rect.top - 8 : rect.bottom + 8, above });
    }}><Sparkles size={16} /></button>
    {anchor && createPortal(<div id={id} ref={popover} style={{ left: anchor.left, top: anchor.top, transform: anchor.above ? 'translateY(-100%)' : undefined }} role="dialog" aria-label={`Actions for ${block.title}`} className="action-popover">
      <strong>Explore this {block.kind === 'video' ? 'recording' : block.kind}</strong>
      <div className="action-grid">{(block.actions ?? palettes[block.kind]).filter(action => action !== 'custom').map((action, index) => {
        const [label, type] = actions[action];
        const Icon = icons[type];
        return <button key={`${action}-${index}`} type="button" onClick={() => select(action)}><Icon size={17} /><span>{label}</span></button>;
      })}</div>
      <form className="question" onSubmit={event => { event.preventDefault(); if (question.trim()) select('custom', question.trim()); }}>
        <input aria-label="Custom question" placeholder="Ask a question…" value={question} onChange={event => setQuestion(event.target.value)} />
        <Button variant="quiet" className="icon-button" aria-label="Ask question" disabled={!question.trim()}><ArrowRight /></Button>
      </form>
    </div>, document.body)}
  </span>;
}

function flatten(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(flatten).join('');
  if (node && typeof node === 'object' && 'props' in node) return flatten((node.props as { children?: ReactNode }).children);
  return '';
}

const syntax = /("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|\/\/[^\n]*|#[^\n]*|\b(?:const|let|type|function|async|await|export|return|for|if|throw|new|in|as|import|from|def|raise|isinstance|range|str|int|unknown|void|string|number|true|false|None)\b|\b\d[\d_]*\b)/g;

export function Code({ value, language = 'text' }: { value: string; language?: string }) {
  return <pre className="code-content" tabIndex={0}><code>{value.split(syntax).map((token, index) => index % 2 ? <span key={index} className={/^["']/.test(token) ? 'token-string' : /^(\/\/|#)/.test(token) ? 'token-comment' : 'token-keyword'}>{token}</span> : token)}</code><span className="sr-only">{language}</span></pre>;
}

function CodeBlock({ block, language, explore }: { block: Block; language?: string; explore?: Explore }) {
  return <div className="code-block">
    <div className="code-bar"><span><Braces size={15} />{block.title}</span><Palette block={block} explore={explore} /></div>
    <Code value={block.text ?? ''} language={language} />
  </div>;
}

export function Flow({ steps }: { steps: string[] }) {
  return <ol className="diagram-flow">{steps.map((step, index) => <li key={`${index}-${step}`}>{index > 0 && <ArrowDown size={15} aria-hidden="true" />}<div>{step}</div></li>)}</ol>;
}

function WidgetView({ widget, files, author, explore }: { widget: Widget; files: Record<string, string>; author: string; explore?: Explore }) {
  switch (widget.name) {
    case 'Explore':
    case 'DeepDive': {
      const block: Block = { kind: 'concept', title: widget.props.topic, actions: widget.props.actions };
      return <div className="mdx-widget"><Sparkles size={18} /><strong>{block.title}</strong><Palette block={block} explore={explore} /></div>;
    }
    case 'Concept': {
      const { title, description, kind = 'concept' } = widget.props;
      return <div className="mdx-widget"><BookOpen size={18} /><div><strong>{title}</strong>{description && <p>{description}</p>}</div><Palette block={{ kind, title, text: description }} explore={explore} /></div>;
    }
    case 'CodeExample': {
      const { file, language, actions } = widget.props;
      const value = Object.hasOwn(files, file) ? files[file] : undefined;
      return value === undefined ? <p className="validation">Source file is unavailable. Add {file} to the workspace source files.</p> : <CodeBlock block={{ kind: 'code', title: file, source: file, text: value, actions }} language={language} explore={explore} />;
    }
    case 'Command': {
      const { command, executable, explorable } = widget.props;
      const block: Block = { kind: 'configuration', title: command, text: command, actions: executable ? [...palettes.configuration, 'execute'] : undefined };
      return <div className="mdx-widget"><Terminal size={17} /><code>{command}</code>{(executable || explorable) && <Palette block={block} explore={explore} />}</div>;
    }
    case 'Diagram': {
      const { title, steps = ['Input', 'Decision', 'Result'] } = widget.props;
      return <figure className="diagram"><figcaption><Workflow size={17} /> {title}<Palette block={{ kind: 'concept', title, text: steps.join(' → ') }} explore={explore} /></figcaption><Flow steps={steps} /></figure>;
    }
    case 'Comparison': {
      const { title } = widget.props;
      const block: Block = { kind: 'concept', title };
      return <div className="mdx-widget"><GitCompare size={18} /><strong>{title}</strong>{explore && <Button onClick={() => explore(block, 'compare')}>Open comparison <ArrowRight size={16} /></Button>}<Palette block={block} explore={explore} /></div>;
    }
    case 'Checkpoint':
      return <details className="checkpoint"><summary>{widget.props.question}</summary><p>{widget.props.answer}</p></details>;
    case 'AuthorMoment': {
      const { title, instructor = author, transcript, presentation, media } = widget.props;
      const src = media?.src ?? widget.props.src;
      const poster = media?.poster ?? widget.props.poster;
      const duration = media?.duration ?? widget.props.duration;
      const block: Block = { kind: 'video', title, transcript, media: src, presentation };
      return <section className="moment">
        <div className="moment-avatar" aria-hidden="true">{instructor.slice(0, 1).toUpperCase()}</div>
        <div className="moment-copy"><span className="eyebrow">AUTHOR MOMENT</span><h3>{title}</h3><p>{instructor}{duration ? ` · ${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2, '0')}` : ''}</p></div>
        {src && explore && <Button onClick={() => explore(block, 'discuss', undefined, 'video')}><Play size={15} /> Expand video</Button>}
        <Palette block={block} explore={explore} />
        {src ? <video className={presentation === 'bubble' ? 'video-bubble' : ''} controls preload="metadata" src={src} poster={poster} aria-label={title} /> : <p className="recording-status">Recording placeholder · No video available</p>}
        {transcript && <details><summary>Transcript</summary><p>{transcript}</p></details>}
      </section>;
    }
  }
}

export const ReadingMdx = memo(function ReadingMdx({ source, files, author, explore }: { source: string; files: Record<string, string>; author: string; explore?: Explore }) {
  const parsed = useMemo(() => {
    try { return { document: parseMdx(source) }; }
    catch (error) { return { error: (error as Error).message }; }
  }, [source]);

  if (!parsed.document) return <div role="alert" className="validation"><strong>MDX validation</strong><p>{parsed.error}</p></div>;
  const { tree, widgets } = parsed.document;
  const heading = (Tag: 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6') => function Heading({ children }: { children?: ReactNode }) {
    return <Tag>{children}<Palette block={{ kind: 'concept', title: flatten(children) }} explore={explore} /></Tag>;
  };
  const renderers: Partial<Components> = {
    h1: heading('h1'), h2: heading('h2'), h3: heading('h3'), h4: heading('h4'), h5: heading('h5'), h6: heading('h6'),
    div: ({ id, children }) => {
      const index = id?.match(/^user-content-workspace-widget-(\d+)$/)?.[1];
      const widget = index === undefined ? undefined : widgets[Number(index)];
      return widget ? <WidgetView widget={widget} author={author} files={files} explore={explore} /> : <div>{children}</div>;
    },
    pre: ({ children }) => {
      const code = flatten(children).trimEnd();
      return <CodeBlock block={{ kind: 'code', title: 'Code example', text: code }} explore={explore} />;
    },
  };
  return <div className="prose">{toJsxRuntime(tree, { Fragment, jsx, jsxs, components: renderers })}</div>;
});
