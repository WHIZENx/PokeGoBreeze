import assert from 'node:assert/strict';
import {
  applyPokemonGoFormIdentity,
  findCanonicalSpeciesDefaultForm,
  getSpeciesGenderRatio,
  hasPokemonCounterStats,
  hydrateCanonicalPokemonDetail,
  isCanonicalSpeciesDefaultForm,
  isDuplicatePokemonGoNormalForm,
} from '../../src/utils/pokemon/pokemon-detail-form.ts';
import { findPokemonDetailBodyByForm } from '../../src/utils/pokemon/pokemon-form-identity.ts';
import { readFile } from 'node:fs/promises';

const generatedPokemon = JSON.parse(
  await readFile(new URL('../../../api/data/pokemons.json', import.meta.url), 'utf8')
);
for (const pokemon of generatedPokemon) {
  const expected = Number.isFinite(pokemon.statsGO?.def) && pokemon.statsGO.def > 0 && pokemon.types?.length > 0;
  for (const releasedGO of [true, false]) {
    assert.equal(
      hasPokemonCounterStats({ ...pokemon, releasedGO, asset: undefined }),
      Boolean(expected),
      `Counter readiness must not depend on release or assets: ${pokemon.fullName}`
    );
  }
}
for (const def of [undefined, 0, -1, NaN, Infinity]) {
  assert.equal(hasPokemonCounterStats({ statsGO: { def }, types: ['normal'] }), false);
}
assert.equal(hasPokemonCounterStats({ statsGO: { def: 120 }, types: [] }), false);
assert.equal(hasPokemonCounterStats({ statsGO: { def: 120 }, types: [''] }), false);
assert.equal(hasPokemonCounterStats(undefined), false);

const spinda14 = generatedPokemon.find((pokemon) => pokemon.num === 327 && pokemon.form === '14');
assert(spinda14);
assert.equal(hasPokemonCounterStats({ ...spinda14, asset: undefined }), true);

const tingLu = generatedPokemon.find((pokemon) => pokemon.num === 1003 && pokemon.form === 'NORMAL');
assert(tingLu, 'Ting-Lu must exist in the generated Game Master catalog');
assert.equal(hasPokemonCounterStats({ ...tingLu, asset: undefined }), true);
const tingLuSelection = applyPokemonGoFormIdentity(
  { pokemonGoForm: undefined, pokemonGoStatsForm: undefined },
  { form: tingLu.form, canonicalForm: 'NORMAL' }
);
assert.deepEqual(
  tingLuSelection,
  { pokemonGoForm: 'NORMAL', pokemonGoStatsForm: 'NORMAL' },
  'A PokéAPI name with punctuation must retain the exact generated GO form used for Counter stats'
);
const formButtons = await readFile(
  new URL('../../src/components/Commons/Buttons/ButtonGroupForm.tsx', import.meta.url),
  'utf8'
);
assert.match(
  formButtons,
  /toNumber\(value\.form\.id\) <= 0 && \(\s*<LabelBadge\s+tone="accent"\s+title="Defined in Pokémon GO data\. See release status for availability\."\s*>\s*GO Form\s*<\/LabelBadge>/
);
assert.doesNotMatch(formButtons, /Only in GO/);
const counter = await readFile(
  new URL('../../src/components/Commons/Tables/Counter/Counter.tsx', import.meta.url),
  'utf8'
);
assert.doesNotMatch(counter, /isTargetUnreleased|pokemonData\?\.releasedGO/);

const mothimForms = [
  {
    defaultName: 'mothim',
    name: 'mothim',
    form: { id: 414, isDefault: true, name: 'mothim-plant', formName: 'plant' },
  },
  {
    defaultName: 'mothim',
    name: 'mothim',
    form: { id: -1, isDefault: false, name: 'mothim', formName: 'normal' },
  },
];
assert.equal(
  findCanonicalSpeciesDefaultForm(mothimForms, 414),
  mothimForms[0],
  'Mothim must select its tagged Plant default before its GO-only NORMAL form'
);
assert.equal(
  isDuplicatePokemonGoNormalForm(mothimForms[0], 414, { form: 'NORMAL', pokemonType: 1 }, 1),
  true,
  'Mothim GO NORMAL must merge into its canonical Plant default'
);
const pokemonPage = await readFile(new URL('../../src/pages/Pokemon/Pokemon.tsx', import.meta.url), 'utf8');
const formComponent = await readFile(new URL('../../src/components/Info/Form/Form.tsx', import.meta.url), 'utf8');
const pokemonModel = await readFile(new URL('../../src/core/models/pokemon.model.ts', import.meta.url), 'utf8');
assert.match(
  pokemonPage,
  /if \(selectedKeys\.has\(key\)\)[\s\S]*applyPokemonGoFormIdentity\(selectedForm, pokemon\)[\s\S]*if \(pokemon\.asset\)/,
  'Existing PokéAPI forms must receive their generated GO identity even when no GO asset exists'
);
assert.match(
  formComponent,
  /setSearchParams\(\(currentSearchParams\) => \{[\s\S]*new URLSearchParams\(currentSearchParams\)[\s\S]*return nextSearchParams/,
  'form changes must navigate with a new URLSearchParams value instead of mutating the active router state'
);
assert.match(
  formComponent,
  /if \(!isCurrentPokemonLoaded \|\| value\.defaultId !== props\.defaultId\) \{[\s\S]*return;/,
  'form changes must ignore stale selections while a different Pokémon bundle is loading'
);
assert.match(
  formComponent,
  /if \(props\.onSelectForm\) \{[\s\S]*props\.onSelectForm\(currentForm\);[\s\S]*return;/,
  'embedded Pokémon Search must hand form changes to the shared atomic Details selector'
);
assert.match(
  pokemonPage,
  /const initialSelection = !params\.id[\s\S]*resolvePokemonSelection\(specie\.id, currentForm, specie\.genderRate\)[\s\S]*pokemon: initialSelection\.pokemon/,
  'embedded initial loading must publish the generated Pokémon snapshot without a temporary PokéAPI body'
);
assert.doesNotMatch(
  pokemonPage,
  /if \(!params\.id\) \{\s*checkReleased\(id, searchingMainForm/,
  'the presentation observer must not publish a second embedded form selection'
);
assert.match(
  pokemonPage,
  /nextSearchParams\.delete\(Params\.Form\);[\s\S]*nextSearchParams\.delete\(Params\.FormType\);[\s\S]*\{ replace: true \}/,
  'invalid form and form-type pairs must be replaced atomically with the canonical species route'
);
assert.match(
  pokemonModel,
  /obj\.genderRate = value\.gender_rate/,
  'the normalized species model must preserve the PokéAPI gender rate'
);
assert.match(
  pokemonPage,
  /pokemon\.canonicalAliases \?\? \[\]/,
  'equivalent canonical forms must consume the alias mapping supplied by the API'
);
assert.match(
  pokemonPage,
  /applyPokemonGoFormIdentity\(canonicalForm, pokemon\)/,
  'canonical aliases must retain the ranking form that owns the shared GO stats'
);
assert.equal(
  isDuplicatePokemonGoNormalForm(mothimForms[0], 414, { form: 'SHADOW', pokemonType: 2 }, 1),
  false,
  'Battle modifiers must remain separate from the canonical default'
);
const gimmighoulDefault = {
  defaultName: 'gimmighoul',
  name: 'gimmighoul',
  form: { id: 999, isDefault: true, name: 'gimmighoul-chest', formName: 'chest' },
};
assert.equal(
  isDuplicatePokemonGoNormalForm(gimmighoulDefault, 999, { form: 'NORMAL', pokemonType: 1 }, 1, true),
  false,
  'GO NORMAL must remain separate when another canonical form already owns that identity'
);

assert.match(
  pokemonPage,
  /getPokemonDetails\([\s\S]*id,[\s\S]*selectedFormName,[\s\S]*form\.form\?\.pokemonType,[\s\S]*Boolean\(form\.pokemonGoForm\)/,
  'canonical defaults may reuse GO NORMAL mechanics only after an explicit identity merge'
);
assert.match(
  pokemonPage,
  /if \(!form\.pokemonGoForm\)[\s\S]*getSpeciesGenderRatio\(genderRate\)/,
  'PokéAPI-only forms must fall back to their species gender rate'
);
assert.deepEqual(getSpeciesGenderRatio(0), { M: 1, F: 0 }, 'Mothim gender_rate 0 must resolve to 100% male');
assert.deepEqual(getSpeciesGenderRatio(4), { M: 0.5, F: 0.5 }, 'gender_rate 4 must resolve to an even ratio');
assert.deepEqual(getSpeciesGenderRatio(8), { M: 0, F: 1 }, 'gender_rate 8 must resolve to 100% female');
assert.deepEqual(getSpeciesGenderRatio(-1), { M: 0, F: 0 }, 'gender_rate -1 must remain genderless');
assert.equal(getSpeciesGenderRatio(9), undefined, 'invalid species gender rates must not create a ratio');

const darmanitanBodies = [
  { name: 'darmanitan-standard', height: 13, weight: 929 },
  { name: 'darmanitan-zen', height: 13, weight: 929 },
  { name: 'darmanitan-galar-standard', height: 17, weight: 1200 },
  { name: 'darmanitan-galar-zen', height: 17, weight: 1200 },
];
assert.deepEqual(
  findPokemonDetailBodyByForm(darmanitanBodies, 555, 'darmanitan', 'galarian-zen'),
  darmanitanBodies[3],
  'Galarian Zen must resolve PokéAPI Galar naming before falling back to the species default body'
);

assert.equal(
  isCanonicalSpeciesDefaultForm(
    {
      defaultName: 'clefable',
      // The current variety lookup may retain the base species name because
      // "clefable" is a substring of "clefable-mega". It must not decide
      // whether this is the species default form.
      name: 'clefable',
      form: { id: 10503, isDefault: true, name: 'clefable-mega', formName: 'mega' },
    },
    36
  ),
  false,
  "A variety's default Mega form must not fall back to the species' NORMAL Game Master row"
);
assert.equal(
  isCanonicalSpeciesDefaultForm(
    {
      defaultName: 'clefable',
      name: 'clefable',
      form: { id: 36, isDefault: true, name: 'clefable', formName: '' },
    },
    36
  ),
  true,
  'The canonical species form may fall back to its NORMAL Game Master row'
);

const detail = hydrateCanonicalPokemonDetail(
  {
    num: 0,
    name: '',
    slug: '',
    sprite: '',
    types: [],
  },
  36,
  {
    defaultName: 'clefable',
    name: 'clefable-mega',
    form: {
      formName: 'mega',
      name: 'clefable-mega',
      types: ['fairy'],
    },
  }
);

assert.deepEqual(detail, {
  num: 36,
  pokemonId: 'CLEFABLE',
  name: 'clefable-mega',
  fullName: 'CLEFABLE_MEGA',
  form: 'MEGA',
  slug: 'clefable-mega',
  sprite: 'clefable-mega',
  types: ['fairy'],
});

console.log('Validated canonical-only Pokémon Detail form identity hydration.');
