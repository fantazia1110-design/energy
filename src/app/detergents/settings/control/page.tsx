import { redirect } from 'next/navigation';

/** مركز التحكم قسم داخل الإعدادات — الرابط القديم يحوّل إليه. */
export default function ControlCenterPage() {
  redirect('/detergents/settings?section=control');
}
