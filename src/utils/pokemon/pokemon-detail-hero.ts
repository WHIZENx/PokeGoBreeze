import type { IPokemonTableComponent } from '../../components/Commons/models/component.model';
import type { PokemonBundle } from '../../core/models/API/pokemon-bundle.model';
import { PokemonType } from '../../enums/type.enum';
import { getPokemonDetailCanonicalIdentity } from './pokemon-detail-presentation';
import { getPokemonDetailTableName } from './pokemon-display-name';

const UNOWN_POKEDEX_ID = 201;

export interface PokemonDetailHeroData {
  num?: number;
  fullName?: string;
  form?: string;
  name?: string;
  pokemonType?: number;
  gen?: number | string;
  region?: string;
  version?: string;
  weightKg?: number;
  heightM?: number;
}

/** Keep both detail routes on the same generated Pokémon metadata contract. */
export const buildPokemonDetailHeroTable = (
  pokemon: PokemonDetailHeroData | undefined,
  isLoadedForms: boolean,
  pokeApiBodyByForm?: PokemonBundle['pokeApiBodyByForm']
): Omit<IPokemonTableComponent, 'className'> => {
  // Generated Gigantamax measurements can carry over values from the base form.
  const generatedBody = isLoadedForms && pokemon?.pokemonType !== PokemonType.GMax ? pokemon : undefined;
  const generatedWeight = (generatedBody?.weightKg ?? 0) > 0 ? generatedBody?.weightKg : undefined;
  const generatedHeight = (generatedBody?.heightM ?? 0) > 0 ? generatedBody?.heightM : undefined;
  const canonicalBody = pokemon?.num
    ? pokeApiBodyByForm?.[getPokemonDetailCanonicalIdentity({ ...pokemon, num: pokemon.num })]
    : undefined;
  const missingMeasurement = isLoadedForms ? null : undefined;
  const isGoModifier = pokemon?.pokemonType === PokemonType.Shadow || pokemon?.pokemonType === PokemonType.Purified;
  const name = pokemon?.fullName || pokemon?.name;
  // Game Master uses standalone form keys such as A or QUESTION_MARK for Unown.
  const displayName =
    name && pokemon?.num === UNOWN_POKEDEX_ID && !/^unown(?:[-_\s]|$)/i.test(name) ? `Unown-${name}` : name;
  return {
    id: pokemon?.num,
    gen: pokemon?.gen,
    formName: getPokemonDetailTableName(displayName, pokemon?.pokemonType),
    region: pokemon?.region,
    version: isGoModifier ? 'Pokémon GO' : pokemon?.version,
    weightKg: canonicalBody?.weightKg ?? generatedWeight ?? missingMeasurement,
    weightFromPokeApi: canonicalBody?.weightKg !== undefined,
    heightM: canonicalBody?.heightM ?? generatedHeight ?? missingMeasurement,
    heightFromPokeApi: canonicalBody?.heightM !== undefined,
    isLoadedForms,
  };
};
