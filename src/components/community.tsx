'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowDown, ArrowRight, ArrowUpRight, Bookmark, BookOpen, Braces, GitFork, Layers3, Search, Sparkles, Users, Workflow } from 'lucide-react';
import { useState } from 'react';
import type { Workspace } from '@/lib/workspace-types';
import { useLocal } from '@/lib/local-store';
import { Button } from './ui/button';

export function SaveRemix({ workspace }: { workspace: Workspace }) {
  const saved = useLocal(state => state.saved.includes(workspace.id));
  const toggleSaved = useLocal(state => state.toggleSaved);
  const createDraft = useLocal(state => state.createDraft);
  const router = useRouter();
  return <>
    <Button variant="quiet" className="icon-button" aria-label={saved ? 'Remove from library' : 'Save workspace'} aria-pressed={saved} onClick={() => toggleSaved(workspace.id)}><Bookmark fill={saved ? 'currentColor' : 'none'} /></Button>
    <Button variant="quiet" onClick={() => router.push(`/studio/${createDraft(workspace)}/edit`)}><GitFork size={16} /> Remix</Button>
  </>;
}

function HarnessArtwork() {
  return <div className="harness-art" aria-hidden="true">
    <div className="orbit orbit-outer" /><div className="orbit orbit-inner" />
    <div className="art-line horizontal" /><div className="art-line vertical" />
    <div className="art-node node-left"><Braces size={20} /></div>
    <div className="art-node node-top"><Sparkles size={19} /></div>
    <div className="art-node node-right"><Workflow size={20} /></div>
    <div className="art-node node-bottom"><Layers3 size={20} /></div>
    <div className="art-center"><Layers3 size={50} strokeWidth={1.2} /></div>
  </div>;
}

export function Community({ workspaces, mode = 'explore' }: { workspaces: Workspace[]; mode?: 'explore' | 'library' | 'following' | 'collaborate' | 'profile' }) {
  const [query, setQuery] = useState('');
  const [technology, setTechnology] = useState('');
  const saved = useLocal(state => state.saved);
  const following = useLocal(state => state.following);
  const toggleFollowing = useLocal(state => state.toggleFollowing);
  const [featured] = workspaces;
  const tags = [...new Set(workspaces.flatMap(workspace => workspace.tags))].sort();
  const href = `/workspace/${featured.id}`;
  const creator = `/u/${featured.author.username}`;
  const headlines = { explore: 'Explore workspaces', library: 'My library', following: 'Following', collaborate: 'Collaborate', profile: featured.author.name };
  const visible = workspaces.filter(workspace => {
    if (mode === 'library') return saved.includes(workspace.id);
    if (mode === 'following') return following.includes(workspace.author.username);
    if (mode === 'collaborate') return workspace.id === featured.id;
    if (mode === 'profile') return true;
    const searchable = [workspace.title, workspace.description, workspace.author.name, ...workspace.tags].join(' ').toLowerCase();
    return searchable.includes(query.trim().toLowerCase()) && (!technology || workspace.tags.includes(technology));
  });

  return <main id="main" className="page-width discovery">
    {mode === 'explore' ? <>
      <div className="intro">
        <span className="eyebrow"><Sparkles size={14} /> THE DEVELOPER LEARNING STUDIO</span>
        <h1>Learn by <em>exploring.</em></h1>
        <p>Go deeper into the code, trade-offs, and decisions behind real engineering problems.</p>
      </div>
      <section className="featured" aria-label="Featured workspace">
        <div className="featured-copy">
          <div className="eyebrow"><BookOpen size={14} /> FEATURED WORKSPACE</div>
          <h2>{featured.title}</h2>
          <p>{featured.description}</p>
          <div className="featured-meta"><span>{featured.sections.length} sections</span><span>TypeScript</span><span>Interactive tutorial</span></div>
          <Button asChild variant="primary"><Link href={href}>Open workspace <ArrowRight size={17} /></Link></Button>
        </div>
        <HarnessArtwork />
      </section>
    </> : <div className="intro compact"><h1>{headlines[mode]}</h1><p>{mode === 'library' ? 'Workspaces you’ve saved in this browser.' : mode === 'following' ? 'Workspaces from creators you follow.' : 'Community preview · Sample creator and workspace.'}</p>
      {mode === 'profile' && <Button onClick={() => toggleFollowing(featured.author.username)} aria-pressed={following.includes(featured.author.username)}><Users size={16} /> {following.includes(featured.author.username) ? 'Following' : 'Follow creator'}</Button>}
    </div>}
    <section className="browse" aria-labelledby="browse-title">
      <div className="browse-header">
        <div><h2 id="browse-title">{mode === 'explore' ? headlines.explore : mode === 'collaborate' ? 'Sample opportunity' : 'Workspaces'}</h2>
          {mode === 'explore' && <p>Recently published · Sample community content</p>}</div>
        {mode === 'explore' && <div className="filters">
          <label className="search"><Search size={17} /><input placeholder="Search workspaces" value={query} onChange={event => setQuery(event.target.value)} /></label>
          <label className="select"><select aria-label="Technology" value={technology} onChange={event => setTechnology(event.target.value)}><option value="">All technologies</option>{tags.map(tag => <option key={tag}>{tag}</option>)}</select><ArrowDown size={13} /></label>
        </div>}
      </div>
      {visible.length ? <div className="draft-list">{visible.map(workspace => <article className="workspace-card" key={workspace.id}>
        <div className="card-icon"><Braces size={22} /></div>
        <div className="card-content"><h3><Link href={`/workspace/${workspace.id}`}>{workspace.title} <ArrowUpRight size={15} /></Link></h3><p>{mode === 'collaborate' ? 'Contribute an evaluation example or an alternate language implementation through a local remix.' : workspace.description}</p>
          <div className="card-meta"><Link href={`/u/${workspace.author.username}`}>{workspace.author.name}</Link><span>·</span>{workspace.tags.map(tag => <span key={tag} className="tag">{tag}</span>)}<span className="contribution"><Users size={14} /> Open to remix</span></div>
        </div>
        <div className="card-actions"><SaveRemix workspace={workspace} /></div>
      </article>)}</div> : <div className="empty">{mode === 'explore' ? 'No workspaces match your search.' : mode === 'library' ? 'Your saved workspaces will appear here.' : <Link href={creator}>Find a creator to follow <ArrowRight size={15} /></Link>}</div>}
    </section>
    <footer className="page-footer"><Link href="/">Agent Workspace</Link><Link href="/following">Following</Link><Link href="/collaborate">Collaborate</Link><Link href="/settings">Settings</Link></footer>
  </main>;
}
