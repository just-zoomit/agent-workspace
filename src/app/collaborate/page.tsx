import { Community } from '@/components/community';
import { loadCatalog } from '@/lib/catalog';
export default function Page() {
  return <Community workspaces={loadCatalog()} mode="collaborate" />;
}
