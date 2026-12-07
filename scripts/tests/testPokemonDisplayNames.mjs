import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  formatPokemonDisplayName,
  formatPokemonFormDisplayName,
  formatPokemonSpeciesDisplayName,
  getPokemonDetailTableName,
  matchesPokemonDisplayName,
} from '../../src/utils/pokemon/pokemon-display-name.ts';

for (const [form, label] of [
  ['galar', 'Galarian'],
  ['GALARIAN', 'Galarian'],
  ['galar-shadow', 'Galarian Shadow'],
  ['GALARIAN_SHADOW', 'Galarian Shadow'],
  ['galar-purified', 'Galarian Purified'],
  ['GALARIAN_PURIFIED', 'Galarian Purified'],
  ['galar-zen-shadow', 'Galarian Zen Shadow'],
  ['normal', 'Normal'],
  ['shadow', 'Shadow'],
  ['alola', 'Alola'],
]) {
  assert.equal(formatPokemonFormDisplayName(form), label);
}

for (const [input, expected] of [
  ['Furfrou-natural', 'Furfrou Natural'],
  ['FURFROU_PHARAOH', 'Furfrou Pharaoh'],
  ['Charizard-mega-x', 'Charizard Mega X'],
  ['Ho-Oh', 'Ho-Oh'],
  ['HO_OH', 'Ho-Oh'],
  ['Ho oH', 'Ho-Oh'],
  ['Ho-Oh-shadow', 'Ho-Oh Shadow'],
  ['HO_OH_PURIFIED', 'Ho-Oh Purified'],
  ['Porygon-Z', 'Porygon-Z'],
  ['Jangmo-o', 'Jangmo-o'],
  ['Kommo-o-totem', 'Kommo-o Totem'],
  ['MR_MIME', 'Mr. Mime'],
  ['Mime-jr', 'Mime Jr.'],
  ['Type-null', 'Type: Null'],
  ['Farfetchd-galar', 'Farfetch’d Galar'],
  ["Farfetch'd-galar", 'Farfetch’d Galar'],
  ["SIRFETCH'D", 'Sirfetch’d'],
  ['Nidoran-female', 'Nidoran♀'],
  ['NIDORAN_MALE', 'Nidoran♂'],
  ['FLABEBE_BLUE', 'Flabébé Blue'],
  ['Flabébé', 'Flabébé'],
  ['GREATTUSK', 'Great Tusk'],
  ['SCREAMTAIL', 'Scream Tail'],
  ['BRUTEBONNET', 'Brute Bonnet'],
  ['FLUTTERMANE', 'Flutter Mane'],
  ['SLITHERWING', 'Slither Wing'],
  ['SANDYSHOCKS', 'Sandy Shocks'],
  ['IRONTREADS', 'Iron Treads'],
  ['IRONBUNDLE', 'Iron Bundle'],
  ['IRONHANDS', 'Iron Hands'],
  ['IRONJUGULIS', 'Iron Jugulis'],
  ['IRONMOTH', 'Iron Moth'],
  ['IRONTHORNS', 'Iron Thorns'],
  ['Wo-Chien', 'Wo-Chien'],
  ['WOCHIEN', 'Wo-Chien'],
  ['CHIENPAO', 'Chien-Pao'],
  ['TINGLU', 'Ting-Lu'],
  ['CHIYU', 'Chi-Yu'],
  ['ROARINGMOON', 'Roaring Moon'],
  ['IRONVALIANT', 'Iron Valiant'],
  ['WALKINGWAKE', 'Walking Wake'],
  ['IRONLEAVES', 'Iron Leaves'],
  ['GOUGINGFIRE', 'Gouging Fire'],
  ['RAGINGBOLT', 'Raging Bolt'],
  ['IRONBOULDER', 'Iron Boulder'],
  ['IRONCROWN', 'Iron Crown'],
  ['Pikachu-gmax', 'Pikachu Gigantamax'],
  ['Pikachu rock star', 'Pikachu Rock Star'],
  ['Raichu alola', 'Raichu Alola'],
  ['Mr mime', 'Mr. Mime'],
  ['Mr-mime-galar', 'Mr. Mime Galar'],
  ['Nidoran_female_shadow', 'Nidoran♀ Shadow'],
  ['Nidoran♂ Purified', 'Nidoran♂ Purified'],
  [undefined, ''],
  ['', ''],
])
  assert.equal(formatPokemonDisplayName(input), expected);

for (const [name, baseSpecies, expected] of [
  ['Giratina-altered', 'Giratina', 'Giratina'],
  ['Shellos-west-sea', 'Shellos', 'Shellos'],
  ['Psyduck-swim-2025', 'Psyduck', 'Psyduck'],
  ['Nidoran-female', 'Nidoran_female', 'Nidoran♀'],
  ['Rayquaza', undefined, 'Rayquaza'],
])
  assert.equal(formatPokemonSpeciesDisplayName(name, baseSpecies), expected);

for (const [name, query] of [
  ['Nidoran♀', 'nidoran female'],
  ['NIDORAN_MALE', 'Nidoran♂'],
  ['Flabébé', 'flabebe'],
  ['GREATTUSK', 'great tusk'],
  ['Great Tusk', 'greattusk'],
  ['WOCHIEN', 'wo chien'],
  ['Farfetch’d', "farfetch'd"],
  ['Ho-Oh Shadow', 'ho oh'],
]) {
  assert.ok(matchesPokemonDisplayName(name, query), `${query} must find ${name}`);
}
assert.ok(!matchesPokemonDisplayName('Nidoran♀', 'nidoran male'));
assert.ok(!matchesPokemonDisplayName('Nidoran♂', 'Nidoran♀'));

assert.equal(getPokemonDetailTableName('DARMANITAN_GALARIAN_ZEN', 2), 'DARMANITAN_GALARIAN_ZEN-shadow');
assert.equal(getPokemonDetailTableName('DARMANITAN_GALARIAN_ZEN', 1), 'DARMANITAN_GALARIAN_ZEN');

if (process.argv[2]) {
  const pokemon = JSON.parse(await readFile(process.argv[2], 'utf8'));
  const legitimateHyphens = /Ho-Oh|Porygon-Z|Jangmo-o|Hakamo-o|Kommo-o|Wo-Chien|Chien-Pao|Ting-Lu|Chi-Yu/g;
  for (const entry of pokemon) {
    const label = formatPokemonDisplayName(entry.name);
    assert.ok(label, `Empty display name: ${entry.name}`);
    assert.ok(!/[-_]/.test(label.replace(legitimateHyphens, '')), `Unmapped separator: ${entry.name} → ${label}`);
  }
  console.log(`Audited ${pokemon.length} Pokémon/form dropdown labels.`);
}

const tableDisplayFiles = [
  'src/components/Commons/Tables/Counter/Counter.tsx',
  'src/components/Commons/Tables/Pokemon/PokemonTable.tsx',
  'src/pages/Move/Move.tsx',
  'src/pages/Search/Types/Types.tsx',
  'src/pages/Sheets/DpsTdo/DpsTdo.tsx',
  'src/pages/Sheets/StatsRanking/StatsRanking.tsx',
  'src/pages/Tools/BattleDamage/DamageTable.tsx',
  'src/pages/Tools/CalculatePoint/CalculatePoint.tsx',
  'src/pages/Tools/RaidBattle/RaidBattle.tsx',
  'src/pages/Tools/StatsInfo/StatsInfo.tsx',
];
for (const path of tableDisplayFiles) {
  const source = await readFile(path, 'utf8');
  assert.ok(source.includes('formatPokemonDisplayName'), `${path} must use the shared Pokémon name formatter`);
}

const legacyPokemonTableExpressions = [
  "splitAndCapitalize(row.pokemonName, '-', ' ')",
  "splitAndCapitalize(row.name.replaceAll('_', '-'), '-', ' ')",
  "splitAndCapitalize(row.name, '-', ' ')",
  "splitAndCapitalize(props.formName, '-', ' ')",
  "splitAndCapitalize(props.result.currPoke?.form?.name, '-', ' ')",
  "splitAndCapitalize(props.result.objPoke.form?.name, '-', ' ')",
  "splitAndCapitalize(data.pokemon?.name.replaceAll('_', '-'), '-', ' ')",
];
const tableSources = await Promise.all(tableDisplayFiles.map((path) => readFile(path, 'utf8')));
for (const expression of legacyPokemonTableExpressions) {
  assert.ok(
    tableSources.every((source) => !source.includes(expression)),
    `Pokémon table display bypasses the shared formatter: ${expression}`
  );
}

for (const [path, expression] of [
  ['src/pages/Pokemon/Pokemon.tsx', 'formatPokemonDisplayName(selection.details.fullName || form.form?.name)'],
  ['src/components/Commons/Buttons/ButtonGroupForm.tsx', 'formatPokemonFormDisplayName(value.form.formName'],
  ['src/pages/Pokemon/components/SearchBar.tsx', 'formatPokemonDisplayName(props.data.next.name)'],
  ['src/pages/Pokemon/components/SearchBarMain.tsx', 'formatPokemonDisplayName(props.data.prev.name)'],
  ['src/components/Find/FormSelect.tsx', 'formatPokemonDisplayName(currentForm ? convertSexName'],
  ['src/pages/PVP/components/HeaderPVP.tsx', 'formatPokemonDisplayName(props.data.name)'],
  ['src/components/Commons/Selects/SelectPokemon.tsx', 'formatPokemonDisplayName(pokemon.name)'],
  ['src/components/Card/CardPokemon.tsx', 'formatPokemonDisplayName(props.value?.name)'],
  ['src/components/Info/FormChange/FormChange.tsx', 'formatPokemonDisplayName(fullName.replace'],
  ['src/pages/Trainer/TrainerLab.tsx', 'formatPokemonDisplayName(resolvedPokemon?.name ?? pokemon.name)'],
  ['src/pages/News/News.tsx', 'formatPokemonDisplayNameWithForm(reward.pokemon.pokemonId, reward.pokemon.form)'],
  ['src/pages/GameMasterUpdates/GameMasterUpdates.tsx', 'formatPokemonDisplayName(change.label)'],
  ['src/pages/PVP/Battle/Timeline/TimelineTeamEvent.tsx', 'formatPokemonDisplayName(targetName)'],
  ['src/pages/PVP/Battle/utils/battle-export.ts', 'formatBattlePokemonName(entry.pokemonName)'],
]) {
  const source = await readFile(path, 'utf8');
  assert.ok(source.includes(expression), `${path} must preserve the canonical Pokémon name`);
}
console.log('Pokémon display-name regression tests passed.');
