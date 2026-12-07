// Presentation only: keep API names/slugs unchanged for selection and routing.
const speciesNames: Record<string, string> = {
  'ho-oh': 'Ho-Oh',
  'porygon-z': 'Porygon-Z',
  'jangmo-o': 'Jangmo-o',
  'hakamo-o': 'Hakamo-o',
  'kommo-o': 'Kommo-o',
  'wo-chien': 'Wo-Chien',
  'chien-pao': 'Chien-Pao',
  'ting-lu': 'Ting-Lu',
  'chi-yu': 'Chi-Yu',
  'mr-mime': 'Mr. Mime',
  'mr-rime': 'Mr. Rime',
  'mime-jr': 'Mime Jr.',
  'type-null': 'Type: Null',
  farfetchd: 'Farfetch’d',
  sirfetchd: 'Sirfetch’d',
  'nidoran-female': 'Nidoran♀',
  'nidoran-male': 'Nidoran♂',
  'nidoran-f': 'Nidoran♀',
  'nidoran-m': 'Nidoran♂',
  flabebe: 'Flabébé',
  greattusk: 'Great Tusk',
  screamtail: 'Scream Tail',
  brutebonnet: 'Brute Bonnet',
  fluttermane: 'Flutter Mane',
  slitherwing: 'Slither Wing',
  sandyshocks: 'Sandy Shocks',
  irontreads: 'Iron Treads',
  ironbundle: 'Iron Bundle',
  ironhands: 'Iron Hands',
  ironjugulis: 'Iron Jugulis',
  ironmoth: 'Iron Moth',
  ironthorns: 'Iron Thorns',
  wochien: 'Wo-Chien',
  chienpao: 'Chien-Pao',
  tinglu: 'Ting-Lu',
  chiyu: 'Chi-Yu',
  roaringmoon: 'Roaring Moon',
  ironvaliant: 'Iron Valiant',
  walkingwake: 'Walking Wake',
  ironleaves: 'Iron Leaves',
  gougingfire: 'Gouging Fire',
  ragingbolt: 'Raging Bolt',
  ironboulder: 'Iron Boulder',
  ironcrown: 'Iron Crown',
};
const words: Record<string, string> = { gmax: 'Gigantamax', phd: 'PhD', x: 'X', y: 'Y' };
const titleCase = (value: string, displayWords = words) =>
  value
    .split(/[-\s]+/)
    .filter(Boolean)
    .map((word) => displayWords[word] ?? word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

const formDisplayWords = { galar: 'Galarian' };

export const formatPokemonFormDisplayName = (form?: string | null) =>
  titleCase((form ?? '').trim().toLowerCase().replaceAll('_', '-'), formDisplayWords);

export const formatPokemonDisplayName = (name?: string | null): string => {
  if (!name) {
    return '';
  }
  const normalized = name
    .trim()
    .normalize('NFC')
    .toLowerCase()
    .replace(/^(farfetch|sirfetch)['’]d/, '$1d')
    .replaceAll('_', '-')
    .replace(/\s+/g, '-');
  for (const [key, display] of Object.entries(speciesNames)) {
    if (normalized === key) {
      return display;
    }
    if (normalized.startsWith(`${key}-`)) {
      return `${display} ${titleCase(normalized.slice(key.length + 1))}`;
    }
  }
  return titleCase(normalized);
};

export const formatPokemonSpeciesDisplayName = (name?: string | null, baseSpecies?: string | null): string =>
  formatPokemonDisplayName(baseSpecies || name);

const genericForms = new Set(['', 'BASE', 'DEFAULT', 'NONE', 'NORMAL', 'ORDINARY', 'STANDARD']);
const formIdentity = (value?: string) =>
  (value ?? '')
    .trim()
    .replace(/[-\s]+/g, '_')
    .toUpperCase();

export const formatPokemonDisplayNameWithForm = (name?: string, form?: string) => {
  const pokemon = formIdentity(name);
  const variant = formIdentity(form);
  return formatPokemonDisplayName(
    genericForms.has(variant) || variant === pokemon || pokemon.endsWith(`_${variant}`)
      ? name
      : `${name ?? ''}_${variant}`
  );
};

const pokemonNameSearchKey = (name: string) =>
  name
    .normalize('NFD')
    .toLowerCase()
    .replaceAll('♀', 'female')
    .replaceAll('♂', 'male')
    .replace(/[\u0300-\u036f\s.'’:_-]/g, '');

export const matchesPokemonDisplayName = (name: string | undefined, query = '') =>
  pokemonNameSearchKey(formatPokemonDisplayName(name)).includes(pokemonNameSearchKey(query));

export const getPokemonDetailTableName = (name: string | undefined, pokemonType: number | undefined) => {
  if (!name) {
    return undefined;
  }
  const modifier = pokemonType === 2 ? 'shadow' : pokemonType === 3 ? 'purified' : undefined;
  return modifier ? `${name}-${modifier}` : name;
};
