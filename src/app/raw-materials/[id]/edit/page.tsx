import { allDemoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return allDemoParams('raw-materials');
}

import View from './view';

export default function Page() {
  return <View />;
}
