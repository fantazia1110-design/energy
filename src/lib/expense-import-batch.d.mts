export function createExpenseImportBatch<T>(): {
  begin(source: string, section: string, makeEntries: () => T[]): T[];
  finish(complete: boolean): void;
};
