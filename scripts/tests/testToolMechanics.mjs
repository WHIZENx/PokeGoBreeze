#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  encounterProbabilityPercent,
  encounterTimeSeconds,
} from '../../src/pages/Tools/CatchChance/catch-chance-display.ts';
import { pokemonGoAppraisalStars } from '../../src/pages/Tools/FindTable/appraisal.ts';
import { filterBattleModifierMoves } from '../../src/components/Commons/Selects/move-availability.ts';
import {
  availableRaidTiers,
  normalizeRaidSelection,
  normalizeRaidTier,
  raidTierMenuItems,
  SUPER_MEGA_RAID_PROFILE,
} from '../../src/utils/battle/raid-tier.ts';
import {
  displayPokemonGoStat,
  displayPokemonGoStatDifference,
} from '../../src/pages/Tools/CalculateStats/calculate-stats-display.ts';
import { formatPokemonDisplayNameWithForm } from '../../src/utils/pokemon/pokemon-display-name.ts';
import { pokemonGoBattleHp, pokemonGoStatProduct } from '../../src/utils/battle/pokemon-go-stats.ts';
import { includeGameMasterSpecialMoves } from '../../src/pages/PVP/pvp-move-options.ts';
import { isStatsRankingNavigationDisabled } from '../../src/components/Commons/Progress/stat-bar-navigation.ts';

const ivsWithTotal = (total) => ({
  atk: Math.min(total, 15),
  def: Math.min(Math.max(total - 15, 0), 15),
  sta: Math.max(total - 30, 0),
});
const expectedRanges = [
  [0, 22, 0],
  [23, 29, 1],
  [30, 36, 2],
  [37, 44, 3],
  [45, 45, 4],
];

for (const [minimum, maximum, stars] of expectedRanges) {
  for (let total = minimum; total <= maximum; total += 1) {
    assert.equal(pokemonGoAppraisalStars(ivsWithTotal(total)), stars, `IV total ${total} appraisal mismatch`);
  }
}

assert.equal(encounterProbabilityPercent(0.15, 0.2, false), 15);
assert.equal(encounterProbabilityPercent(0.15, 0.2, true), 20);
assert.equal(encounterProbabilityPercent(0.15, 0, true), 0);
assert.equal(encounterProbabilityPercent(0.15, undefined, true), 15);
assert.equal(encounterTimeSeconds(29), 29);
assert.equal(encounterTimeSeconds(1), 1);

const modifierMoves = [
  { name: 'TACKLE', moveType: 0 },
  { name: 'FRUSTRATION', moveType: 1 },
  { name: 'RETURN', moveType: 2 },
];
assert.deepEqual(
  filterBattleModifierMoves(modifierMoves, 1).map(({ name }) => name),
  ['TACKLE']
);

assert.deepEqual(availableRaidTiers(1), [1, 3, 5, 2, 4]);
assert.deepEqual(availableRaidTiers(4), [4]);
assert.deepEqual(availableRaidTiers(4, 1), [6]);
assert.deepEqual(availableRaidTiers(5, 1), [6]);
assert.equal(normalizeRaidTier(1, 4), 4);
assert.equal(normalizeRaidTier(5, 5, 1), 6);
const megaRaidMenuItems = raidTierMenuItems(4, 0, new Set(['RAID_LEVEL_4_MEGA_ENHANCED']));
assert.deepEqual(
  megaRaidMenuItems.filter(({ tier }) => tier === 4).map(({ label }) => label),
  ['Mega Raid (Tier 4)']
);
assert.equal(
  megaRaidMenuItems.find(({ label }) => label === 'Super Mega Raid (Tier 7)')?.value,
  'RAID_LEVEL_4_MEGA_ENHANCED'
);
assert.deepEqual(SUPER_MEGA_RAID_PROFILE, { tier: 7, level: 40, cpm: 0.79, hp: 25_000, timer: 300 });
assert.equal(megaRaidMenuItems.find(({ value }) => value === 'RAID_LEVEL_4_MEGA_ENHANCED')?.tier, 7);
assert.equal(
  normalizeRaidSelection(7, 'RAID_LEVEL_4_MEGA_ENHANCED', 4, 0, new Set(['RAID_LEVEL_4_MEGA_ENHANCED']))?.value,
  'RAID_LEVEL_4_MEGA_ENHANCED'
);
assert.equal(displayPokemonGoStat(118.99), 118);
assert.equal(displayPokemonGoStat(128), 128);
assert.equal(displayPokemonGoStat(undefined), '-');
assert.equal(displayPokemonGoStatDifference(115.08, 19.18, 'increase'), 20);
assert.equal(displayPokemonGoStatDifference(80.2, 8.91, 'decrease'), 9);
assert.equal(displayPokemonGoStatDifference(undefined, undefined, 'increase'), 0);
assert.equal(formatPokemonDisplayNameWithForm('BULBASAUR', 'NORMAL'), 'Bulbasaur');
assert.equal(formatPokemonDisplayNameWithForm('DUDUNSPARCE', 'ORDINARY'), 'Dudunsparce');
assert.equal(formatPokemonDisplayNameWithForm('SLOWBRO', 'GALARIAN'), 'Slowbro Galarian');
assert.equal(formatPokemonDisplayNameWithForm('MEOWSTIC_FEMALE', 'FEMALE'), 'Meowstic Female');
assert.equal(formatPokemonDisplayNameWithForm('HO_OH', 'SHADOW'), 'Ho-Oh Shadow');
assert.equal(formatPokemonDisplayNameWithForm('FLABEBE_BLUE', 'BLUE'), 'Flabébé Blue');
assert.equal(formatPokemonDisplayNameWithForm('GREATTUSK', 'NORMAL'), 'Great Tusk');
assert.equal(pokemonGoBattleHp(132.99), 132);
assert.equal(pokemonGoBattleHp(9.99), 10);
assert.equal(pokemonGoStatProduct(118.05, 121.95, 132.99), 118.05 * 121.95 * 132);
assert.deepEqual(
  filterBattleModifierMoves(modifierMoves, 2).map(({ name }) => name),
  ['TACKLE', 'FRUSTRATION']
);
assert.deepEqual(
  filterBattleModifierMoves(modifierMoves, 3).map(({ name }) => name),
  ['TACKLE', 'RETURN']
);
assert.deepEqual(includeGameMasterSpecialMoves([{ moveId: 'OUTRAGE_PLUS', uses: 12 }], ['OUTRAGE+']), [
  { moveId: 'OUTRAGE_PLUS', uses: 12 },
]);
assert.deepEqual(includeGameMasterSpecialMoves([], ['OUTRAGE+']), [{ moveId: 'OUTRAGE+', uses: 0 }]);
assert.equal(isStatsRankingNavigationDisabled(false, 1, true), false);
assert.equal(isStatsRankingNavigationDisabled(false, '1', true), false);
assert.equal(isStatsRankingNavigationDisabled(false, 'Unavailable', true), true);
assert.equal(isStatsRankingNavigationDisabled(false, ' unavailable ', true), true);
assert.equal(isStatsRankingNavigationDisabled(false, undefined, true), true);
assert.equal(isStatsRankingNavigationDisabled(false, 1, false), true);
assert.equal(isStatsRankingNavigationDisabled(true, 1, true), true);

const [
  dpsTdoSource,
  moveSource,
  searchMovesSource,
  pokemonSource,
  counterSource,
  pokemonFormSource,
  genderSource,
  utilsSource,
  trainerMoveSelectSource,
  selectCardMoveSource,
  cardMoveSmallSource,
  alertReleasedSource,
  findTableSource,
  findTableStyles,
  catchChanceSource,
  catchChanceStyles,
  damageTableSource,
  damageStyles,
  dynamicCpInput,
  calculateStatsSource,
  searchBattleSource,
  statsInfoSource,
  statsDamageSource,
] = await Promise.all([
  readFile(new URL('../../src/pages/Sheets/DpsTdo/DpsTdo.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Move/Move.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Search/Moves/SearchMoves.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Pokemon/Pokemon.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Commons/Tables/Counter/Counter.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Info/Form/Form.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Info/Gender.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/utils/helpers/utils.ts', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Trainer/TrainerMoveSelect.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Commons/Selects/SelectCardMove.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Card/CardMoveSmall.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Pokemon/components/AlertReleased.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/FindTable/FindTable.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/FindTable/FindTable.scss', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/CatchChance/CatchChance.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/CatchChance/CatchChance.scss', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/BattleDamage/DamageTable.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/BattleDamage/Damage.scss', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Commons/Inputs/DynamicInputCP.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/CalculateStats/CalculateStats.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/SearchBattle/SearchBattle.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/StatsInfo/StatsInfo.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/Tools/BattleDamage/StatsDamageTable.tsx', import.meta.url), 'utf8'),
]);

const responsiveCpWidth = /tw-w-full sm:tw-w-1\/2 sm:tw-min-w-form/;
assert.match(dynamicCpInput, responsiveCpWidth, 'CP autocomplete must fit its column on narrow screens.');
for (const source of [calculateStatsSource, searchBattleSource, statsInfoSource]) {
  assert.match(source, responsiveCpWidth, 'The CP input column must fit the viewport on narrow screens.');
  assert.doesNotMatch(source, /<DynamicInputCP[^>]*\bminWidth=/);
}
for (const source of [calculateStatsSource, statsDamageSource]) {
  assert.match(source, /tw-w-full sm:tw-w-3\/5 sm:tw-min-w-content/, 'Level controls must fit narrow screens.');
}
assert.match(
  catchChanceSource,
  /tw-relative tw-w-full tw-min-w-0 !tw-p-0 md:tw-w-1\/2[\s\S]*?tw-min-w-0 tw-max-w-full[\s\S]*?<SelectBadge/,
  'The badge picker and calculator must fit inside the Catch Chance column.'
);
assert.match(dpsTdoSource, /max=\{maxTrainerFriendshipLevel\(\)\}/);
assert.match(moveSource, /PVE Power \/ Second/);
assert.match(moveSource, /Scaled PVE Power/);
assert.match(moveSource, /className="tw-inline-flex tw-items-center tw-gap-2"/);
assert.match(
  moveSource,
  /<table className="bonus-combat-table tw-w-full">/,
  'Bonus Combat details must fill the available accordion width.'
);
assert.doesNotMatch(searchMovesSource, /name: 'PvE DPS'/);
assert.match(searchMovesSource, /name: 'PvE Power \/ Second'/);
assert.doesNotMatch(pokemonSource, /details\.statsGO\.def \* getDmgMultiplyBonus/);
assert.match(counterSource, /pokemonType: targetPokemonType/);
assert.match(counterSource, /props\.pokemonType \?\? props\.pokemonData\?\.pokemonType/);
assert.match(pokemonFormSource, /pokemonType=\{selectedPokemonType\}/);
assert.match(pokemonFormSource, /const moveRanking = findPokemonDetailMoveRanking/);
assert.match(
  pokemonFormSource,
  /pokemonGoForm \?\? searchingMainDetails\?\.form \?\? searchingMainForm\?\.form\?\.formName/
);
assert.match(pokemonFormSource, /primary: pokeApiSprites \?\? selectedSprites/);
assert.match(pokemonFormSource, /fallback: pokeApiSprites \? selectedSprites : undefined/);
assert.match(genderSource, /useImageSourceSequence\(defaultSpriteCandidates\)/);
assert.match(genderSource, /onError=\{advanceDefaultSprite\}/);
assert.match(genderSource, /tw-object-contain/);
assert.match(utilsSource, /replace\(\/_PLUS\$\/, '\+'\)/);
assert.match(trainerMoveSelectSource, /index === 2 \? 'Mega Attack'/);
assert.match(trainerMoveSelectSource, /pokemon\.specialMoves/);
assert.match(selectCardMoveSource, /isScrollable/);
assert.match(selectCardMoveSource, /tw-min-w-0 tw-max-w-full/);
assert.match(cardMoveSmallSource, /tw-overflow-x-auto/);
assert.match(
  pokemonFormSource,
  /moveData=\{moveRanking\?\.moves \?\? \(isCurrentPokemonLoaded \? unavailablePokemonMoves/
);
assert.match(pokemonFormSource, /<Counter[\s\S]*pokemonData=\{searchingMainDetails\}/);
assert.doesNotMatch(pokemonFormSource, /pokemonData=\{moveRanking \?/);
assert.doesNotMatch(pokemonFormSource, /isLoading=\{!props\.isLoadedForms \|\| !moveRanking\}/);
assert.match(counterSource, /if \(!hasValidCounterTarget\)[\s\S]*setShowFrame\(false\)/);
assert.doesNotMatch(counterSource, /if \(!hasValidCounterTarget\)[\s\S]{0,200}setCounterList\(\[\]\)/);
assert.match(counterSource, /toFloatWithPadding\(row\.dps, 2\).*DPS/s);
assert.match(counterSource, /tw-text-foreground-secondary/);
assert.match(alertReleasedSource, /props\.releasedGO === false/);
assert.doesNotMatch(alertReleasedSource, /useSearch/);
assert.match(pokemonSource, /setReleasedAlert\(\{/);
assert.match(findTableSource, /cells:\s*\{[\s\S]*color: 'inherit'/);
assert.match(findTableSource, /className="find-iv-result-table"/);
assert.match(
  findTableStyles,
  /\.find-iv-result-table \.rdt-v7-compat > div,\s*\.find-iv-result-table \.rdt_Table\s*\{[\s\S]*--rdt-color-highlight: #dbeafe !important;[\s\S]*--rdt-color-highlight-text: var\(--text-constant\) !important;/
);
assert.equal(
  catchChanceSource.match(/data-testid="catch-chance-results"/g)?.length,
  2,
  'Standard and advanced Catch Chance results must render inside the calculator column.'
);
assert.ok(
  catchChanceSource.indexOf('data-testid="catch-chance-results"') < catchChanceSource.indexOf('<h1>FLEE</h1>'),
  'The standard Catch Chance matrix must appear before secondary encounter details.'
);
assert.doesNotMatch(
  catchChanceSource,
  /<hr \/>[\s\S]*data-testid="catch-chance-results"/,
  'Catch Chance results must not return to the page-bottom section below the Pokémon card.'
);
assert.match(
  catchChanceStyles,
  /\.table-catch-chance-compact tbody td,[\s\S]*tw-text-base/,
  'The relocated Catch Chance matrix must use compact design-system typography in the calculator column.'
);
assert.match(
  damageTableSource,
  /className="table-info table-result tw-w-full"/,
  'Battle Result must use the full width of its available result column.'
);
assert.match(
  damageStyles,
  /@media \(width >= 640px\)[\s\S]*\.table-result td:first-child[\s\S]*tw-whitespace-nowrap/,
  'Battle Result labels must remain on one line when the viewport can support the full table.'
);

console.log(
  'Tool mechanics regression passed: appraisal IV bands, encounter values, modifier moves, Raid tiers, integer stats, PvP stat products, move-rate labels, Friendship levels, Shadow counters, and Battle League labels are correct.'
);
