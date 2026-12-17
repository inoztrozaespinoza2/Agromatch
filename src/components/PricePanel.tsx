import { fetchCollaborativeBoardData } from '@/lib/collaborativePriceService';
import CollaborativePriceBoard from '@/components/CollaborativePriceBoard';

export default async function PricePanel() {
  const initialData = await fetchCollaborativeBoardData({ days: 30 });
  return <CollaborativePriceBoard initialData={initialData} />;
}
