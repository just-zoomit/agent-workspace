import { notFound } from 'next/navigation';
import { Learning } from '@/components/learning';
import { workspaceIds } from '@/lib/catalog';
import { loadWorkspace } from '@/lib/workspaces';

export function generateStaticParams() {
  return workspaceIds.map(slug => ({ slug }));
}

export default async function Workspace({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!workspaceIds.some(id => id === slug)) notFound();
  return <Learning workspace={loadWorkspace(slug)} />;
}
