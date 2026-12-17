import type { SectionId } from '@/config/sections';
export function customerCreatePayload(form: { nameAr: string; code: string; phone: string; email: string; address: string; creditLimit: string; notes: string }, section: SectionId | ''): { section: SectionId; name: { ar: string }; code?: string; phone?: string; email?: string; address?: string; creditLimit: string; notes?: string };
