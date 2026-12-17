// Completion is a count ratio, not a manufacturing efficiency measure.
export function productionCompletion(production) {
  const { total, completed } = production;
  if (!Number.isSafeInteger(total) || !Number.isSafeInteger(completed) || total < 0 || completed < 0 || completed > total) {
    throw new Error('INVALID_PRODUCTION_COUNTS');
  }
  return total === 0 ? null : completed / total * 100;
}
