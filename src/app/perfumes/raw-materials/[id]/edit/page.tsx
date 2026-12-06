import View from './view';
import { demoParams } from '@/lib/demo-static-params';

export const dynamicParams = false;

export function generateStaticParams() {
  return demoParams('perfumes', 'raw-materials');
}

export default function Page() {
  return <View />;
}
