'use client';

import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { Draft, Workspace } from './workspace-types';

type LocalState = {
  drafts: Record<string, Draft>;
  saved: string[];
  following: string[];
  theme: 'light' | 'dark';
  progress: Record<string, string>;
  updateDraft: (draft: Draft) => void;
  createDraft: (source?: Workspace) => string;
  toggleSaved: (id: string) => void;
  toggleFollowing: (id: string) => void;
  setTheme: (theme: LocalState['theme']) => void;
  setProgress: (workspace: string, section: string) => void;
};

const storage = createJSONStorage<LocalState>(() => ({
  getItem(name) {
    if (typeof window === 'undefined') return null;
    try {
      const value = window.localStorage.getItem(name);
      if (value) JSON.parse(value);
      return value;
    } catch {
      window.dispatchEvent(new Event('workspace-storage-error'));
      return null;
    }
  },
  setItem(name, value) {
    try { window.localStorage.setItem(name, value); }
    catch { window.dispatchEvent(new Event('workspace-storage-error')); }
  },
  removeItem(name) {
    try { window.localStorage.removeItem(name); }
    catch { window.dispatchEvent(new Event('workspace-storage-error')); }
  },
}));

const toggle = (values: string[], id: string) => values.includes(id) ? values.filter(value => value !== id) : [...values, id];

export const useLocal = create<LocalState>()(persist(set => ({
  drafts: {},
  saved: [],
  following: [],
  theme: 'light',
  progress: {},
  updateDraft: draft => set(state => ({ drafts: { ...state.drafts, [draft.id]: draft } })),
  createDraft: source => {
    const id = crypto.randomUUID();
    const author = { name: 'Local author', username: 'local-author' };
    const draft: Draft = source ? {
      ...structuredClone(source),
      id,
      title: `${source.title} (remix)`,
      author,
      version: 'draft',
      origin: { id: source.id, title: source.title, version: source.version, author: source.author },
    } : {
      id, author, title: 'Untitled workspace', version: 'draft', description: '', tags: [], files: {}, references: [],
      sections: [{ id: crypto.randomUUID(), title: 'Introduction', mdx: '# Introduction\n\nStart writing here.\n', objectives: [] }],
    };
    set(state => ({ drafts: { ...state.drafts, [id]: draft } }));
    return id;
  },
  toggleSaved: id => set(state => ({ saved: toggle(state.saved, id) })),
  toggleFollowing: id => set(state => ({ following: toggle(state.following, id) })),
  setTheme: theme => set({ theme }),
  setProgress: (workspace, section) => set(state => ({ progress: { ...state.progress, [workspace]: section } })),
}), { name: 'agent-workspace-v1', skipHydration: true, storage }));
