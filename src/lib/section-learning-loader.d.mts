export type LearningTab = 'academy' | 'books';
export function loadSectionLearning(tab: LearningTab, options?: { fetcher?: typeof fetch; signal?: AbortSignal }): Promise<Record<string, any>[]>;
