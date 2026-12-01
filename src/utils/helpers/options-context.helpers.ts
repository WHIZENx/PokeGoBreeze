import { IOptions, Options } from '../../core/models/options.model';
import { ThrowType } from '../../enums/type.enum';
import { IConfig } from '../../core/models/options.model';
import { WeatherBoost } from '../../core/models/weather-boost.model';
import { DynamicObj, isNotEmpty, safeObjectEntries } from '../extensions/extension';
import { ITypeModel, TypeModel } from '../../core/models/type.model';
import { TypeEffectiveModel } from '../../core/models/type-effective.model';

if (!process.env.REACT_APP_CONFIG) {
  throw new Error('Missing config environment variable');
}

const config = JSON.parse(process.env.REACT_APP_CONFIG) as IConfig;

// This variable will store the latest options from the context.
//
// ⚠️ STALE-CLOSURE GOTCHA:
// Every exported helper below (minLevel, maxLevel, formNormal, etc.) reads
// `currentOptions` at *call time* — it is a module-level `let` with no reactive
// tracking. Components stay in sync because `useOptionsObserver` calls
// `updateCurrentOptions()` whenever Redux options change and triggers a re-render.
//
// If you capture a helper inside a `useMemo` / `useCallback` / ref whose dep
// array does not include options, the enclosing closure will keep reading the
// SAME `currentOptions` reference each time the helper is called — correct
// behavior — BUT if you read a value from a helper and store it (e.g.
// `const min = minLevel()` inside a memo), that captured value will not update
// when options change. Either:
//   • call the helper inside render (not in memo deps),
//   • or add `getOptions()` to the memo deps so it re-evaluates on update.
const getValuesObj = <T extends object>(data: T, divide = 2) => {
  const keys = Object.keys(data);
  return keys.map((value) => value as unknown as T).filter((_, index) => index < keys.length / divide);
};

let currentOptions: IOptions = new Options();
currentOptions.config = config;

// Function to update the current options (called from a React component)
export const updateCurrentOptions = (newOptions: IOptions) => {
  newOptions.config = config;
  currentOptions = newOptions;
};

// Function to get the current options (can be called from any file)
export const getOptions = () => currentOptions;

// Battle options
export const getBattleOptions = () => currentOptions.battleOptions;
export const battleStab = () => currentOptions.battleOptions.stab;
export const enemyAttackInterval = () => currentOptions.battleOptions.enemyAttackInterval;
export const dodgeDamageReductionPercent = () => currentOptions.battleOptions.dodgeDamageReductionPercent;
export const battleShadowBonus = () => currentOptions.battleOptions.shadowBonus;
export const battleShadowBonusAtk = () => currentOptions.battleOptions.shadowBonus.atk;
export const battleShadowBonusDef = () => currentOptions.battleOptions.shadowBonus.def;
export const battlePurifiedBonus = () => currentOptions.battleOptions.purifiedBonus;
export const battlePurifiedBonusAtk = () => currentOptions.battleOptions.purifiedBonus.atk;
export const battlePurifiedBonusDef = () => currentOptions.battleOptions.purifiedBonus.def;
export const battleMaxEnergy = () => currentOptions.battleOptions.maxEnergy;

// Combat options
export const getCombatOptions = () => currentOptions.combatOptions;
export const combatStab = () => currentOptions.combatOptions.stab;
export const combatShadowBonus = () => currentOptions.combatOptions.shadowBonus;
export const combatShadowBonusAtk = () => currentOptions.combatOptions.shadowBonus.atk;
export const combatShadowBonusDef = () => currentOptions.combatOptions.shadowBonus.def;
export const combatPurifiedBonus = () => currentOptions.combatOptions.purifiedBonus;
export const combatPurifiedBonusAtk = () => currentOptions.combatOptions.purifiedBonus.atk;
export const combatPurifiedBonusDef = () => currentOptions.combatOptions.purifiedBonus.def;
export const combatMaxEnergy = () => currentOptions.combatOptions.maxEnergy;

// Throw charge options
export const getThrowCharge = () => currentOptions.throwCharge;
export const throwNormal = () => currentOptions.throwCharge.normal;
export const throwNice = () => currentOptions.throwCharge.nice;
export const throwGreat = () => currentOptions.throwCharge.great;
export const throwExcellent = () => currentOptions.throwCharge.excellent;
export const getMultiplyThrownByType = (type: ThrowType | undefined) => {
  switch (type) {
    case ThrowType.Nice:
      return throwNice();
    case ThrowType.Great:
      return throwGreat();
    case ThrowType.Excellent:
      return throwExcellent();
    default:
      return throwNormal();
  }
};

// Player settings
export const getPlayerSetting = () => currentOptions.playerSetting;
export const levelUps = () => currentOptions.playerSetting.levelUps;
export const cpMultipliers = () => currentOptions.playerSetting.cpMultipliers;
export const maxEncounterPlayerLevel = () => currentOptions.playerSetting.maxEncounterPlayerLevel;
export const maxQuestEncounterPlayerLevel = () => currentOptions.playerSetting.maxQuestEncounterPlayerLevel;

// Friendship settings
export const getBuddyFriendship = () => currentOptions.buddyFriendship;

// Trainer settings
export const getTrainerFriendship = () => currentOptions.trainerFriendship;
export const getMultiplyFriendship = (level = 1) => currentOptions.trainerFriendship[level.toString()]?.atkBonus || 1;
export const maxTrainerFriendshipLevel = () =>
  Math.max(4, ...Object.keys(currentOptions.trainerFriendship).map(Number).filter(Number.isFinite));

// Type settings
export const getTypes = () =>
  isNotEmpty(currentOptions.types) ? currentOptions.types : (getValuesObj(new TypeModel(), 1) as unknown as string[]);

// Weather types
export const getWeatherTypes = () =>
  isNotEmpty(currentOptions.weatherTypes)
    ? currentOptions.weatherTypes
    : (getValuesObj(new WeatherBoost(), 1) as unknown as string[]);

// Type effective
export const getTypeEffective = () => currentOptions.typeEffective || new TypeEffectiveModel();
export const getSafeTypesEffective = (currentType: string) =>
  safeObjectEntries((getTypeEffective() as unknown as DynamicObj<ITypeModel>)[currentType], new TypeModel());

// Weather boost
export const getWeatherBoost = () => currentOptions.weatherBoost || new WeatherBoost();
export const getSafeWeatherEffective = (currentWeather: string) =>
  Object.values((getWeatherBoost() as unknown as DynamicObj<string>)[currentWeather] ?? new WeatherBoost());

// Config
export const getConfig = () => currentOptions.config;
export const battleDelay = () => currentOptions.config.battleDelay;
export const lightThemeBg = () => currentOptions.config.lightThemeBg;
export const darkThemeBg = () => currentOptions.config.darkThemeBg;
export const persistKey = () => currentOptions.config.persistKey;
export const loadDataDelay = () => currentOptions.config.loadDataDelay;
export const counterDelay = () => currentOptions.config.counterDelay;
export const statsDelay = () => currentOptions.config.statsDelay;
export const keyEnter = () => currentOptions.config.keyEnter;
export const keyLeft = () => currentOptions.config.keyLeft;
export const keyUp = () => currentOptions.config.keyUp;
export const keyRight = () => currentOptions.config.keyRight;
export const keyDown = () => currentOptions.config.keyDown;
export const syncMsg = () => currentOptions.config.syncMsg;
export const pathAssetPokeGo = () => currentOptions.config.pathAssetPokeGo;
export const defaultSpriteName = () => currentOptions.config.defaultSpriteName;
export const transitionTime = () => currentOptions.config.transitionTime;
export const formNormal = () => currentOptions.config.formNormal;
export const formSpecial = () => currentOptions.config.formSpecial;
export const formShadow = () => currentOptions.config.formShadow;
export const formPurified = () => currentOptions.config.formPurified;
export const formMega = () => currentOptions.config.formMega;
export const formGmax = () => currentOptions.config.formGmax;
export const formPrimal = () => currentOptions.config.formPrimal;
export const formAlola = () => currentOptions.config.formAlola;
export const formHisui = () => currentOptions.config.formHisui;
export const formGalar = () => currentOptions.config.formGalar;
export const formGalarian = () => currentOptions.config.formGalarian;
export const formHisuian = () => currentOptions.config.formHisuian;
export const formAlolan = () => currentOptions.config.formAlolan;
export const formHero = () => currentOptions.config.formHero;
export const formStandard = () => currentOptions.config.formStandard;
export const formIncarnate = () => currentOptions.config.formIncarnate;
export const formArmor = () => currentOptions.config.formArmor;
export const formMegaX = () => currentOptions.config.formMegaX;
export const formMegaY = () => currentOptions.config.formMegaY;
export const classLegendary = () => currentOptions.config.classLegendary;
export const classMythic = () => currentOptions.config.classMythic;
export const classUltraBeast = () => currentOptions.config.classUltraBeast;
export const defaultSheetPage = () => currentOptions.config.defaultSheetPage;
export const defaultSheetRow = () => currentOptions.config.defaultSheetRow;
export const defaultPokemonDefObj = () => currentOptions.config.defaultPokemonDefObj;
export const defaultPokemonShadow = () => currentOptions.config.defaultPokemonShadow;
export const defaultTrainerFriend = () => currentOptions.config.defaultTrainerFriend;
export const defaultWeatherBoosts = () => currentOptions.config.defaultWeatherBoosts;
export const defaultPokemonFriendLevel = () => currentOptions.config.defaultPokemonFriendLevel;
export const defaultPokemonLevel = () => currentOptions.config.defaultPokemonLevel;
export const defaultEnergyPerHpLost = () => currentOptions.config.defaultEnergyPerHpLost;
export const defaultDamageMultiply = () => currentOptions.config.defaultDamageMultiply;
export const defaultDamageConst = () => currentOptions.config.defaultDamageConst;
export const defaultEnemyAtkDelay = () => currentOptions.config.defaultEnemyAtkDelay;
export const defaultTrainerMultiply = () => currentOptions.config.defaultTrainerMultiply;
export const defaultMegaMultiply = () => currentOptions.config.defaultMegaMultiply;
export const curveIncChance = () => currentOptions.config.curveIncChance;
export const platinumIncChance = () => currentOptions.config.platinumIncChance;
export const goldIncChance = () => currentOptions.config.goldIncChance;
export const silverIncChance = () => currentOptions.config.silverIncChance;
export const bronzeIncChance = () => currentOptions.config.bronzeIncChance;
export const pokeBallIncChance = () => currentOptions.config.pokeBallIncChance;
export const greatBallIncChance = () => currentOptions.config.greatBallIncChance;
export const ultraBallIncChance = () => currentOptions.config.ultraBallIncChance;
export const razzBerryIncChance = () => currentOptions.config.razzBerryIncChance;
export const silverPinapsIncChance = () => currentOptions.config.silverPinapsIncChance;
export const goldRazzBerryIncChance = () => currentOptions.config.goldRazzBerryIncChance;
export const normalThrowIncChance = () => currentOptions.config.normalThrowIncChance;
export const niceThrowIncChance = () => currentOptions.config.niceThrowIncChance;
export const greatThrowIncChance = () => currentOptions.config.greatThrowIncChance;
export const excellentThrowIncChance = () => currentOptions.config.excellentThrowIncChance;
export const minCp = () => currentOptions.config.minCp;
export const cpDiffRatio = () => currentOptions.config.cpDiffRatio;
let cachedCpmSource: DynamicObj<number> | undefined;
let cachedLevelRange:
  | { min: number; maxCpm: number; maxCalculation: number; maxPokemon: number; maxBuddy: number; step: number }
  | undefined;

const getLevelRange = () => {
  const source = cpMultipliers();
  if (cachedCpmSource === source && cachedLevelRange) {
    return cachedLevelRange;
  }

  const entries = Object.entries(source)
    .map(([level, multiplier]) => ({ level: Number(level), multiplier }))
    .filter(({ level, multiplier }) => Number.isFinite(level) && Number.isFinite(multiplier))
    .sort((left, right) => left.level - right.level);
  const min = entries[0]?.level ?? currentOptions.config.minLevel;
  const maxCpm = entries.at(-1)?.level ?? currentOptions.config.maxLevel;
  let maxCalculation = entries[0]?.level;
  for (let index = 1; index < entries.length; index++) {
    if (entries[index].multiplier > entries[index - 1].multiplier) {
      maxCalculation = entries[index].level;
    }
  }
  maxCalculation = Math.floor(maxCalculation ?? currentOptions.config.maxLevel - 1);
  const maxPokemon = currentOptions.playerSetting.maxNormalUpgradeLevel || currentOptions.config.maxLevel - 1;
  const buddyBoost = currentOptions.playerSetting.defaultCpBoostAdditionalLevel || 1;
  const steps = entries
    .slice(1)
    .map((entry, index) => entry.level - entries[index].level)
    .filter((step) => step > 0);

  cachedCpmSource = source;
  cachedLevelRange = {
    min,
    maxCpm,
    maxCalculation,
    maxPokemon,
    maxBuddy: Math.min(maxCpm, maxPokemon + buddyBoost),
    step: steps.length ? Math.min(...steps) : currentOptions.config.stepLevel,
  };
  return cachedLevelRange;
};

export const minLevel = () => getLevelRange().min;
export const maxCpmLevel = () => getLevelRange().maxCpm;
export const maxCalculationLevel = () => getLevelRange().maxCalculation;
export const maxPokemonLevel = () => getLevelRange().maxPokemon;
export const maxBuddyLevel = () => getLevelRange().maxBuddy;
export const maxTrainerLevel = () =>
  Math.max(...levelUps().map(({ level }) => level), maxCpmLevel(), currentOptions.config.maxLevel);
// Kept as the historical "maximum selectable Pokémon level", including the
// one-level Best Buddy boost. Call maxPokemonLevel() for a normal Pokémon.
export const maxLevel = () => maxBuddyLevel();
export const stepLevel = () => getLevelRange().step;
export const minIv = () => currentOptions.config.minIv;
export const maxIv = () => currentOptions.config.maxIv;
export const defaultSize = () => currentOptions.config.defaultSize;
export const defaultPlusSize = () => currentOptions.config.defaultPlusSize;
export const defaultAmount = () => currentOptions.config.defaultAmount;
export const defaultBlock = () => currentOptions.config.defaultBlock;
export const weatherBallMoveId = () => currentOptions.config.weatherBallMoveId;
export const struggleEnergy = () => currentOptions.config.struggleEnergy;
export const unownId = () => currentOptions.config.unownId;
