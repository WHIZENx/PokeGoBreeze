#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { buildPokemonFormCatalog, deduplicatePokemonForms } from '../../../api/src/pokemon/forms.ts';
import { alignPokemonFormsWithDetailPresentation } from '../../../api/src/pokemon/pokedex-catalog.ts';
import { buildStatsRankingRows, findStatsRankingSelection } from '../../../api/src/routes/stats-ranking.ts';
import {
  findPokemonGoFormIdentityMatch,
  findPokemonRouteForm,
  pokemonGoFormIdentityKey,
} from '../../src/utils/pokemon/pokemon-form-identity.ts';
import { getPokemonGoAssetPath, selectAssetForm } from '../../src/utils/assets/pokemon-go-asset-form.ts';
import {
  buildPokemonDetailImageCandidates,
  findPokemonDetailCanonicalForm,
  findPokemonDetailGoForm,
  findPokemonDetailMoveRanking,
  buildPokemonDetailProfilePresentation,
} from '../../src/utils/pokemon/pokemon-detail-presentation.ts';
import { applyPokemonGoFormIdentity, hasPokemonCounterStats } from '../../src/utils/pokemon/pokemon-detail-form.ts';
import { resolvePokemonForm } from '../../src/utils/pokemon/pokemon-form-resolution.ts';
import { buildPokemonDetailHeroTable } from '../../src/utils/pokemon/pokemon-detail-hero.ts';
import { formatPokemonDisplayName } from '../../src/utils/pokemon/pokemon-display-name.ts';

const pokemons = JSON.parse(await readFile(resolve(import.meta.dirname, '../../../api/data/pokemons.json'), 'utf8'));
const canonicalForms = JSON.parse(
  await readFile(resolve(import.meta.dirname, '../../../api/src/generator/data/pokeapi-forms.json'), 'utf8')
).forms;
const counterOptions = JSON.parse(
  await readFile(resolve(import.meta.dirname, '../../../api/data/options.json'), 'utf8')
);
const generatedForms = deduplicatePokemonForms(pokemons);
const unownForms = generatedForms.filter((pokemon) => pokemon.num === 201);
assert.equal(unownForms.length, 28, 'All 28 Unown letter and punctuation forms must be covered');
for (const pokemon of unownForms) {
  const table = buildPokemonDetailHeroTable(pokemon, true);
  assert.equal(
    formatPokemonDisplayName(table.formName),
    formatPokemonDisplayName(pokemon.name),
    `The shared Details and Stats Ranking name must include Unown for form ${pokemon.form}`
  );
}
const assets = JSON.parse(await readFile(resolve(import.meta.dirname, '../../../api/data/assets.json'), 'utf8'));
const assetsById = new Map(assets.map((asset) => [asset.id, asset]));
const findExactAsset = (id, form) => {
  const asset = assetsById.get(id);
  return selectAssetForm(asset?.image ?? [], form ?? 'NORMAL', asset?.name, id)?.default;
};
const darmanitan = findExactAsset(555, 'GALAR_ZEN');
assert.equal(darmanitan, '/pm555.fGALARIAN_ZEN.icon');
assert.equal(getPokemonGoAssetPath(darmanitan, ''), 'Addressable Assets/pm555.fGALARIAN_ZEN.icon');
const raidBattle = await readFile(new URL('../../src/pages/Tools/RaidBattle/RaidBattle.tsx', import.meta.url), 'utf8');
assert.match(
  raidBattle,
  /useImageSourceSequence\(\[\s*asset \? APIService\.getPokemonModel\(asset\) : undefined,\s*asset\?\.endsWith\('\.icon'\) \? APIService\.getPokemonSqModel\(asset\)/,
  'Raid counters must try the original Pokémon GO image before the padded 256x256 copy'
);
assert.equal(getPokemonGoAssetPath('/pm1.icon', ''), 'Addressable Assets/pm1.icon');
assert.equal(findExactAsset(414, 'PLANT'), '/pm414.icon');
assert.equal(findExactAsset(414, 'SANDY'), undefined, 'Unavailable alternate forms must not borrow the default asset');

let raidFormImages = 0;
alignPokemonFormsWithDetailPresentation(generatedForms).forEach((pokemon, index) => {
  const originalAsset = findExactAsset(pokemon.num, generatedForms[index].form);
  if (originalAsset) {
    assert.equal(
      findExactAsset(pokemon.num, pokemon.form),
      originalAsset,
      `Raid/DPS presentation must retain the exact GO asset for #${pokemon.num} ${pokemon.form}`
    );
    raidFormImages++;
  }
});

const detailForms = buildPokemonFormCatalog(generatedForms);
const formsById = new Map();
const generatedFormsById = new Map();
const canonicalFormsById = new Map();

detailForms.forEach((pokemon) => {
  const forms = formsById.get(pokemon.num) ?? [];
  forms.push(pokemon);
  formsById.set(pokemon.num, forms);
});
generatedForms.forEach((pokemon) => {
  const forms = generatedFormsById.get(pokemon.num) ?? [];
  forms.push(pokemon);
  generatedFormsById.set(pokemon.num, forms);
});
canonicalForms.forEach((form) => {
  const forms = canonicalFormsById.get(form.num) ?? [];
  forms.push(form);
  canonicalFormsById.set(form.num, forms);
});

assert.equal(
  new Set(detailForms.map(pokemonGoFormIdentityKey)).size,
  detailForms.length,
  'The shared detail catalog must contain one row per normalized form/modifier identity'
);

const rankingData = JSON.parse(
  await readFile(resolve(import.meta.dirname, '../../../api/data/statsRankings.json'), 'utf8')
);
const rankingRows = buildStatsRankingRows(pokemons, rankingData, counterOptions);
for (const [id, requestedForm, modifier, expectedForm] of [
  [618, 'galar', '', 'GALARIAN'],
  [618, 'galarian', '', 'GALARIAN'],
  [555, 'galar-standard', '', 'GALARIAN'],
  [555, 'galar-standard', 'shadow', 'GALARIAN'],
  [150, 'armor', '', 'ARMOR'],
  [618, 'galar', 'shadow', 'GALARIAN'],
  [618, 'galarian', 'purified', 'GALARIAN'],
]) {
  const siblings = formsById.get(id);
  const routeForm = modifier ? `${requestedForm}-${modifier}` : requestedForm;
  const details = findPokemonRouteForm(
    siblings,
    id,
    routeForm,
    ({ form }) => (form ?? 'NORMAL').replaceAll('_', '-').toLowerCase(),
    modifier
  );
  const ranking = findStatsRankingSelection(rankingRows, {
    id: String(id),
    form: requestedForm,
    ...(modifier ? { formType: modifier } : {}),
  }).selected;
  assert.equal(
    details?.form,
    modifier ? `${expectedForm}_${modifier.toUpperCase()}` : expectedForm,
    `Details selected the wrong form for #${id}/${routeForm}`
  );
  assert.ok(ranking, `Ranking did not resolve #${id}/${routeForm}`);
  assert.equal(pokemonGoFormIdentityKey(details), pokemonGoFormIdentityKey(ranking));
  const profile = (selection) =>
    buildPokemonDetailProfilePresentation({
      selection,
      canonicalForms: canonicalFormsById.get(id),
      pokemonGoForms: siblings,
      getCanonicalImage: (form) => form.spriteUrl,
      getPokemonGoImage: (form) => findExactAsset(id, form.form),
      officialImage: `official/${id}`,
      hybridImage: `hybrid/${pokemonGoFormIdentityKey(selection)}`,
    });
  assert.deepEqual(profile(details).imageCandidates, profile(ranking).imageCandidates);
  const detailsSelection = findPokemonDetailGoForm(siblings, details);
  const rankingSelection = findPokemonDetailGoForm(siblings, ranking);
  assert.ok(detailsSelection && rankingSelection);
  assert.deepEqual(
    buildPokemonDetailHeroTable(detailsSelection, true),
    buildPokemonDetailHeroTable(rankingSelection, true)
  );
}

const mewtwoCanonicalForms = [
  { id: 150, form_name: '', is_default: true, name: 'mewtwo' },
  { id: 10143, form_name: 'mega-x', is_default: true, name: 'mewtwo-mega-x' },
];
assert.equal(
  findPokemonDetailCanonicalForm(mewtwoCanonicalForms, {
    num: 150,
    form: 'ARMOR',
    fullName: 'MEWTWO_ARMOR',
    pokemonType: 0,
  }),
  undefined,
  'A GO-only form must not borrow the canonical species-default profile image'
);
assert.deepEqual(
  buildPokemonDetailImageCandidates({
    pokemonGoImage: 'go/150:armor',
    preferredImage: undefined,
    officialImage: 'official/150',
  }),
  ['go/150:armor', 'official/150'],
  'Mewtwo Armor must display its exact GO asset before species-level fallbacks'
);
assert.deepEqual(
  buildPokemonDetailImageCandidates({
    preferredImage: 'canonical/150',
    pokemonGoImage: 'go/150',
    officialImage: 'canonical/150',
    hybridImage: '',
    fullAssetImage: 'sprite/150',
  }),
  ['canonical/150', 'go/150', 'sprite/150'],
  'Duplicate or empty candidates must not change the first available image order on either route'
);
assert.equal(
  findPokemonDetailCanonicalForm(mewtwoCanonicalForms, {
    num: 150,
    form: 'MEGA_X',
    fullName: 'MEWTWO_MEGA_X',
    pokemonType: 4,
  }),
  mewtwoCanonicalForms[1],
  'An exact canonical form must retain its preferred artwork ahead of the GO asset'
);
const bulbasaurCanonicalForm = canonicalFormsById.get(1)?.find((form) => form.isDefault);
assert.equal(
  findPokemonDetailCanonicalForm(canonicalFormsById.get(1), {
    num: 1,
    form: '',
    fullName: 'BULBASAUR',
    pokemonType: 1,
  }),
  bulbasaurCanonicalForm,
  'An empty PokéAPI default form name must resolve as NORMAL before the GO profile asset'
);

let moveMatches = 0;
let imageMatches = 0;
let counterTargets = 0;
for (const selection of detailForms) {
  const identity = pokemonGoFormIdentityKey(selection);
  const siblingForms = formsById.get(selection.num) ?? [];
  const goForm = findPokemonDetailGoForm(siblingForms, selection);
  assert(goForm, `Shared GO detail resolver missed ${identity}`);
  assert.equal(pokemonGoFormIdentityKey(goForm), identity, `Shared GO detail resolver crossed identity ${identity}`);

  const moveFixtures = siblingForms.map((pokemon) => ({
    ...pokemon,
    moves: { identity: pokemonGoFormIdentityKey(pokemon) },
    bestMoves: { identity: pokemonGoFormIdentityKey(pokemon) },
  }));
  const moveRanking = findPokemonDetailMoveRanking(moveFixtures, selection);
  assert(moveRanking, `Shared move resolver missed ${identity}`);
  assert.equal(
    pokemonGoFormIdentityKey(moveRanking),
    identity,
    `Shared move resolver returned another form/modifier for ${identity}`
  );
  assert.equal(moveRanking.moves.identity, identity, `Move List identity drifted for ${identity}`);
  assert.equal(moveRanking.bestMoves.identity, identity, `Best Moves identity drifted for ${identity}`);
  moveMatches += 1;

  const sharedProfileInput = {
    canonicalForms: canonicalFormsById.get(selection.num),
    pokemonGoForms: siblingForms,
    selection,
    getCanonicalImage: (form) => form.spriteUrl,
    getPokemonGoImage: (form) => form.asset?.default,
    officialImage: `official/${selection.num}`,
    hybridImage: `hybrid/${identity}`,
    fullAssetImage: `fallback/${selection.num}`,
  };
  const detailsProfile = buildPokemonDetailProfilePresentation(sharedProfileInput);
  const statsRankingProfile = buildPokemonDetailProfilePresentation({
    ...sharedProfileInput,
    selection: {
      num: selection.num,
      form: selection.form,
      fullName: selection.fullName,
      pokemonType: selection.pokemonType,
    },
  });
  const toolsProfile = buildPokemonDetailProfilePresentation({
    ...sharedProfileInput,
    selection: {
      num: selection.num,
      form: selection.form,
      fullName: selection.fullName,
      pokemonType: selection.pokemonType,
    },
  });
  assert.deepEqual(
    statsRankingProfile.imageCandidates,
    detailsProfile.imageCandidates,
    `Pokémon Details and Stats Ranking profile URLs drifted for ${identity}`
  );
  assert.deepEqual(
    toolsProfile.imageCandidates,
    detailsProfile.imageCandidates,
    `Pokémon Details and Tools profile URLs drifted for ${identity}`
  );
  const expectedFirstImage =
    detailsProfile.preferredImage ?? detailsProfile.pokemonGoImage ?? `official/${selection.num}`;
  assert.equal(detailsProfile.imageCandidates[0], expectedFirstImage, `Profile image priority drifted for ${identity}`);
  imageMatches += 1;

  const mappedSelection = applyPokemonGoFormIdentity({}, selection);
  const counterTarget = resolvePokemonForm(
    generatedFormsById.get(selection.num) ?? [],
    mappedSelection.pokemonGoForm,
    selection.pokemonType
  );
  assert(counterTarget, `Counter target resolver missed ${identity}`);
  assert(
    hasPokemonCounterStats(counterTarget),
    `Counter target is missing generated GO Defense or typing for ${identity}`
  );
  assert(
    counterTarget.statsGO.def <= 1000,
    `Counter target Defense exceeds the API contract for ${identity}: ${counterTarget.statsGO.def}`
  );
  assert(
    counterTarget.types.length > 0 && counterTarget.types.length <= 2,
    `Counter target must have one or two types for ${identity}`
  );
  assert(
    counterTarget.types.every((type) => counterOptions.typeEffective[type.toLowerCase()]),
    `Counter target contains an unsupported type for ${identity}: ${counterTarget.types.join(',')}`
  );
  assert(
    Number.isInteger(selection.pokemonType ?? 0) &&
      (selection.pokemonType ?? 0) >= 0 &&
      (selection.pokemonType ?? 0) <= 6,
    `Counter target contains an unsupported battle modifier for ${identity}: ${selection.pokemonType}`
  );
  for (const releasedGO of [true, false]) {
    assert.equal(
      hasPokemonCounterStats({ ...counterTarget, releasedGO, asset: undefined }),
      true,
      `Counter readiness must be independent of release and assets for ${identity}`
    );
  }
  counterTargets += 1;
}

const goIdentityWithoutOrdinaryType = (pokemon) => pokemonGoFormIdentityKey(pokemon).replace(/^([^:]+):[01]:/, '$1:');
const goIdentityKeys = new Set(detailForms.map(goIdentityWithoutOrdinaryType));
const mappedCanonicalForms = canonicalForms.filter((pokemon) =>
  goIdentityKeys.has(goIdentityWithoutOrdinaryType(pokemon))
);

for (const canonicalForm of mappedCanonicalForms) {
  const selection = findPokemonGoFormIdentityMatch(formsById.get(canonicalForm.num), canonicalForm);
  assert(
    selection,
    `Canonical/GO alias failed to reach the shared detail pipeline for ${canonicalForm.num}:${canonicalForm.form}`
  );
  assert(
    findPokemonDetailGoForm(formsById.get(canonicalForm.num), canonicalForm),
    `Shared route resolver rejected canonical alias ${canonicalForm.num}:${canonicalForm.form}`
  );
  const mappedSelection = applyPokemonGoFormIdentity({}, selection);
  const counterTarget = resolvePokemonForm(
    generatedFormsById.get(canonicalForm.num) ?? [],
    mappedSelection.pokemonGoForm,
    selection.pokemonType
  );
  assert(
    counterTarget && hasPokemonCounterStats(counterTarget),
    `Canonical form failed to hydrate a Counter target for ${canonicalForm.num}:${canonicalForm.form}`
  );
}

const [pokemonPage, statsRankingPage, formComponent, toolsFind, toolsFormSelect, toolsSelectPokemon] =
  await Promise.all([
    readFile(new URL('../../src/pages/Pokemon/Pokemon.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../../src/pages/Sheets/StatsRanking/StatsRanking.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../../src/components/Info/Form/Form.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../../src/components/Find/Find.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../../src/components/Find/FormSelect.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../../src/components/Commons/Selects/SelectPokemon.tsx', import.meta.url), 'utf8'),
  ]);

const profileImageResolver = await readFile(
  new URL('../../src/utils/pokemon/pokemon-detail-profile-images.ts', import.meta.url),
  'utf8'
);

for (const [route, source] of [
  ['Pokémon Details', pokemonPage],
  ['Stats Ranking', statsRankingPage],
  ['Tools', toolsFormSelect],
]) {
  assert.match(
    source,
    /buildPokemonDetailProfileImagePresentation\(/,
    `${route} must construct the complete ordered profile URL chain through one shared view model`
  );
}
assert.match(
  profileImageResolver,
  /convertPokemonImageName\(String\(selection\.form\)\)/,
  'The shared profile contract must derive hybrid fallback identity from the normalized selected form'
);
for (const [route, source] of [
  ['Pokémon Details', pokemonPage],
  ['Stats Ranking', statsRankingPage],
  ['Tools', toolsFormSelect],
]) {
  assert.doesNotMatch(source, /hybridForm:/, `${route} must not supply a route-specific profile fallback identity`);
}
assert.match(formComponent, /findPokemonDetailMoveRanking\(/, 'Pokémon Details must use the shared move resolver');
assert.match(statsRankingPage, /findPokemonDetailMoveRanking\(/, 'Stats Ranking must use the shared move resolver');
assert.match(formComponent, /<ButtonGroupForm/, 'Pokémon Details must use the shared form selector');
assert.match(toolsFind, /<FormSelect/, 'Every Tools Find selector must render the shared form/profile component');
assert.match(toolsFormSelect, /<ButtonGroupForm/, 'Tools must use the shared form selector');
assert.match(
  toolsSelectPokemon,
  /selectedPokemonIcon=[\s\S]*<PokemonIconType[\s\S]*<PokemonTableIcon/,
  'Tools selected-Pokémon controls must preserve the exact form icon and modifier badge'
);

console.log(
  `Pokémon detail route parity passed: ${detailForms.length} GO form/modifier selections across ${formsById.size} species, ${counterTargets} Counter targets, ${moveMatches} Move/Best Move identities, ${imageMatches} exact Details/Stats Ranking/Tools profile URL chains, ${mappedCanonicalForms.length} canonical aliases, and ${raidFormImages} Raid/DPS form asset matches.`
);
