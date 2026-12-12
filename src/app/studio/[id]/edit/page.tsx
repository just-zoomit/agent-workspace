import { DraftEditor } from '@/components/author';
export default async function Edit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DraftEditor id={id} />;
}
