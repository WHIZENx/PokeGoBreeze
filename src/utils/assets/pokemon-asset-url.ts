export const hasPokemon256AssetFallback = (asset: string | null | undefined) => Boolean(asset?.startsWith('/'));

export const uniqueImageSources = (candidates: readonly (string | null | undefined)[]) => [
  ...new Set(candidates.filter((candidate): candidate is string => Boolean(candidate))),
];
