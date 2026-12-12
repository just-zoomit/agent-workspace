import { notFound } from 'next/navigation';
import { Community } from '@/components/community';
import { loadCatalog } from '@/lib/catalog';

export function generateStaticParams() {
  return loadCatalog().map(workspace => ({ username: workspace.author.username }));
}

export default async function Profile({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const workspaces = loadCatalog().filter(workspace => workspace.author.username === username);
  if (!workspaces.length) notFound();
  return <Community workspaces={workspaces} mode="profile" />;
}
