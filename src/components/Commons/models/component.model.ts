import {
  BaseSelectProps,
  BaseTextFieldProps,
  Breakpoint,
  ButtonProps,
  FormControlLabelProps,
  LinearProgressProps,
  SxProps,
  Theme,
  ToggleButtonGroupProps,
  ToggleButtonProps,
  TooltipProps,
} from '@mui/material';
import { ICombat } from '../../../core/models/combat.model';
import { IPokemonData, IPokemonDataStats } from '../../../core/models/pokemon.model';
import {
  LabelType,
  PokemonType,
  PokemonClass,
  CardType,
  TypeMove,
  TypeAction,
  MaxMoveType,
} from '../../../enums/type.enum';
import { BadgeType } from '../../enums/badge-type.enum';
import { InputSearchType, InputType } from '../Inputs/enums/input-type.enum';
import { ISelectMoveModel, ISelectMovePokemonModel } from '../Inputs/models/select-move.model';
import { SelectPosition } from '../Selects/enums/select-type.enum';
import { TableProps, TableStyles } from 'react-data-table-component';
import { TableColumnModify } from '../../../utils/models/overrides/data-table.model';
import { IPokemonFormModify } from '../../../core/models/API/form.model';
import { BattleLeagueCPType } from '../../../utils/enums/compute.enum';
import { PVPInfo } from '../../../core/models/pvp.model';
import React from 'react';
import { IAppMenuItem, IMenuItem } from './menu.model';
import { IStatsRankAtk, IStatsRankDef, IStatsRankSta, IStatsRankProd } from '../../../core/models/stats.model';
import { IPokemonQueryRankMove } from '../../../utils/models/pokemon-top-move.model';
import type { PokemonMoves } from '../../../core/models/API/pokemon-bundle.model';

export interface IResponsiveAppBarComponent {
  version?: string;
  toggleColorMode?: () => void;
}

export interface IDrawerSideBarComponent {
  currentPage?: string;
  setCurrentPage?: React.Dispatch<React.SetStateAction<string | undefined>>;
  currentPageSub?: string;
  setCurrentPageSub?: React.Dispatch<React.SetStateAction<string | undefined>>;
  open: boolean;
  setOpen?: React.Dispatch<React.SetStateAction<boolean>>;
  footer?: React.ReactNode;
}

export interface ICollapseComponent<T> {
  page: IAppMenuItem<T>;
  onClick?: (page: IAppMenuItem<T>) => void;
  onHeaderClick?: () => void;
  component?: 'div' | 'ul';
  listSx?: SxProps<Theme>;
  subheader?: React.ReactNode;
  isSelect?: (value: IAppMenuItem<T>) => boolean;
}

export interface SwitchReleasedComponent {
  releasedGO: boolean;
  setReleaseGO: (releasedGO: boolean) => void;
  isDisabled?: boolean;
  isAvailable?: boolean;
  isBlock?: boolean;
  label?: string | React.ReactNode;
  width?: number | string;
  inputMode?: 'switch' | 'checkbox';
}

export interface ICustomInputComponent<T> {
  isAutoSearch?: boolean;
  setSearchData?: () => void;
  optionsIcon?: React.ReactNode;
  inputPlaceholder?: string;
  defaultValue?: string;
  setSearchTerm?: (searchTerm: string) => void;
  onOptionsClick?: React.MouseEventHandler<HTMLButtonElement>;
  menuItems?: IMenuItem<T>[];
}

export interface IDynamicInputCPComponent {
  statATK: number | undefined;
  statDEF: number | undefined;
  statSTA: number | undefined;
  ivAtk: number;
  ivDef: number;
  ivSta: number;
  searchCP: string;
  setSearchCP: React.Dispatch<React.SetStateAction<string>>;
  setSearchLevel?: React.Dispatch<React.SetStateAction<number | undefined>>;
  minLevel?: number;
  maxLevel?: number;
  levelStep?: number;
  minIv?: number;
  maxIv?: number;
  minCp?: number;
  label?: string;
  width?: number | string;
  minWidth?: number | string;
}

interface IFormControlProps {
  isTextarea?: boolean;
}

interface ILabelControl {
  value?: React.ReactNode;
  type?: LabelType;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  variant?: string;
}

export interface IInputComponent {
  prepend?: ILabelControl[];
  append?: ILabelControl[];
  label?: string;
  size?: 'sm' | 'lg';
  controls: IFormControl[];
  className?: string;
}

export type IFormControl = IFormControlProps & React.InputHTMLAttributes<HTMLInputElement>;

export interface IInputSearchComponent {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  onKeyUp?: (event: React.KeyboardEvent<HTMLInputElement>, value: string) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  className?: string;
  onSearch?: () => void;
  onRemove?: () => void;
  isHideIcon?: boolean;
  isShowRemove?: boolean;
  prepend?: React.ReactNode;
  append?: React.ReactNode;
  style?: React.CSSProperties;
  inputType?: InputSearchType;
}

export interface IInputMuiComponent extends BaseTextFieldProps {
  onChange?: (value: string) => void;
  labelPrepend?: string;
  labelAppend?: string;
  width?: number | string;
  menuItems?: IMenuItem<string | number>[];
  disableGrow?: boolean;
  inputAlign?: 'left' | 'center' | 'right';
  basis?: number | string;
}

export interface IInputMuiSearchComponent extends IInputMuiComponent {
  value?: string;
  onChange?: (value: string) => void;
  onKeyDown?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onKeyUp?: (event: React.KeyboardEvent<HTMLInputElement>) => void;
  onFocus?: () => void;
  onBlur?: () => void;
  onSearch?: () => void;
  onRemove?: () => void;
  isHideIcon?: boolean;
  isShowRemove?: boolean;
  inputType?: InputSearchType;
  maxHeight?: number | string;
  customPrepend?: React.ReactNode;
  customAppend?: React.ReactNode;
  customIconStart?: React.ReactNode;
  customIconEnd?: React.ReactNode;
  isNoWrap?: boolean;
  prependRef?: React.RefObject<HTMLDivElement>;
  textRef?: React.RefObject<HTMLDivElement>;
}

export interface ISelectTierComponent {
  pokemonType: PokemonType | undefined;
  pokemonClass?: PokemonClass;
  tier: number;
  raidLevel?: string;
  boxClassName?: string;
  className?: string;
  setCurrTier?: (tier: number) => void;
  setTier?: (tier: number) => void;
  setRaidLevel?: (raidLevel: string) => void;
  clearData?: () => void;
}

export interface FormControlMuiComponent extends Omit<FormControlLabelProps, 'control' | 'label'> {
  boxClassName?: string;
  labelPrepend?: string;
  children?: React.ReactNode;
  width?: number | string;
  isNotGroup?: boolean;
  label?: React.ReactNode;
  control?: React.ReactElement;
}

export interface IButtonMuiStyle {
  textTransform?: 'capitalize' | 'uppercase' | 'lowercase' | 'none';
  isNoneBorder?: boolean;
  isRound?: boolean;
  active?: boolean;
}

export interface IButtonMuiComponent extends ButtonProps, IButtonMuiStyle {
  label?: React.ReactNode;
}

export interface IToggleButton extends ToggleButtonProps {
  label?: React.ReactNode;
}

export interface IToggleGroupMuiComponent extends ToggleButtonGroupProps, IButtonMuiStyle {
  toggles?: IToggleButton[];
  isDivContain?: boolean;
  isDivClassName?: string;
}

export interface IButtonGroupFormComponent {
  className?: string;
  width?: number | string;
  height?: number | string;
  forms: IPokemonFormModify[][];
  isLoaded: boolean;
  isFullWidth?: boolean;
  scrollToSelected?: boolean;
  loading: React.ReactNode;
  id: number | undefined;
  defaultId: number | undefined;
  changeForm: (value: IPokemonFormModify) => void;
}

export interface IButtonGroupLeagueComponent {
  className?: string;
  width?: number | string;
  height?: number | string;
  leagues: BattleLeagueCPType[] | undefined;
  isLoaded: boolean;
  isFullWidth?: boolean;
  loading?: React.ReactNode;
  data?: PVPInfo;
  groups?: PVPInfo[];
  path?: string;
  onClick?: (value: BattleLeagueCPType) => void;
  value?: BattleLeagueCPType;
}

export interface IToggleTypeComponent extends IToggleGroupMuiComponent {
  onSelectType?: (value: string) => void;
}

export interface ISelectMuiComponent<T> extends BaseSelectProps<T> {
  inputLabel?: string;
  formClassName?: string;
  formSx?: SxProps<Theme>;
  insertItems?: IMenuItem<T>[];
  extendItems?: IMenuItem<T>[];
  menuItems?: IMenuItem<T>[];
  isNoneBorder?: boolean;
  onChangeSelect?: (value: T) => void;
}

export interface ISelectTypeComponent<T> {
  title: string;
  data: T;
  currentType: string;
  setCurrentType: React.Dispatch<React.SetStateAction<string>>;
  filterType?: string[];
  isShowRemove?: boolean;
  cardType?: CardType;
}

export interface ISelectMoveComponent {
  move: ISelectMoveModel | ICombat | undefined;
  setMovePokemon: React.Dispatch<React.SetStateAction<ISelectMoveModel | undefined>>;
  clearData?: () => void;
  pokemon: ISelectMovePokemonModel;
  moveType: TypeMove;
  inputType?: InputType;
  isSelected?: boolean;
  isDisable?: boolean;
  maxHeight?: number;
  position?: SelectPosition;
}

export interface ISelectPokemonComponent {
  pokemon?: IPokemonData;
  setCurrentPokemon: React.Dispatch<React.SetStateAction<IPokemonData | undefined>>;
  isSelected: boolean;
  setFMovePokemon: React.Dispatch<React.SetStateAction<ISelectMoveModel | undefined>>;
  setCMovePokemon: React.Dispatch<React.SetStateAction<ISelectMoveModel | undefined>>;
  clearData?: () => void;
  isDisable?: boolean;
  defaultSetting?: IPokemonDataStats;
  maxHeight?: number;
  position?: SelectPosition;
  labelPrepend?: string;
  isNoWrap?: boolean;
  isFit?: boolean;
  excludedPokemonTypes?: readonly PokemonType[];
  pokemonFilter?: (pokemon: IPokemonData) => boolean;
}

export interface ISelectBadgeComponent {
  type: string;
  priority: BadgeType;
  setPriority: (priority: BadgeType) => void;
}

export interface ICustomDataTableProps<T> extends Partial<TableProps<T>> {
  headerLoadingLabel?: string;
  isAutoSearch?: boolean;
  menuItems?: IMenuItem<T>[];
  customColumns?: TableColumnModify<T>[];
  customDataStyles?: TableStyles;
  isShowSearch?: boolean;
  customStyles?: TableStyles;
  inputPlaceholder?: string;
  searchFunction?: (item: T, searchTerm: string) => boolean;
  onSearchTermChange?: (searchTerm: string) => void;
  debounceTime?: number;
  isShowModalOptions?: boolean;
  titleModalOptions?: string;
  customOptionsModal?: () => React.ReactNode;
  filteredEmptyState?:
    | boolean
    | {
        title?: string;
        description?: string;
        testId?: string;
      };
  isXFixed?: boolean;
}

export interface ITableMoveComponent {
  moveData?: PokemonMoves;
  rankMoveData?: IPokemonQueryRankMove;
  cacheScope?: string;
  pokemonType?: PokemonType;
  compactLayout?: boolean;
  isLoading?: boolean;
  maxHeight?: number | string;
  tabValue?: number;
  onTabChange?: (value: number) => void;
}

export interface IPokemonTableComponent {
  id: number | undefined;
  formName: string | undefined;
  gen: number | string | undefined;
  region: string | undefined;
  version: string | undefined;
  weightKg: number | null | undefined;
  weightFromPokeApi?: boolean;
  heightM: number | null | undefined;
  heightFromPokeApi?: boolean;
  className?: string;
  isLoadedForms?: boolean;
}

export interface ISelectCustomMoveComponent {
  type?: TypeMove;
  includeMaxMoves?: boolean;
  maxMoveType?: MaxMoveType;
  id: number | undefined;
  form: string | undefined;
  move: ICombat | undefined;
  setMove: (move: ICombat | undefined) => void | React.Dispatch<React.SetStateAction<ICombat | undefined>>;
  text: string;
  isSelectDefault: boolean;
  clearData?: (option?: boolean) => void;
  isHighlight?: boolean;
  pokemonType?: PokemonType;
}

export interface ISelectCardMoveComponent<T> {
  className?: string;
  style?: React.CSSProperties;
  move: T | undefined;
  setMovePokemon: (value: T | undefined) => void;
  clearData?: () => void;
  pokemon: ISelectMovePokemonModel;
  moveType?: TypeMove;
  inputType?: InputType;
  isSelected?: boolean;
  isDisable?: boolean;
  maxHeight?: number;
  labelPrepend?: string;
  isNoWrap?: boolean;
  isHideEmpty?: boolean;
  emptyText?: string;
  moves?: T[];
}

export interface ISelectCardPokemonComponent<T> {
  pokemonList: T[];
  isRemoteSearch?: boolean;
  isLoading?: boolean;
  hasMore?: boolean;
  onLoadMore?: () => void;
  value?: string;
  placeholder?: string;
  isShowPokemon?: boolean;
  onChangeSelect?: (e: React.KeyboardEvent<HTMLInputElement>) => void;
  label?: string;
  onSetSelectId?: (id: T) => void;
  onSetPokemon?: (pokemon: T) => void;
  position?: SelectPosition;
  cardElement?: (pokemon: T) => React.ReactNode;
  onSetSearch?: (value: string) => void;
  maxHeight?: number | string;
  isFit?: boolean;
  onRemove?: () => void;
  onSelect?: (pokemon: T) => string | undefined;
  customIconStart?: JSX.Element;
  onIsSelectedPokemon?: (pokemon: T) => boolean;
  getOptionId?: (pokemon: T) => string;
  onFilter?: (pokemon: T) => { name: string | undefined; id: number };
  inputRef?: React.RefObject<HTMLInputElement>;
  resultsContainerRef?: React.RefObject<HTMLDivElement>;
  isShowPokemonIcon?: boolean;
  selectedPokemonIcon?: React.ReactNode;
  renderSelectedPokemonIcon?: (pokemon: T) => React.ReactNode;
  isDisable?: boolean;
  preserveSearchOnSelect?: boolean;
}

export interface IStatsTableComponent {
  className?: string;
  isLoadedForms?: boolean;
  isShowHp?: boolean;
  tier: number;
  pokemonType: PokemonType | undefined;
  statATK: number | undefined;
  statDEF: number | undefined;
  statSTA?: number;
}

interface IRowOption {
  value: string | number | React.ReactNode;
  className?: string;
  colSpan?: number;
  isSubTitle?: boolean;
}

export interface IRow {
  subRows?: IRowOption[];
  align?: string;
  className?: string;
}

export interface IColGroup {
  className?: string;
  cols?: ICol[];
}

export interface ICol {
  className?: string;
}

export interface ITableComponent {
  isTableInfo?: boolean;
  tableClass?: string;
  rows: IRow[];
  headerRows?: IRow[];
  colGroups?: IColGroup[];
}

export interface IMenuItemComponent<T> {
  item: IMenuItem<T>;
  index: number;
}

interface IDefaultOption<T> {
  label?: string | React.ReactNode;
  value?: T;
  children?: React.ReactNode;
  noPadding?: boolean;
}

export interface ITab extends IDefaultOption<number> {
  tabValue?: number;
  renderChildren?: () => React.ReactNode;
}

export interface TabPanelComponent {
  defaultValue?: number;
  value?: number;
  onChange?: (value: number) => void;
  className?: string;
  tabs: ITab[];
}

export interface IIDefaultOptionAccordion<T> extends IDefaultOption<T> {
  renderChildren?: () => React.ReactNode;
  headerActions?: React.ReactNode;
  keepMounted?: boolean;
  hideIcon?: boolean;
  footer?: React.ReactNode;
  bgHeadColor?: string;
  sxHeader?: SxProps<Theme>;
  sxSummary?: SxProps<Theme>;
  sxDetails?: SxProps<Theme>;
  sxFooter?: SxProps<Theme>;
}

export interface AccordionMuiComponent<T> {
  defaultValue?: T;
  className?: string;
  isShowAction?: boolean;
  alwaysOpen?: boolean;
  resetItemOnChange?: boolean;
  onChange?: (value: (T | T[]) | undefined, index: number) => void;
  items: IIDefaultOptionAccordion<T>[] | undefined;
  maxHeight?: number;
}

export interface IDialogAction {
  label: string;
  isClose?: boolean;
  variant?: 'contained' | 'outlined' | 'text';
  color?: 'primary' | 'secondary' | 'error' | 'warning' | 'info' | 'success' | 'tertiary';
  onClick?: () => void;
}

export interface IDialogMuiComponent {
  open?: boolean;
  keepMounted?: boolean;
  width?: Breakpoint;
  title?: React.ReactNode;
  content?: React.ReactNode;
  actions?: IDialogAction[];
  onClose?: () => void;
}

export interface IBackdropMuiComponent {
  open?: boolean;
  ariaHidden?: boolean;
  children?: React.ReactNode;
  isShowOnAbove?: boolean;
  noneCircular?: boolean;
  backgroundColor?: string;
}

export interface IStatBarComponent extends LinearProgressProps {
  tag: string;
  statsPercent: number;
  rank: number | string | undefined;
  pokemonStatsRank: IStatsRankAtk | IStatsRankDef | IStatsRankSta | IStatsRankProd | undefined;
  currentStats: number;
  optionalStats?: string;
  id?: string;
  form?: string;
  statType: TypeAction;
  isDisabled?: boolean;
  isLoading?: boolean;
  pokemonType?: PokemonType;
  onStatSelect?: (statType: TypeAction) => void;
}

export interface ITooltip extends TooltipProps {
  children: React.ReactElement;
  openOnClick?: boolean;
  id?: string;
  className?: string;
  hideBackground?: boolean;
  customStyles?: SxProps<Theme>;
  colorArrow?: string;
}
