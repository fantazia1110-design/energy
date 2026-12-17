export function validExpenseDate(value: unknown): boolean;
export function validExpenseAmount(value: unknown): boolean;
export function prepareExpenseImport(data: unknown, section: string, categories: Array<{id: string; name: string}>, labels: Record<string,string>, createKey: () => string): Array<{key: string; body: string}>;
