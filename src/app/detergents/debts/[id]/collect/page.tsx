import View from './view';
import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('detergents', 'debts');
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <View params={params} />;
}
