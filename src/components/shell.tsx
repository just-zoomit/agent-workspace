'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Bookmark, Layers3, Moon, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLocal } from '@/lib/local-store';
import { Button } from './ui/button';

export function ThemeButton() {
  const theme = useLocal(state => state.theme);
  const setTheme = useLocal(state => state.setTheme);
  return <Button variant="quiet" className="icon-button" aria-label={theme === 'dark' ? 'Use light theme' : 'Use dark theme'} onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? <Sun /> : <Moon />}</Button>;
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const theme = useLocal(state => state.theme);
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    const showError = () => setStorageError(true);
    window.addEventListener('workspace-storage-error', showError);
    void useLocal.persist.rehydrate();
    return () => window.removeEventListener('workspace-storage-error', showError);
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const links = [['Explore', '/explore'], ['Following', '/following'], ['Collaborate', '/collaborate']];
  return <>
    <a href="#main" className="skip">Skip to content</a>
    <header className="global-header">
      <div className="nav-width">
        <Link href="/" className="wordmark"><span className="brand-mark"><Layers3 size={18} /></span> Agent Workspace</Link>
        <nav aria-label="Primary">{links.map(([label, href]) => <Link key={href} href={href} aria-current={path === href || href === '/explore' && path === '/' ? 'page' : undefined}>{label}</Link>)}</nav>
        <div className="nav-actions">
          <Button asChild variant="quiet" className="icon-button"><Link href="/library" aria-label="My library"><Bookmark /></Link></Button>
          <ThemeButton />
          <Button asChild className="studio-link"><Link href="/studio">Author Studio <ArrowUpRight size={14} /></Link></Button>
        </div>
      </div>
    </header>
    {storageError && <div className="storage-notice" role="alert">Browser storage is unavailable. Keep this tab open and export any MDX you want to keep.</div>}
    {children}
  </>;
}
