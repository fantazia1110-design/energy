import View from './view';
import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('debts');
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <View params={params} />;
}
