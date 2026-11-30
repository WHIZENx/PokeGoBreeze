import { IFormSoundCry, IPokemonFormModify, IPokemonSprite } from '../../core/models/API/form.model';
import { IAsset, IImage } from '../../core/models/asset.model';
import { IEvolutionChain } from '../../core/models/evolution-chain.model';
import type { PokemonTypeCost } from '../../core/models/evolution.model';
import { ICombat } from '../../core/models/combat.model';
import {
  IPokemonData,
  IPokemonDataStats,
  IPokemonGenderRatio,
  PokemonRaidModel,
} from '../../core/models/pokemon.model';
import {
  IStatsPokemon,
  IStatsAtk,
  IStatsDef,
  IStatsProd,
  IStatsSta,
  IStatsPokemonGO,
  IHexagonStats,
  IStatsRankAtk,
  IStatsRankDef,
  IStatsRankSta,
  IStatsRankProd,
} from '../../core/models/stats.model';
import { ITypeEffectiveChart } from '../../core/models/type-effective.model';
import { ISelectMoveModel } from '../Commons/Inputs/models/select-move.model';
import { IPokemonDetail, IPokemonDetailInfo, PokemonInfoEvo } from '../../core/models/API/info.model';
import { CardType, MoveType, PokemonType, TypeAction, TypeSex } from '../../enums/type.enum';
import { AnimationType } from '../Sprites/Hexagon/enums/hexagon.enum';
import { EffectiveType } from '../Effective/enums/type-effective.enum';
import { SearchOption } from '../../pages/Search/Pokemon/models/pokemon-search.model';
import type {
  PokemonFusionOption,
  PokemonGoFormCatalogEntry,
  PokemonMoveRanking,
} from '../../core/models/API/pokemon-bundle.model';
import { IStyleData } from '../../utils/models/util.model';
import type { EvolutionChainLayout } from '../Info/Evolution/Evolution';
import { PaletteMode } from '@mui/material';
import React from 'react';

export interface INavbarComponent {
  mode: PaletteMode;
  version?: string;
  toggleColorMode: () => void;
}

export interface ICardMoveComponent {
  value: ISelectMoveModel | ICombat | undefined;
}

export interface ICardSmallComponent {
  value?: ISelectMoveModel | ICombat;
  name?: string;
  pokemonId?: number;
  pokemonForm?: string;
  isEmpty?: boolean;
  isDisable?: boolean;
  isShow?: boolean;
  isSelect?: boolean;
  isScrollable?: boolean;
  moveType?: MoveType;
  isHideType?: boolean;
  clearData?: () => void;
}

export interface ICardPokemonComponent {
  value: IPokemonData | undefined;
  score?: number;
  pokemonType?: PokemonType;
}

export interface ICardPokemonInfoComponent {
  image: IImage;
  id: number;
  name: string;
  form: string | undefined;
  isDefaultImg: boolean;
  types: string[];
  pokemonStat: IStatsPokemonGO;
  icon: string | undefined;
  releasedGO: boolean;
  pokemonType: PokemonType;
  styleList: IStyleData[];
}

export interface ICardTypeComponent {
  isHideDefaultTitle?: boolean;
  value?: string;
  name?: string;
  moveType?: MoveType;
  cardType?: CardType;
}

export interface IEffectiveComponent {
  title: string;
  children: React.ReactNode;
}

export interface ITypeEffectiveComponent {
  typeEffective: ITypeEffectiveChart | undefined;
  perspective?: 'attacker' | 'defender';
  variant?: 'default' | 'summary';
  compactLayout?: boolean;
  showCounts?: boolean;
}

export interface ITypeEffectiveSelectComponent {
  isBlock?: boolean;
  effect: EffectiveType;
  types: string[] | undefined;
}

export interface IWeatherEffectiveComponent {
  weatherEffective: string[] | undefined;
}

export interface IFindComponent {
  setId?: React.Dispatch<React.SetStateAction<number>>;
  setName?: React.Dispatch<React.SetStateAction<string>>;
  clearStats?: (reset?: boolean) => void;
  setStatATK?: React.Dispatch<React.SetStateAction<number>>;
  setStatDEF?: React.Dispatch<React.SetStateAction<number>>;
  setStatSTA?: React.Dispatch<React.SetStateAction<number>>;
  isHide?: boolean;
  isRaid?: boolean;
  setRaid?: React.Dispatch<React.SetStateAction<boolean>>;
  tier?: number;
  setTier?: React.Dispatch<React.SetStateAction<number>>;
  setForm?: (form: IPokemonFormModify | undefined) => void;
  title?: string;
  isSwap?: boolean;
  isObjective?: boolean;
  excludedPokemonTypes?: readonly PokemonType[];
  includePokemonGoBattleModifiers?: boolean;
  pokemonFilter?: (pokemon: IPokemonData) => boolean;
}

export interface IFormSelectComponent {
  isRaid?: boolean;
  tier?: number;
  id?: number;
  onClearStats?: (reset?: boolean) => void;
  setTier?: React.Dispatch<React.SetStateAction<number>>;
  onSetPrev?: () => void;
  onSetNext?: () => void;
  name: string | undefined;
  setName?: React.Dispatch<React.SetStateAction<string>>;
  isHide?: boolean;
  setRaid?: React.Dispatch<React.SetStateAction<boolean>>;
  setForm?: (form: IPokemonFormModify | undefined) => void;
  onHandleSetStats?: (type: TypeAction, value: number) => void;
  isObjective?: boolean;
  excludedPokemonTypes?: readonly PokemonType[];
  includePokemonGoBattleModifiers?: boolean;
  pokemonFilter?: (pokemon: IPokemonData) => boolean;
}

export interface IToolsComponent {
  form: IPokemonFormModify | undefined;
  pokemon: IPokemonDetail | undefined;
  isLoading: boolean;
  onSetStats: ((type: TypeAction, value: number) => void) | undefined;
  onClearStats: ((reset?: boolean) => void) | undefined;
  isRaid: boolean | undefined;
  tier: number;
  setTier: (tier: number) => void;
  isHide?: boolean;
}

export interface IAssetPokemonModelComponent {
  asset?: IAsset;
  originSoundCry: IFormSoundCry[];
  isLoadedForms: boolean;
}

export interface IEvolutionComponent {
  pokemonData: Partial<IPokemonDetail> | undefined;
  id: number | undefined;
  evolutionSkeletonChainRef: React.MutableRefObject<EvolutionChainLayout | undefined>;
  setSearchOption?: (searchOption: SearchOption) => void;
  isLoadedForms: boolean;
  evolutionChain?: PokemonInfoEvo;
  pokemonGoEvolutionChains?: IEvolutionChain[];
}

export interface IFormInfoComponent {
  pokeData: IPokemonDetailInfo[];
  formList: IPokemonFormModify[][];
  genderRate?: number;
  setSearchOption?: (searchOption: SearchOption) => void;
  onSelectForm?: (form: IPokemonFormModify) => void;
  defaultId: number | undefined;
  evolutionSkeletonChainRef: React.MutableRefObject<EvolutionChainLayout | undefined>;
  evolutionChain?: PokemonInfoEvo;
  pokemonGoAsset?: IAsset;
  pokemonGoFusionOptions?: PokemonFusionOption[];
  pokemonGoEvolutionChains?: IEvolutionChain[];
  pokemonGoForms?: PokemonGoFormCatalogEntry[];
  moveRankings: PokemonMoveRanking[];
  trainingCosts?: {
    purified: PokemonTypeCost;
    thirdMove: PokemonTypeCost;
  };
  isLoadedForms: boolean;
}

export interface IFromChangeComponent {
  pokemonData: Partial<IPokemonDetail> | undefined;
  currentId: number | undefined;
}

export interface IFormSpecialComponent {
  formList: IPokemonFormModify[][];
  id: number | undefined;
  className?: string;
  style?: React.CSSProperties;
}

export interface IStatsComponent {
  pokemonType?: PokemonType;
  stats?: IStatsPokemon;
  statATK?: IStatsAtk;
  statDEF?: IStatsDef;
  statSTA?: IStatsSta;
  statProd?: IStatsProd;
  id?: number;
  form?: string;
  isDisabled?: boolean;
  isLoading?: boolean;
  onStatSelect?: (statType: TypeAction) => void;
}

export interface IGenderComponent {
  sex: TypeSex;
  pokemonType?: PokemonType;
  ratio?: IPokemonGenderRatio;
  sprite?: IPokemonSprite;
  fallbackSprite?: IPokemonSprite;
}

export interface IPokemonRaidComponent {
  id: number;
  pokemon: PokemonRaidModel;
  data: PokemonRaidModel[];
  setData: React.Dispatch<React.SetStateAction<PokemonRaidModel[]>>;
  defaultSetting: IPokemonDataStats;
  isControls: boolean;
  onCopyPokemon: (index: number) => void;
  onRemovePokemon: (index: number) => void;
  onOptionsPokemon: (index: number, pokemon: IPokemonData | undefined) => void;
  clearData?: (isForceClear?: boolean) => void;
}

export interface IRaidComponent {
  clearData?: (isForceClear?: boolean) => void;
  setTierBoss?: React.Dispatch<React.SetStateAction<number>>;
  setRaidLevelBoss?: React.Dispatch<React.SetStateAction<string | undefined>>;
  pokemonType: PokemonType | undefined;
  id: number | undefined;
  statATK: number | undefined;
  statDEF: number | undefined;
  setStatBossATK?: React.Dispatch<React.SetStateAction<number>>;
  setStatBossDEF?: React.Dispatch<React.SetStateAction<number>>;
  setStatBossHP?: React.Dispatch<React.SetStateAction<number>>;
  setTimeAllow?: React.Dispatch<React.SetStateAction<number>>;
  isLoadedForms?: boolean;
}

export interface ICandyComponent {
  id: number | undefined;
  className?: string;
  style?: React.CSSProperties;
  size?: number;
}

export interface IChargedBarComponent {
  barCount: number;
  color: string | undefined;
  width?: number;
  gap?: number;
}

export interface ICircleComponent {
  line: number;
  size: number;
  color: string;
}

export interface IHexagonComponent {
  name?: string;
  defaultStats?: IHexagonStats;
  stats: IHexagonStats | undefined;
  size: number;
  animation: AnimationType;
  borderSize: number;
}

export interface IIconTypeComponent {
  type: string | undefined;
  className?: string;
  style?: React.CSSProperties;
  width?: string | number;
  height?: string | number;
  alt?: string;
  title?: string;
  isBorder?: boolean;
}

export interface IIVBarComponent {
  iv: number;
  className?: string;
  style?: React.CSSProperties;
  title: string;
}

export interface ICircleBarComponent {
  text: string;
  type: string | undefined;
  size: number;
  moveEnergy: number;
  energy: number;
  maxEnergy: number;
  isDisable?: boolean;
}

export interface IHpBarComponent {
  text: string;
  height: number;
  hp: number;
  maxHp: number;
  dmg?: number;
}

export interface IProgressBarComponent {
  height: number;
  value: number | undefined;
  maxValue: number | undefined;
  bgColor: string;
  color: string;
  style?: React.CSSProperties;
}

export interface IStatsBarComponent {
  tag: string;
  class: string;
  statsPercent: number;
  rank: number | string | undefined;
  pokemonStatsRank: IStatsRankAtk | IStatsRankDef | IStatsRankSta | IStatsRankProd | undefined;
  currentStats: number;
  optionalStats?: string;
  id?: number;
  form?: string;
  statType: TypeAction;
  isDisabled?: boolean;
  pokemonType?: PokemonType;
}

export interface ITypeComponent {
  arr: string[] | undefined;
  isBlock?: boolean;
  isShowShadow?: boolean;
  className?: string;
  style?: React.CSSProperties;
  text?: string;
  isHideText?: boolean;
  height?: string | number;
  color?: string;
  isShow?: boolean;
}

export interface ITypeBadgeComponent {
  move: ISelectMoveModel | ICombat | undefined;
  isFind?: boolean;
  isGrow?: boolean;
  style?: React.CSSProperties;
  color?: string;
  title?: string;
  moveType: MoveType;
}

export interface ITypeBarComponent {
  type: string | undefined;
}

export interface ILoadingComponent {
  isShow: boolean;
  size?: number;
  fontSize?: number;
  opacity?: number;
  bgColor?: string;
  isVertical?: boolean;
}

export interface ILoadGroupComponent {
  className?: string;
  isShow: boolean;
  size?: number;
  opacity?: number;
  bgColor?: string;
  isVertical?: boolean;
  isHideAttr?: boolean;
}

export interface IPokemonIconTypeComponent {
  pokemonType?: PokemonType;
  size: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
  className?: string;
}

export interface IWeatherComponent {
  arr: string[] | undefined;
  className?: string;
  style?: React.CSSProperties;
  text?: string;
}

export interface ICounterComponent {
  pokemonData: Partial<IPokemonDetail> | undefined;
  pokemonType?: PokemonType;
  isLoading?: boolean;
}
