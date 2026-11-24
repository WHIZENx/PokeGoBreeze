export const defaultPokedexQuery = { match: false, releaseStatus: 'all', page: 1, limit: 40 } as const;

export const serializePokedexSelection = <T>(
  selected: readonly T[],
  available: readonly T[],
  serialize: (value: T) => string | number
) => {
  const selectedValues = new Set(selected);
  if (selectedValues.size === available.length && available.every((value) => selectedValues.has(value))) {
    return undefined;
  }
  return selected.map(serialize).join(',');
};
