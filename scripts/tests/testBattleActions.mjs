#!/usr/bin/env node

import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const [
  battlePage,
  battleExport,
  battleSelect,
  battlePokemonImage,
  timeline,
  timelineFit,
  timelineVertical,
  timelineTeamEvent,
  pvpStyles,
  accordionMui,
  timelineTapPause,
] = await Promise.all([
  readFile(new URL('../../src/pages/PVP/Battle/Battle.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/Battle/utils/battle-export.ts', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/Battle/Select.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/Battle/BattlePokemonImage.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/Battle/Timeline/Timeline.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/Battle/Timeline/TimelineFit.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/Battle/Timeline/TimelineVertical.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/Battle/Timeline/TimelineTeamEvent.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/PVP.scss', import.meta.url), 'utf8'),
  readFile(new URL('../../src/components/Commons/Accordions/AccordionMui.tsx', import.meta.url), 'utf8'),
  readFile(new URL('../../src/pages/PVP/Battle/Timeline/timeline-tap-pause.ts', import.meta.url), 'utf8'),
]);
const battleModel = await readFile(new URL('../../src/pages/PVP/models/battle.model.ts', import.meta.url), 'utf8');
assert.match(
  battlePage,
  /if \(sound && index !== lastSoundIndex\.current\)[\s\S]*playTimelineEntryAudio\(playerTeam[\s\S]*playTimelineEntryAudio\(opponentTeam/,
  'Play each side’s timeline audio once per event and keep scrubbing silent.'
);
assert.match(
  battlePage,
  /entry\.type === AttackType\.Charge[\s\S]*isSecondary[\s\S]*cMoveSec : pokemon\.audio\?\.cMovePri/
);
assert.match(battlePage, /const playTimelineEntryAudio[\s\S]*const currentVolume = playbackVolume\.current/);
assert.match(
  battlePage,
  /availableAudio\.playbackRate = duration;[\s\S]*availableAudio\.preservesPitch = true;[\s\S]*source\.playbackRate\.value = duration;/,
  'Both audio paths must play at the selected Timeline speed, with native pitch correction on HTML Audio.'
);
assert.match(
  battlePage,
  /const offsets = getActiveTimelineOffsets\(\);[\s\S]*const durationFactor = Math\.min\(1, \(elapsed \* duration\) \/ \(500 \* Math\.max\(1, offsets\.length\)\)\)/,
  'Both Timeline modes must apply the speed before capping progress so x0.5 can reach the end.'
);
assert.match(
  battlePage,
  /const cancelTimelinePlayback = useCallback\(\(\) => \{\s*timelinePlayback\.current\?\.abort\(\);[\s\S]*cancelAnimationFrame\(timelinePlay\.current\)[\s\S]*stopDecodedMoveAudio\(\);\s*stopHTMLMoveAudio\(\);/,
  'Interruptions must cancel pending playback and stop both audio backends.'
);
assert.match(
  battlePage,
  /await prepare\(signal\)\.catch\(\(\) => undefined\);\s*\}\s*if \(signal\.aborted\) \{\s*return;/,
  'An interrupted audio preparation must not start playback after it resolves.'
);
assert.match(battlePage, /if \(signal\.aborted \|\| unlocks\.get\(item\) !== attempt\)/);
assert.match(battlePage, /onMouseEnter=\{interruptTimelinePlayback\}/);
assert.match(battlePage, /onPlayLineMove = [^\n]+ => \{\s*interruptTimelinePlayback\(\);/);
assert.match(battlePage, /window\.removeEventListener\('pagehide', onPageHide\);[\s\S]*cancelTimelinePlayback\(\);/);

assert.match(
  battlePage,
  /label="Reset Battle"[\s\S]*onClick=\{\(\) => void battleAnimation\(\)\}/,
  'Reset Battle must run the simulator again.'
);
assert.match(
  battlePage,
  /team: playerTeam\.map\(createBattleRequest\)[\s\S]*opponentTeam: opponentTeam\.map\(createBattleRequest\)/,
  'The simulator must submit each side with its independently selected team size.'
);
assert.match(
  battlePage,
  /const maxHp = getBattleHp\(currentStats\?\.stats\?\.statSTA\)[\s\S]*startingHp: Math\.max\(1, Math\.min\(maxHp, pokemon\.startingHp \?\? maxHp\)\)[\s\S]*statStages:[\s\S]*atk: toNumber\(pokemon\.attackStage\)[\s\S]*def: toNumber\(pokemon\.defenseStage\)/,
  'Battle requests must send maximum HP separately from Starting HP and initial stat stages.'
);
assert.match(
  battlePage,
  /useRef<PokemonStatRefs\[\]>\(\[\]\)[\s\S]*benchRefs\[benchIndex\] \?\?= createPokemonStatRefs\(\)/,
  'Dynamic team members must receive stable form refs without a fixed bench-slot array.'
);
assert.match(
  battlePage,
  /setPokemonCurrBench\(playerTeam\.slice\(1\)\)[\s\S]*setPokemonObjBench\(opponentTeam\.slice\(1\)\)/,
  'Simulation must preserve unequal player and opponent bench selections.'
);
assert.match(
  battlePage,
  /useState\(-1\)[\s\S]*setTimelineCursor\(-1\)[\s\S]*crossedMarkerCount - 1[\s\S]*setTimelineCursor\(index\)[\s\S]*\.slice\(0, timelineCursor \+ 1\)/,
  'Collapsed team HP bars must follow the current timeline playhead instead of showing the final result early.'
);
assert.match(
  battlePage,
  /if \(index < 0\)[\s\S]*setActiveTeamIndexes\(\{ player: 0, opponent: 0 \}\)[\s\S]*PokemonBattleData\.setValue/,
  'Dragging before the first timeline marker must restore the pre-battle HP and active team state.'
);
assert.match(
  battlePage,
  /tw-w-16 tw-shrink-0 tw-text-right tw-text-caption tw-tabular-nums[\s\S]*\{hp\}\/\{maxHp\}/,
  'Collapsed accordion HP labels must reserve a fixed width so two- and three-digit values keep equal bars.'
);
assert.match(
  battlePage,
  /labelPrepend="Starting HP"[\s\S]*max: maxHp[\s\S]*teamIndex === 0[\s\S]*labelPrepend="Attack Stage"[\s\S]*labelPrepend="Defense Stage"/,
  'Every Pokémon must expose Starting HP while only the initial active matchup exposes starting stat stages.'
);
assert.match(
  battlePage,
  /const configuredHp = maxHp > 0[\s\S]*pokemon\.startingHp \?\? maxHp[\s\S]*latest\?\.hp \?\? configuredHp/,
  'Collapsed HP bars must preview configured Starting HP before timeline playback.'
);
assert.match(
  battlePage,
  /isTimelineTeamMemberActive[\s\S]*timelineCursor >= 0[\s\S]*activeTeamIndexes\.opponent[\s\S]*activeTeamIndexes\.player/,
  'Timeline playback must derive the active accordion independently for both battle sides.'
);
assert.match(
  battlePage,
  /timelineActiveAccordionSx[\s\S]*borderColor: active[\s\S]*var\(--primary-main\)[\s\S]*MuiAccordionSummary-root[\s\S]*backgroundColor: 'action.selected'/,
  'The active battle accordion must receive a theme-aware highlighted border and summary background.'
);
assert.match(
  battlePage,
  /borderColor: active[\s\S]*boxShadow: active[\s\S]*280ms ease-out[\s\S]*background-color 280ms ease-out[\s\S]*prefers-reduced-motion: reduce/,
  'Active Pokémon highlights must cross-fade smoothly between accordions while respecting reduced motion.'
);
assert.match(
  battlePage,
  /sxHeader: timelineActiveAccordionSx\(isOpponent, 0\)[\s\S]*sxHeader: timelineActiveAccordionSx\(isOpponent, index \+ 1\)/,
  'Lead and bench Pokémon accordions must both support timeline active highlighting.'
);
assert.match(
  battlePage,
  /const teamAccordionSummarySx[\s\S]*MuiAccordionSummary-expandIconWrapper[\s\S]*order: -1[\s\S]*marginRight: 1[\s\S]*sxSummary: teamAccordionSummarySx[\s\S]*sxSummary: teamAccordionSummarySx/,
  'Every team accordion must place its expand arrow before the Pokémon slot number.'
);
assert.match(
  battlePage,
  /pokemon\.pokemonData \? 'tw-break-words' : 'tw-whitespace-nowrap'/,
  'Empty team-slot labels must keep their number on the same line.'
);
assert.match(
  battlePage,
  /const maxPvpTeamSize = 3[\s\S]*bench\.length < maxPvpTeamSize - 1[\s\S]*label="Add Pokémon"/,
  'Dynamic teams must remain capped at the real three-Pokémon PvP party size.'
);
assert.doesNotMatch(battleSelect, /label="Random"/, 'Random must not remain inside the expanded Pokémon editor.');
assert.match(
  battleSelect,
  /useImperativeHandle\(ref, \(\) => \(\{ selectRandomPokemon \}\)\)/,
  'The Pokémon selector must expose Random to its accordion header.'
);
assert.match(
  battlePage,
  /const clearLeadMember[\s\S]*setTimelineCursor\(-1\)[\s\S]*clearDataPokemonObj\(false\)[\s\S]*clearDataPokemonCurr\(false\)[\s\S]*title="Clear Pokémon"[\s\S]*aria-label=\{`Clear \$\{sideLabel\} Pokémon \$\{teamIndex \+ 1\}`\}[\s\S]*clearLeadMember\(\)[\s\S]*title="Remove Pokémon"[\s\S]*removeBenchMember/,
  'Lead Clear and bench Remove actions must be available directly from each Pokémon accordion header.'
);
assert.match(
  battlePage,
  /renderHeaderActions[\s\S]*tw-w-16 tw-shrink-0/,
  'Every Pokémon header must reserve the same action width so collapsed HP bars remain aligned.'
);
assert.match(
  battlePage,
  /keepMounted: true[\s\S]*headerActions: renderHeaderActions\(0, lead\)[\s\S]*keepMounted: true[\s\S]*headerActions: renderHeaderActions\(index \+ 1, pokemon, index\)/,
  'Team editors must keep their selectors mounted so header Random works while an accordion is collapsed.'
);
assert.match(
  accordionMui,
  /const AccordionHeader[\s\S]*<AccordionSummary[\s\S]*AccordionHeaderActions[\s\S]*item\.headerActions[\s\S]*item\.keepMounted \|\| storeAccordions\[index\]/,
  'Accordion header actions must remain outside the summary button and support opt-in mounted content.'
);
assert.match(
  battleSelect,
  /availablePokemon\[Math\.floor\(Math\.random\(\) \* availablePokemon\.length\)\][\s\S]*selectPokemon\(value\)/,
  'Random must select a valid Pokémon through the standard selection flow.'
);
assert.match(
  battleSelect,
  /<SelectCardPokemon[\s\S]*value=\{formatPokemonDisplayName\(pokemon\?\.name\)\}/,
  'The Pokémon input must stay synchronized with Random selection state.'
);
assert.match(
  battleSelect,
  /const storedPokemon = props\.pokemonBattle\.pokemonData;[\s\S]*setPokemon\(selectedPokemon\);[\s\S]*setFMove\(props\.pokemonBattle\.fMove\);[\s\S]*setCMovePri\(props\.pokemonBattle\.cMovePri\);[\s\S]*setCMoveSec\(props\.pokemonBattle\.cMoveSec\);/,
  'Reopened Pokémon accordions must restore the selected Pokémon and moves from parent state.'
);
assert.match(
  battlePage,
  /label="Clear Battle"[\s\S]*clearBattleResult\(\);[\s\S]*focusBattleTimeline\(\);/,
  'Clear Battle must clear the generated timeline and return focus to it.'
);
assert.match(
  battlePage,
  /label="Download Report"[\s\S]*onClick=\{\(\) => void exportBattle\(\)\}/,
  'Download Report must generate the battle report.'
);
const replayLinkBuilder = battlePage.slice(
  battlePage.indexOf('const getTimelineReplayLink ='),
  battlePage.indexOf('const getShareTimelineUrl =')
);
const shareTimeline = battlePage.slice(
  battlePage.indexOf('const getShareTimelineUrl ='),
  battlePage.indexOf('const hydrateSeedPokemon =')
);
const exportBattle = battlePage.slice(
  battlePage.indexOf('const exportBattle ='),
  battlePage.indexOf('const clearData =')
);
assert.match(
  replayLinkBuilder,
  /encodeBattleTimelineSeed\(timelineState\)[\s\S]*url\.searchParams\.set\('seed', seed\)/,
  'The replay URL must preserve the timeline state in its seed.'
);
assert.match(exportBattle, /replayUrl: getTimelineReplayLink\(\)\?\.url/, 'Export must embed the seed URL directly.');
assert.doesNotMatch(
  replayLinkBuilder + exportBattle,
  /createReplayLink|getShareTimelineUrl/,
  'Exporting must never request a stored replay link.'
);
assert.match(
  shareTimeline,
  /APIService\.createReplayLink\(seed\)[\s\S]*new URL\(`\/r\/\$\{data\.data\.id\}`[\s\S]*\.catch\([\s\S]*return url;[\s\S]*const replay = getTimelineReplayLink\(\);[\s\S]*getShareTimelineUrl\(replay\)/,
  'Share Replay must request a short replay link and fall back to the same seed URL on failure.'
);
assert.equal(battlePage.match(/label="Share Replay"/g)?.length, 1, 'The timeline must have one replay sharing action.');
assert.doesNotMatch(battlePage, /label="Copy Full Replay Link"|const copyFullReplayLink =/);
assert.match(
  battlePage,
  /if \(signal\.aborted\) \{\s*return;\s*\}\s*setBattleReplay\(battle \? \{ battle, randomSeed \} : undefined\)/,
  'The replay must use the teams, strategies, and random seed of the completed simulation.'
);
assert.match(
  battlePage,
  /label="Reset Timeline"[\s\S]*resetTimeline\(\);[\s\S]*focusBattleTimeline\(\);/,
  'The playback reset must be clearly distinguished and return focus to the timeline.'
);
assert.match(
  battlePage,
  /inputLabel="Speed"[\s\S]*tw-mt-4 tw-flex tw-flex-wrap tw-justify-center tw-gap-2 tw-pb-2[\s\S]*label=\{playState \? 'Stop' : 'Play'\}/,
  'Timeline playback buttons must keep consistent spacing below wrapped controls at every breakpoint.'
);
assert.match(
  battlePage,
  /md:!tw-grid md:tw-grid-cols-2[\s\S]*tw-order-1[\s\S]*tw-order-4[\s\S]*md:tw-col-span-2[\s\S]*tw-order-2[\s\S]*renderBattleControls\(\)/,
  'Battle layouts must keep both team builders side by side and give controls and results their own full-width rows.'
);
assert.match(
  battlePage,
  /const renderTeam = \(isOpponent: boolean\)[\s\S]*<AccordionMui[\s\S]*defaultValue=\{decodedSeed \? undefined : 0\}[\s\S]*expandedSlot === index \+ 1[\s\S]*\.\.\.bench\.map/,
  'Each side must group its lead and bench into one exclusive accordion so only one Pokémon editor is expanded at a time.'
);
assert.match(
  battlePage,
  /setLeadExpanded\(\{ player: false, opponent: false \}\)[\s\S]*setPokemonCurrBenchExpanded\(playerBenchExpanded\.map\(\(\) => false\)\)[\s\S]*resetItemOnChange=\{isNotEmpty\(pokemonCurr\.timeline\)/,
  'A completed simulation must collapse team editors so the user lands on compact team summaries and the battle result.'
);
assert.match(
  battlePage,
  /aria-label="Simulation controls"[\s\S]*renderStrategyButton\('Player Strategy'[\s\S]*renderStrategyButton\('Opponent Strategy'[\s\S]*label="Battle Simulator"/,
  'Strategy and simulation actions must form a dedicated control row before the battle result.'
);
assert.match(
  battlePage,
  /focusBattleTimeline[\s\S]*focus\(\{ preventScroll: true \}\)[\s\S]*scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/,
  'Battle actions must smoothly align the timeline anchor to the top and move keyboard focus to it.'
);
assert.match(
  battlePage,
  /const onChangeTimeline[\s\S]*setOptions\(\{ \.\.\.options, timelineType: type \}\)[\s\S]*setTimeout[\s\S]*focusBattleTimeline\(\);[\s\S]*}, 100\)/,
  'Switching between Fit and Normal Timeline must focus the newly rendered timeline automatically.'
);
assert.match(
  battlePage,
  /const onChangeTimeline[\s\S]*const turn = scrub \? overlappingPosFromOffsets\(scrub\.offsets, scrub\.position\) - 1 : lastTimelineIndex\.current;[\s\S]*newOffsets\[turn\][\s\S]*checkOverlap\(newOffsets, position, false, true\)/,
  'Switching layouts must retain the same turn and HP, even when the playhead has a fractional position.'
);
assert.match(
  battlePage,
  /setPokemonObjBenchExpanded\(opponentBenchExpanded\.map\(\(\) => false\)\);[\s\S]*focusBattleTimeline\(\);/,
  'Battle Simulator and Reset Battle must focus the rendered timeline after a successful simulation.'
);
assert.match(
  battlePage,
  /renderStrategyButton\('Player Strategy', 'playerStrategy',[\s\S]*renderStrategyButton\('Opponent Strategy', 'opponentStrategy',[\s\S]*label="Battle Simulator"/,
  'Compact strategy buttons must stay grouped with the battle simulation actions instead of timeline playback controls.'
);
assert.match(
  battlePage,
  /const strategySummary[\s\S]*Shield always[\s\S]*After faint:[\s\S]*scripted action[\s\S]*aria-haspopup="dialog"/,
  'Each strategy button must summarize the active decisions before opening its editor.'
);
assert.match(
  battlePage,
  /<DialogMui[\s\S]*open=\{strategyDialog !== undefined\}[\s\S]*width="md"[\s\S]*renderStrategy\([\s\S]*actions=\{\[\{ label: 'Done', isClose: true \}\]\}/,
  'Strategy options must open in one responsive dialog and retain the existing editor controls.'
);
assert.match(
  battlePage,
  /inputLabel="Shield"[\s\S]*inputLabel="Charged Attack"[\s\S]*inputLabel="Voluntary Switch"[\s\S]*inputLabel="Forced Switch"[\s\S]*label="Add Action"/,
  'The simulator must expose shield, charged, voluntary/forced switch, and manual action strategies.'
);
assert.match(
  battlePage,
  /const teamOrderOptions = \(teamSize:[\s\S]*const canSwitch = teamSize > 1[\s\S]*canSwitch && strategy\.forcedSwitch === 'ordered'[\s\S]*menuItems=\{orderOptions\}/,
  'Team Order must derive its permutations from the current team size and stay hidden for a one-Pokémon team.'
);
assert.match(
  battlePage,
  /strategyForTeam\(playerStrategy, playerTeam\.length\)[\s\S]*strategyForTeam\(opponentStrategy, opponentTeam\.length\)/,
  'Battle requests must remove stale switch actions and indexes when a team becomes smaller.'
);
assert.match(
  battlePage,
  /<DismissibleAlert[\s\S]*resetKey=\{selectedLeagueId\}[\s\S]*aria-label="Battle rule details"[\s\S]*<SpeedIcon[\s\S]*<GroupsIcon[\s\S]*<ContentCopyIcon[\s\S]*<AutoAwesomeIcon[\s\S]*<ScheduleIcon[\s\S]*<CategoryIcon[\s\S]*renderRulePokemonList\(ruleConditions\?\.whiteList \?\? \[\]\)[\s\S]*renderRulePokemonList\(ruleConditions\?\.banned \?\? \[\]\)/,
  'Every selected Battle rule must expose dismissible details for its supported restrictions.'
);
assert.match(
  battlePage,
  /const renderRulePokemonList[\s\S]*?<PokemonTableIcon[\s\S]*?<span>\{item\.name[\s\S]*?item\.form\.toLowerCase\(\) !== 'normal' && \(\s*<LabelBadge>/,
  'Allowed and banned Pokémon must render an icon before each Pokémon name.'
);
assert.match(
  battlePage,
  /aria-label="Allowed Pokémon"[\s\S]*renderRulePokemonList\(ruleConditions\?\.whiteList \?\? \[\]\)[\s\S]*aria-label="Banned Pokémon"[\s\S]*renderRulePokemonList\(ruleConditions\?\.banned \?\? \[\]\)/,
  'Allowed and banned status icons must stay aligned with their wrapping Pokémon lists.'
);
assert.match(
  battlePage,
  /label="Farm until energy"[\s\S]*farmEnergy:[\s\S]*Move 1 · 25%[\s\S]*Move 2 · 25%/,
  'Farm thresholds and undercharge strength must remain configurable.'
);
assert.match(
  battlePage,
  /leagueId: selectedLeagueId,[\s\S]*playerStrategy,[\s\S]*opponentStrategy,/,
  'Battle requests must include league identity and both server-side strategy definitions.'
);
const simulationNotice = battlePage.match(/const warningCodes = [\s\S]+?(?=\s+focusBattleTimeline\(\);)/)?.[0] ?? '';
assert.match(simulationNotice, /meta\.warnings\?\.map\(\(\{ code \}\) => code\)/);
assert.match(simulationNotice, /\['Battle simulated\.'\]/);
assert.match(simulationNotice, /warningCodes\.delete\('duplicate_pvp_species'\)[\s\S]*duplicate species/);
assert.match(simulationNotice, /if \(warningCodes\.size\)[\s\S]*available in the Game Master/);
assert.match(simulationNotice, /showSnackbar\(summary\.join\(' '\), summary\.length > 1 \? 'info' : 'success'\)/);
assert.doesNotMatch(simulationNotice, /\.message/, 'Use one brief notice instead of repeating raw API warnings.');
assert.match(
  battlePage,
  /timelineType === TimelineType\.Fit \? 'tw-mt-4' : ''[\s\S]*label="Show Tap Move"/,
  'Fit Timeline controls must retain clear spacing below the timeline visualization.'
);
assert.match(
  battlePage,
  /const updateCurrentTimelineState = \(\) => \{[\s\S]*setTimelineCursor\(index\)[\s\S]*setActiveTeamIndexes[\s\S]*setPlayTimeline[\s\S]*startTransition\(updateCurrentTimelineState\)/,
  'Timeline playback UI updates must remain non-blocking so the play line can animate smoothly.'
);
assert.match(
  battlePage,
  /scheduleTimelineScrub\(elem, x, offsets\)[\s\S]*const updateTimeline = \(index: number, sound = false, immediate = false\)[\s\S]*if \(immediate\)[\s\S]*updateCurrentTimelineState\(\)[\s\S]*startTransition\(updateCurrentTimelineState\)/,
  'Mouse and touch scrubbing must update HP immediately while animated playback keeps non-blocking transitions.'
);
assert.match(
  battlePage,
  /const scheduleTimelineScrub[\s\S]*requestAnimationFrame\(\(timestamp\)[\s\S]*pending\.elem\.style\.transform[\s\S]*timestamp - lastTimelineScrubStateAt\.current >= 64[\s\S]*checkOverlap\(pending\.offsets, pending\.position\)[\s\S]*setTimeout[\s\S]*checkOverlap\(latest\.offsets, latest\.position, false, true\)[\s\S]*80/,
  'Timeline scrubbing must keep the play line at animation-frame speed while throttling full battle-state renders and settling on the exact final state.'
);
for (const timelineSource of [timeline, timelineFit]) {
  assert.match(timelineSource, /getTimelineColumnWidths\(pokemonCurr\.timeline, pokemonObj\.timeline\)/);
  assert.match(
    timelineSource,
    /data-timeline-turn-anchor=/,
    'Every turn needs a centered anchor independent of the action shown.'
  );
  assert.match(timelineSource, /onTouchMove=\{\(e\) => move/);
  assert.doesNotMatch(
    timelineSource,
    /onMouseOver=/,
    'Timeline scrubbing must not duplicate bubbling mouse-move work with mouseover handlers.'
  );
}
assert.match(
  battlePage,
  /const end = offsets\.at\(-1\) \?\? 0;[\s\S]*Math\.min\(end, xCurrent \+ durationFactor \* end\);[\s\S]*checkOverlap\(offsets, position, true, position === end\);[\s\S]*if \(position === end\) \{\s*stopTimeline\(\)/,
  'Playback must apply the final HP and stop at the final turn center in both modes.'
);
assert.match(
  pvpStyles,
  /\.play-line \{[\s\S]*tw-will-change-transform/,
  'The timeline play line must keep its transform on a compositor-friendly layer.'
);
assert.match(
  battlePage,
  /const timelineVerticalContent = useMemo\([\s\S]*TimelineVertical[\s\S]*children: timelineVerticalContent/,
  'Timeline playback must reuse the unchanged Vertical Timeline instead of rebuilding every event row per marker.'
);
for (const leagueId of ['DEFAULT_LITTLE', 'DEFAULT_GREAT', 'DEFAULT_ULTRA', 'DEFAULT_MASTER']) {
  assert.match(battlePage, new RegExp(leagueId), `The battle page must map the ${leagueId} standard league.`);
}
assert.match(
  timeline,
  /data-timeline-lane="switch"[\s\S]*<TimelineTeamEvent/,
  'Team Switch and Faint events must render in a dedicated timeline lane.'
);
assert.match(
  timeline,
  /className="tw-relative tw-pb-10"/,
  'Normal Timeline must reserve vertical space for overflowing event badges instead of requiring Y scrolling.'
);
assert.match(
  pvpStyles,
  /\.battle-bar \.battle-bar-container \{[\s\S]*tw-isolate tw-overflow-x-auto tw-overflow-y-hidden/,
  'Normal Timeline must keep horizontal scrolling without exposing a vertical scrollbar.'
);
assert.match(
  pvpStyles,
  /\.ranking-container \{[\s\S]*tw-isolate[\s\S]*tw-overflow-y-auto/,
  'PvP ranking sticky headers must remain in their scroll stacking context.'
);
assert.match(
  pvpStyles,
  /\.fit-timeline \{[\s\S]*tw-isolate/,
  'Fit Timeline event badges must not escape their timeline stacking context.'
);
for (const content of [timeline, timelineFit]) {
  assert.match(
    content,
    /value\.type === AttackType\.Switch[\s\S]*className="wait-attack"/,
    'The move-marker lane must retain an empty timing anchor for Switch events.'
  );
}
assert.match(
  timelineTapPause,
  /AttackType\.Spin[\s\S]*AttackType\.Prepare[\s\S]*AttackType\.Charge[\s\S]*AttackType\.Block[\s\S]*AttackType\.New[\s\S]*!entry\.isTap/,
  'Tap pause groups must cover the complete Charged Attack sequence without hiding a real Fast Attack tap.'
);
for (const content of [timeline, timelineFit]) {
  assert.match(
    content,
    /getTimelineTapPauseGroups[\s\S]*data-timeline-tap-pause="charged-attack"[\s\S]*Charged Attack pause/,
    'Normal and Fit timelines must explain Charged Attack gaps in the Tap lane.'
  );
}
assert.match(
  timelineTeamEvent,
  /data-timeline-event=\{isSwitch \? 'switch' : 'faint'\}[\s\S]*ArrowRightAltIcon[\s\S]*renderPokemonIcon\(target\)/,
  'Switch events must show the source and target Pokémon icons, while Faint events remain identifiable.'
);
assert.match(timelineTeamEvent, /<PokemonTableIcon/, 'Timeline team events must use the shared Pokémon icons.');
assert.match(
  timelineVertical,
  /<PokemonTableIcon[\s\S]*renderActionLabel[\s\S]*<TimelineTeamEvent/,
  'Vertical timeline move badges must identify the active Pokémon and preserve switch icon events.'
);
assert.doesNotMatch(
  timelineVertical,
  /Switch to \{splitAndCapitalize/,
  'Vertical timeline switches must use Pokémon icons instead of a text-only target name.'
);
assert.match(
  timelineVertical,
  /resultClasses =[\s\S]*tw-h-12[\s\S]*tw-justify-center/,
  'Vertical timeline WIN, LOSE, and TIE results must share the same fixed alignment and height.'
);
assert.doesNotMatch(
  timelineVertical,
  /AttackType\.Charge[\s\S]*value\.type === AttackType\.Block \?[\s\S]*wait-attack-container/,
  'A Charged Attack response turn must not render an extra Wait row that offsets WIN and LOSE.'
);
assert.match(
  timelineVertical,
  /turnRowClasses[\s\S]*tw-min-h-24[\s\S]*tw-border-t[\s\S]*tw-border-\[var\(--custom-table-background-sub-head-border\)\][\s\S]*data-timeline-turn/,
  'Every vertical timeline turn must use one equal-height row with a full-width divider.'
);
assert.match(
  timelineVertical,
  /timelineLength = Math\.max\([\s\S]*tw-grid tw-grid-cols-2[\s\S]*Array\.from\(\{ length: timelineLength \}[\s\S]*renderTimelineEntry\([\s\S]*pokemonCurr\.timeline\.at\(index\)[\s\S]*renderTimelineEntry\([\s\S]*pokemonObj\.timeline\.at\(index\)/,
  'Both sides of each vertical timeline turn must share one CSS grid row so variable badge heights cannot offset later dividers.'
);
assert.match(
  timelineVertical,
  /AttackType\.Block[\s\S]*renderPokemonIcon[\s\S]*AttackType\.Fast[\s\S]*renderActionLabel[\s\S]*AttackType\.Charge[\s\S]*renderActionLabel/,
  'Shield, Fast Attack, and Charged Attack badges must identify their active Pokémon.'
);
assert.match(
  timelineVertical,
  /renderTapBadge[\s\S]*!end && value\.isTap && renderTapBadge\(\)[\s\S]*end && value\.isTap && renderTapBadge\(\)/,
  'Tap badges must occupy their own inline space before player actions and after opponent actions.'
);
assert.doesNotMatch(
  timelineVertical,
  /MuiBadge-badge/,
  'Vertical timeline Tap badges must not overlay action content.'
);
assert.match(
  timelineTeamEvent,
  /faintedIndex[\s\S]*AttackType\.Dead[\s\S]*<CloseIcon/,
  'Fainted Pokémon must be marked with a red close icon in the shared team-event lane.'
);
assert.match(
  timelineTeamEvent,
  /entry\.type === AttackType\.Switch \|\| entry\.switchedFromIndex !== undefined/,
  'Zero-turn post-Charged switches must remain visible in the dedicated team-event lane.'
);
assert.match(
  timelineFit,
  /value\.switchedFromIndex !== undefined[\s\S]*<TimelineTeamEvent/,
  'Fit Timeline must render zero-turn switches without replacing the incoming Pokémon action.'
);
assert.match(
  timelineFit,
  /const teamEvents = poke\.timeline\.reduce[\s\S]*event\.turn === turn[\s\S]*faintedIndex: faintEntry\?\.faintedIndex \?\? faintEntry\?\.activeIndex[\s\S]*data-timeline-event-lane="switch"[\s\S]*renderTeamEventLane\(\)/,
  'Fit Timeline must merge same-turn Faint and Switch markers into one shared team-event lane.'
);
assert.match(
  timelineFit,
  /minimumTeamEventGapPercent = 12[\s\S]*lastPositionByRow\.findIndex[\s\S]*teamEventRowCount[\s\S]*tw-z-30[\s\S]*data-timeline-event-divider=\{entry\.type === AttackType\.Switch \? 'switch' : 'faint'\}[\s\S]*!tw-z-40[\s\S]*data-timeline-event-row=\{row\}[\s\S]*<TimelineTeamEvent/,
  'Every Fit Timeline switch or faint must draw a turn-aligned divider behind its Pokémon event badge.'
);
assert.match(
  timeline,
  /value\.type === AttackType\.Wait[\s\S]*data-timeline-wait-marker="true"[\s\S]*value\.type === AttackType\.New/,
  'Normal Timeline must show a subtle marker for Fast Move wait turns without marking Charged Attack sequence padding.'
);
assert.match(
  timelineFit,
  /value\.type === AttackType\.Wait[\s\S]*data-timeline-wait-marker="true"[\s\S]*value\.type === AttackType\.New/,
  'Fit Timeline must show a subtle marker for Fast Move wait turns without marking Charged Attack sequence padding.'
);
assert.match(
  timeline,
  /tw-relative tw-flex tw-shrink-0 tw-items-center tw-justify-center[\s\S]*value\.type === AttackType\.Block[\s\S]*value\.type === AttackType\.Fast/,
  'Normal Timeline must center different-sized action markers within their shared turn columns.'
);
assert.match(
  timelineFit,
  /center: `\$\{position \+ width \/ 2\}%`[\s\S]*centeredMarkerStyle[\s\S]*left: centerPositions\[index\][\s\S]*translate\(-50%, -50%\)/,
  'Fit Timeline must position different-sized action markers around the center of their shared turn columns.'
);
assert.match(
  timeline,
  /minimumTeamEventGap = 96[\s\S]*timelineGap = 12[\s\S]*lastPositionByRow\.findIndex[\s\S]*teamEventRowByIndex\.set\(index, row\)[\s\S]*data-timeline-event-divider=\{teamEventType\}[\s\S]*data-timeline-event-row=\{row\}[\s\S]*<TimelineTeamEvent/,
  'Normal Timeline must stack nearby switch and faint badges while keeping dividers aligned with their move boxes.'
);
assert.match(
  timelineTeamEvent,
  /tw-relative tw-z-20 tw-inline-flex/,
  'Timeline Pokémon event badges must remain above shared turn dividers.'
);
assert.match(
  pvpStyles,
  /\.fit-timeline > \.tw-relative/,
  'Fit Timeline width must apply only to its root container so team-event icon backgrounds remain content-sized.'
);
assert.doesNotMatch(
  pvpStyles,
  /\.fit-timeline \.tw-relative/,
  'Fit Timeline must not stretch nested relative Pokémon icon containers to the timeline width.'
);
assert.match(battleExport, /export const createBattleEventRows/, 'The export must build a chronological event log.');
for (const content of ['Battle timeline', 'Battle events', 'CP ', 'Level ', 'IV ', 'ATK ', 'DEF ', 'HP ']) {
  assert.ok(battleExport.includes(content), `The battle export must include ${content.trim()}.`);
}
assert.match(
  battleExport,
  /Start HP \$\{startingHp\}\/\$\{maxHp\}[\s\S]*ATK \$\{formatStage\(attackStage\)\}[\s\S]*DEF \$\{formatStage\(defenseStage\)\}/,
  'The battle export must preserve starting HP and stat stages for reproducible simulations.'
);
assert.match(battleExport, /getLocalTypeIcon/, 'The battle export must use the shared move type icon assets.');
assert.match(battleModel, /score\?: number;/, 'The selected PvPoke score must remain typed in the battle model.');
assert.match(
  battleExport,
  /scoreBadge:[\s\S]*data\.score[\s\S]*fillRoundedRect[\s\S]*#f8d030/,
  'The battle export must draw the PvPoke score badge after the Pokémon identity.'
);
assert.match(
  battleExport,
  /\['normal', 'shadow', 'purified'\]\.includes/,
  'Normal, Shadow, and Purified labels must be omitted from the Pokémon identity line.'
);
assert.doesNotMatch(
  battleExport,
  /const pokemonModifier/,
  'Shadow and Purified status must be represented by the image icon instead of duplicate identity text.'
);
assert.match(
  battleExport,
  /LocalPokemonGoUi\.shadow[\s\S]*LocalPokemonGoUi\.purified[\s\S]*statusIcons\.get\(pokemon\.pokemonType\)/,
  'The battle export must overlay Shadow and Purified status icons on the Pokémon image.'
);
assert.match(
  battleExport,
  /playerMoveType[\s\S]*opponentMoveType[\s\S]*drawMoveTypeIcon/,
  'Move type icons must be included in the exported battle events.'
);
assert.match(battleExport, /canvas\.toBlob[\s\S]*'image\/png'/, 'The battle report must be exported as a PNG.');
assert.match(
  battleExport,
  /wrapReplayUrl\(context, replayUrl, canvasWidth - canvasPadding \* 2\)[\s\S]*canvas\.height = eventRowsEndY \+ replayFooterHeight \+ canvasPadding[\s\S]*drawText\(context, 'Replay URL', right, headingY,[\s\S]*replayLines\.forEach[\s\S]*align: 'right'/,
  'The export must wrap the replay URL and reserve a right-aligned footer below the event rows.'
);
assert.match(
  battlePage,
  /playerTeamImageUrls: playerTeam\.map\(getBattleExportImageUrls\)[\s\S]*opponentTeamImageUrls: opponentTeam\.map\(getBattleExportImageUrls\)/,
  'The battle export must provide image fallback chains for every Pokémon on both teams.'
);
assert.match(
  battlePage,
  /getBattleExportImageUrls[\s\S]*getPokemonModel[\s\S]*getPokemonSqModel[\s\S]*getPokeFullSprite[\s\S]*getPokeFullAsset/,
  'Every exported team member must use the complete Pokémon image fallback chain.'
);
assert.match(
  battleExport,
  /getTeamMemberFinalHp[\s\S]*playerTeam\.forEach[\s\S]*opponentTeam\.forEach/,
  'The report must draw every team member with their final HP state.'
);
assert.match(
  battleExport,
  /playerPokemon:[\s\S]*activeIndex[\s\S]*opponentPokemon:[\s\S]*activeIndex/,
  'Multi-Pokémon battle events must identify the active Pokémon on each side.'
);
assert.match(
  battleExport,
  /drawBattleEventPokemonIcon[\s\S]*drawContainedImage[\s\S]*if \(fainted\)[\s\S]*colors\.danger[\s\S]*drawBattleEventPokemon/,
  'Vertical exported battle events must draw Pokémon icons and overlay a close mark when a Pokémon faints.'
);
assert.match(
  battleExport,
  /playerSwitchedFromIndex[\s\S]*playerImages[\s\S]*event\.playerPokemonIndex[\s\S]*opponentImages[\s\S]*event\.opponentPokemonIndex/,
  'Vertical exported switch and attack events must resolve the correct team image for both sides.'
);
assert.match(
  battleExport,
  /player\?\.type === AttackType\.Dead[\s\S]*player\.faintedIndex[\s\S]*player\?\.activeIndex[\s\S]*opponent\?\.type === AttackType\.Dead/,
  'A faint-and-switch row must keep the fainted Pokémon as the source and the new active Pokémon as the target.'
);
assert.match(
  battleExport,
  /switchedFromIndex[\s\S]*switchedFromPokemonName[\s\S]*Fast:/,
  'The battle export must preserve a zero-turn switch alongside the action taken in the same turn.'
);
assert.match(
  battleExport,
  /drawTeamEventLane[\s\S]*AttackType\.Switch[\s\S]*faintedIndex[\s\S]*drawTeamTimelinePokemon/,
  'The exported timeline must draw Pokémon switch and faint markers in a dedicated team-event lane.'
);
assert.match(
  battleExport,
  /playerTeamEventY[\s\S]*playerImages[\s\S]*opponentTeamEventY[\s\S]*opponentImages/,
  'The exported player and opponent timelines must use their complete team images for switch and faint events.'
);
assert.match(
  battleExport,
  /pokego-team-battle-\$\{playerTeam\.length\}v\$\{opponentTeam\.length\}-\$\{playerName\}-vs-\$\{opponentName\}\.png/,
  'Multi-Pokémon exports must use a distinct team-battle filename containing both team sizes.'
);
assert.match(
  battleExport,
  /for \(const url of[\s\S]*if \(!response\.ok\)[\s\S]*continue/,
  'The battle export must try the next Pokémon image when an asset is unavailable.'
);
assert.match(
  battleExport,
  /getImageData[\s\S]*pixels\[pixel \+ 3\][\s\S]*sourceWidth/,
  'Fallback sprites must be cropped to their visible pixels before drawing.'
);
assert.match(
  battlePokemonImage,
  /getPokemonModel[\s\S]*getPokemonSqModel[\s\S]*getPokeFullSprite[\s\S]*getPokeFullAsset/,
  'Battle images must try the complete remote asset fallback chain.'
);
assert.match(
  battlePokemonImage,
  /sourceIndex >= sources\.length[\s\S]*<PokemonTableIcon/,
  'Battle images must use the local Pokémon icon sheet when every remote asset is unavailable.'
);
assert.match(
  battlePage,
  /renderTeamMemberSummary[\s\S]*<BattlePokemonImage/,
  'Collapsed team summaries must use the shared Pokémon image fallback.'
);

console.log('PVP battle action regression passed.');
