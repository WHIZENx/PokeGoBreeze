#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { defaultPokedexQuery, serializePokedexSelection } from '../../src/utils/pokedex/pokedex-query.ts';
import { pokemonSearchOptionId } from '../../src/pages/Search/Pokemon/pokemon-search-navigation.ts';
import { toolPokemonOptionId } from '../../src/components/Find/find-navigation.ts';
import { getPokemonKeyboardIndex, getScrollTopToReveal } from '../../src/utils/navigation/pokemon-keyboard-navigation.ts';
import { getViewportPrefetchThreshold, isNearScrollEnd, shouldPreventScrollChaining } from '../../src/utils/navigation/scroll.ts';
import { buildPokedexCardImageCandidates, getPokedexCardRequestedImage } from '../../src/utils/pokedex/pokedex-card-image.ts';
import { hasPokemon256AssetFallback } from '../../src/utils/assets/pokemon-asset-url.ts';

// Query serialization and keyboard navigation
const generations = [0, 1, 2];
assert.equal(pokemonSearchOptionId(448), 'pokemon-card-448');
assert.equal(toolPokemonOptionId('r1', 448), 'tool-pokemon-r1-448');
assert.equal(getPokemonKeyboardIndex(3, 0, 1), 1);
assert.equal(getPokemonKeyboardIndex(3, 2, 1), 2, 'keyboard navigation must stop at the last result');
assert.equal(getPokemonKeyboardIndex(3, 0, -1), 0, 'keyboard navigation must stop at the first result');
assert.equal(getPokemonKeyboardIndex(3, -1, 1), 0);
assert.equal(getPokemonKeyboardIndex(3, -1, -1), 2);
assert.equal(getScrollTopToReveal(100, 20, 220, -30, 20), 50);
assert.equal(getScrollTopToReveal(100, 20, 220, 220, 270), 150);
assert.equal(getScrollTopToReveal(100, 20, 220, 70, 120), 100);
assert.equal(
  serializePokedexSelection(generations, generations, (value) => value + 1),
  undefined,
  'selecting every generation must not exclude a future API generation'
);
assert.equal(
  serializePokedexSelection([0, 2], generations, (value) => value + 1),
  '1,3',
  'a partial generation selection must remain an explicit filter'
);

const versions = ['Pokémon GO', 'Mega Dimension'];
assert.equal(
  serializePokedexSelection(versions, versions, (value) => value),
  undefined,
  'selecting every known version must not exclude a newly catalogued form'
);
assert.equal(
  serializePokedexSelection(['Mega Dimension'], versions, (value) => value),
  'Mega Dimension',
  'a partial version selection must remain an explicit filter'
);

const pokemonSearchViewport = { scrollTop: 3900, clientHeight: 570, scrollHeight: 5000 };
assert.equal(getViewportPrefetchThreshold(pokemonSearchViewport), 570);
assert.equal(
  isNearScrollEnd(pokemonSearchViewport, getViewportPrefetchThreshold(pokemonSearchViewport)),
  true,
  'remote Pokémon Search must prefetch one viewport before the end'
);
assert.equal(
  isNearScrollEnd({ ...pokemonSearchViewport, scrollTop: 3700 }, getViewportPrefetchThreshold(pokemonSearchViewport)),
  false,
  'remote Pokémon Search must not fetch too early'
);
assert.equal(shouldPreventScrollChaining({ scrollTop: 0, clientHeight: 570, scrollHeight: 5000 }, -1), true);
assert.equal(shouldPreventScrollChaining({ scrollTop: 2000, clientHeight: 570, scrollHeight: 5000 }, 1), false);
assert.equal(shouldPreventScrollChaining({ scrollTop: 4430, clientHeight: 570, scrollHeight: 5000 }, 1), true);
assert.equal(shouldPreventScrollChaining({ scrollTop: 0, clientHeight: 570, scrollHeight: 570 }, 1), true);

const [
  pokedexSource,
  pokemonSearchSource,
  pokemonSelectSource,
  toolPokemonSearchSource,
  customStyleSource,
  formSelectSource,
] = await Promise.all([
  readFile(new URL('../../src/pages/Pokedex/Pokedex.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Search/Pokemon/Search.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Commons/Selects/SelectCardPokemon.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Find/Find.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/assets/styles/custom.scss', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Find/FormSelect.tsx', import.meta.url), 'utf8'),
]);
assert.match(pokedexSource, /Pokémon types \(up to 2\)/);
assert.match(pokedexSource, /<div className="head-types">Filters<\/div>/);
assert.match(pokedexSource, /label="Exact match"/);
assert.match(pokedexSource, /Show Shiny when available/);
assert.match(pokedexSource, /inputLabel="Generations"/);
assert.match(pokedexSource, /inputLabel="Introduced in"/);
assert.match(pokedexSource, />Filter by<\/span>/);
assert.doesNotMatch(pokedexSource, /Missing GO stats/);
assert.doesNotMatch(pokedexSource, /missingStats/);
assert.match(pokedexSource, /label="Mega"/);
assert.match(pokedexSource, /label="Gigantamax"/);
assert.match(pokedexSource, /label="Primal"/);
assert.doesNotMatch(pokedexSource, /Show All Shiny Pokémon \(Only Possible\)|label="Match Pokémon"/);
assert.doesNotMatch(pokedexSource, /BackdropMui|SpinnerActions/, 'Pokédex requests must never cover the viewport');
assert.match(pokedexSource, /isLoading\s*&&\s*listOfPokemon\.length === 0[\s\S]*?<Skeleton/);
assert.match(pokedexSource, /isLoading && page === 1 && listOfPokemon\.length > 0/);
assert.match(pokedexSource, /isLoadingMore\s*&&\s*showPaginationProgress[\s\S]*?<CircularProgress/);
assert.match(pokedexSource, /canLoadMore = !isLoading && !loadError/, 'pause automatic pagination on request failure');
assert.match(
  pokedexSource,
  /const retryLoad = useCallback\(\(\) => \{[^}]*setRetryAttempt\(\(current\) => current \+ 1\);\s*\}, \[\]\);/,
  'retry must repeat the current page request'
);
assert.match(pokemonSearchSource, /getOptionId=\{\(pokemon\) => pokemonSearchOptionId\(pokemon\.num\)\}/);
assert.match(pokemonSearchSource, /behavior: 'auto'/);
assert.match(pokemonSearchSource, /searchResults\.findIndex\(\(pokemon\) => pokemon\.num === selectId\)/);
assert.match(pokemonSearchSource, /resultsContainerRef=\{resultsContainerRef\}/);
assert.doesNotMatch(pokemonSearchSource, /inputRef\.current\?\.blur\(\)/);
assert.match(pokemonSelectSource, /id=\{props\.getOptionId\?\.\(value\)\}/);
assert.match(pokemonSelectSource, /props\.resultsContainerRef \?\? internalResultsContainerRef/);
assert.match(pokemonSelectSource, /'aria-activedescendant': activeDescendantId/);
assert.match(pokemonSelectSource, /className=\{props\.onIsSelectedPokemon\?\.\(value\) \? 'selected' : undefined\}/);
assert.match(pokemonSelectSource, /document\.getElementById\(activeDescendantId\)/);
assert.match(pokemonSelectSource, /isKeyboardNavigating \? 'keyboard-navigation' : ''/);
assert.match(pokemonSelectSource, /event\.key === 'ArrowUp' \|\| event\.key === 'ArrowDown'/);
assert.match(toolPokemonSearchSource, /onKeyDown=\{handlePokemonKeyDown\}/);
assert.match(toolPokemonSearchSource, /event\.key === 'Enter'/);
assert.match(toolPokemonSearchSource, /event\.key !== 'ArrowUp' && event\.key !== 'ArrowDown'/);
assert.match(
  toolPokemonSearchSource,
  /'aria-activedescendant': isPokemonListLoading \? undefined : toolPokemonOptionId\(instanceId, activePokemonId\)/
);
assert.match(
  toolPokemonSearchSource,
  /role="listbox"[\s\S]*aria-busy=\{isPokemonListLoading\}[\s\S]*data-testid="tool-pokemon-list-skeleton"/
);
assert.match(
  toolPokemonSearchSource,
  /data-testid="tool-pokemon-details-skeleton"[^>]*>\s*<PokemonSelectorDetails \/>/,
  'the initial loading state must use the same details frame as the populated selector'
);
assert.match(formSelectSource, /<PokemonSelectorDetails\s+previous=/);
assert.match(formSelectSource, /tw-h-pokemon-profile tw-w-pokemon-profile tw-min-w-0/);
assert.match(
  formSelectSource,
  /className="tw-aspect-square tw-w-full tw-object-contain"/,
  'The shared navigation thumbnail must fit its shrinking column.'
);
assert.match(
  formSelectSource,
  /<button\s+type="button"\s+aria-label=/,
  'Pokémon navigation must support keyboard activation.'
);
assert.match(
  formSelectSource,
  /isPrevious \? NavigateBeforeIcon : NavigateNextIcon/,
  'Both directions must use the shared navigation icon set.'
);
assert.match(
  toolPokemonSearchSource,
  /navigation=\{navigation\}\s+onSetPrev=\{\(\) => navigateToNeighbor\(navigation.prev\)\}\s+onSetNext=\{\(\) => navigateToNeighbor\(navigation.next\)\}/,
  'Navigation previews and click targets must use the same neighbors.'
);
assert.match(formSelectSource, /loading=\{<FormOptionSkeletonRow \/>\}/, 'reserve a row of form cards while loading');
assert.doesNotMatch(toolPokemonSearchSource, /tw-h-results-panel|<LoadGroup/);
assert.doesNotMatch(
  toolPokemonSearchSource,
  /onMouseOver=\{\(\) => setActivePokemonId/,
  'hover must not replace the selected keyboard-navigation anchor'
);
assert.match(toolPokemonSearchSource, /onMouseMove=\{\(\) => setIsKeyboardNavigating\(false\)\}/);
assert.match(customStyleSource, /\.result\.keyboard-navigation/);
assert.match(customStyleSource, /\.card-pokemon:hover:not\(\.selected\)/);

console.log('Pokédex query regression tests passed.');

// Card image candidates and loading
assert.deepEqual(
  buildPokedexCardImageCandidates('go.png', 'profile.png', 'form.png', 'base.png'),
  ['go.png', 'profile.png', 'form.png', 'base.png'],
  'a Pokémon GO asset must remain the default Pokédex card image'
);

assert(hasPokemon256AssetFallback('/pm25.fGIGANTAMAX.icon'), 'GMAX default assets must be recognized');
assert(hasPokemon256AssetFallback('/pm25.fGIGANTAMAX.s.icon'), 'GMAX Shiny assets must be recognized');
assert(hasPokemon256AssetFallback('/pm150.fMEGA_X.icon'), 'Mega X default assets must be recognized');
assert(hasPokemon256AssetFallback('/pm150.fMEGA_X.s.icon'), 'Mega X Shiny assets must be recognized');
assert(hasPokemon256AssetFallback('/pm150.fMEGA_Y.icon'), 'Mega Y default assets must be recognized');
assert(hasPokemon256AssetFallback('/pm150.fMEGA_Y.s.icon'), 'Mega Y Shiny assets must be recognized');
assert(hasPokemon256AssetFallback('/pm746.fSCHOOL.icon'), 'form assets must use the 256x256 fallback');
assert(hasPokemon256AssetFallback('/pm771.icon'), 'ordinary Addressable Assets must use the 256x256 fallback');
assert(hasPokemon256AssetFallback('/pm802.s.icon'), 'ordinary Shiny assets must use the 256x256 fallback');
assert(hasPokemon256AssetFallback('/pm905.fTHERIAN.s.icon'), 'form Shiny assets must use the 256x256 fallback');
assert(
  !hasPokemon256AssetFallback('pokemon_icon_pm0025_00_pgo_movie2020'),
  'legacy root assets must keep their original fallback behavior'
);
assert.deepEqual(
  buildPokedexCardImageCandidates('normal-path.png', 'pokemon-256.png', 'profile.png'),
  ['normal-path.png', 'pokemon-256.png', 'profile.png'],
  'Addressable Asset cards must try the normal path before the 256x256 fallback'
);

const mewtwoMegaX = {
  default: 'pm150.fMEGA_X.icon.png',
  shiny: 'pm150.fMEGA_X.s.icon.png',
};
const mewtwoMegaY = {
  default: 'pm150.fMEGA_Y.icon.png',
  shiny: 'pm150.fMEGA_Y.s.icon.png',
};
assert.equal(
  getPokedexCardRequestedImage(mewtwoMegaX, true),
  mewtwoMegaX.shiny,
  'Mewtwo Mega X must request its matching Shiny asset'
);
assert.equal(
  getPokedexCardRequestedImage(mewtwoMegaY, false),
  mewtwoMegaY.default,
  'Mewtwo Mega Y must restore its matching default asset'
);

const pikachuGmax = {
  default: 'pm25.fGIGANTAMAX.icon.png',
  shiny: 'pm25.fGIGANTAMAX.s.icon.png',
};
assert.equal(
  getPokedexCardRequestedImage(pikachuGmax, true),
  pikachuGmax.shiny,
  'the Shiny control must request the exact matching GMAX Shiny asset'
);
assert.equal(
  getPokedexCardRequestedImage(pikachuGmax, false),
  pikachuGmax.default,
  'leaving the Shiny control must restore the exact default GMAX asset'
);
assert.equal(
  getPokedexCardRequestedImage({ default: 'pm1.icon.png' }, true),
  'pm1.icon.png',
  'forms without a Shiny asset must retain their default image'
);

const cardSource = await readFile(new URL('../../src/components/Card/CardPokemonInfo.tsx', import.meta.url), 'utf8');
assert.match(
  cardSource,
  /src=\{props\.image\.default\}/,
  'the default image must remain mounted while a Shiny image is loading'
);
assert.match(
  cardSource,
  /loaded && visible \? 'tw-opacity-100' : 'tw-opacity-0'/,
  'the Shiny image must remain transparent until it has loaded successfully'
);
assert.match(
  cardSource,
  /setNextPokemonImageFallback\(event\.currentTarget, \[src, \.\.\.fallbacks\]\)/,
  'Shiny Addressable Asset failures must stay in the Shiny fallback sequence'
);
assert.doesNotMatch(
  cardSource,
  /key=\{requestedImage\}/,
  'hovering Shiny must not unmount the already rendered default image'
);
assert.equal(
  cardSource.match(/loading="lazy"[\s\S]{0,80}decoding="async"/g)?.length,
  2,
  'Pokédex default and optional Shiny artwork must decode lazily.'
);
assert.match(
  pokedexSource,
  /APIService\.getPokedex\(\{\s*\.\.\.defaultPokedexQuery,[\s\S]*if \(url === preparedPageUrl\.current && retryAttempt === 0\) \{\s*return;/,
  'The default request must reuse the prepared page unless the user retries.'
);
assert.equal(defaultPokedexQuery.limit, 40, 'Infinite loading must add a bounded number of cards per page.');
assert.match(pokedexSource, /useState<IPokemonHomeModel\[]>\(\(\) =>\s*\(props\.preparedPage\?\.data\?\.data/);
assert.deepEqual(
  buildPokedexCardImageCandidates(undefined, 'profile.png', 'form.png', 'base.png'),
  ['profile.png', 'form.png', 'base.png'],
  'a form without a Pokémon GO asset must fall back to its Detail profile image'
);

console.log('Pokédex card image regression tests passed.');
