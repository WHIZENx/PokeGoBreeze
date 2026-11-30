import LabelBadge from '../../components/Commons/Badges/LabelBadge';
import { moveDetailsUrl, type MoveApiResponse, type PreparedDetail } from '../../services/detail-route.service';
import { getApiError, getApiErrorMessage } from '../../services/api-error';
import React, { Fragment, useEffect, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';

import {
  capitalize,
  createDataRows,
  generateParamForm,
  getItemSpritePath,
  getKeyWithData,
  getWeatherDisplayName,
  splitAndCapitalize,
} from '../../utils/utils';
import { Params } from '../../utils/constants';
import { getBarCharge } from '../../utils/calculate';

import TypeBar from '../../components/Sprites/TypeBar/TypeBar';

import APIService from '../../services/api.service';
import './Move.scss';

import DoneIcon from '@mui/icons-material/Done';
import CloseIcon from '@mui/icons-material/Close';

import CircleIcon from '@mui/icons-material/Circle';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import { Alert, Checkbox, Skeleton } from '@mui/material';
import {
  BuffType,
  ColumnType,
  MaxMoveEffect,
  MaxMoveType,
  MoveType,
  TypeAction,
  TypeMove,
} from '../../enums/type.enum';
import ChargedBar from '../../components/Sprites/ChargedBar/ChargedBar';
import { BonusEffectType } from '../../core/models/combat.model';
import { IPokemonTopMove } from '../../utils/models/pokemon-top-move.model';
import PokemonTableIcon from '../../components/Sprites/PokemonTableIcon/PokemonTableIcon';
import { IMovePage } from '../models/page.model';
import useSkipStalePageRequest from '../../utils/hooks/useSkipStalePageRequest';
import { TableColumnModify } from '../../utils/models/overrides/data-table.model';
import {
  combineClasses,
  getValueOrDefault,
  isEqual,
  isNotEmpty,
  safeObjectEntries,
  toFloat,
  toFloatWithPadding,
  toNumber,
} from '../../utils/extension';
import { EqualMode } from '../../utils/enums/string.enum';
import { PokemonTypeBadge } from '../../core/enums/pokemon-type.enum';
import { LinkToTop } from '../../components/Link/LinkToTop';
import { BonusType } from '../../core/enums/bonus-type.enum';
import Candy from '../../components/Sprites/Candy/Candy';
import CircularProgressTable from '../../components/Sprites/CircularProgress/CircularProgress';
import PokemonIconType from '../../components/Sprites/PokemonIconType/PokemonIconType';
import BackdropMui from '../../components/Commons/Backdrops/BackdropMui';
import CustomDataTable from '../../components/Commons/Tables/CustomDataTable/CustomDataTable';
import { IMenuItem } from '../../components/Commons/models/menu.model';
import { useTitle } from '../../utils/hooks/useTitle';
import { TitleSEOProps } from '../../utils/models/hook.model';
import { battleStab, combatStab, combatShadowBonusAtk, getTypes } from '../../utils/helpers/options-context.helpers';
import InputReleased from '../../components/Commons/Inputs/InputReleased';
import FormControlMui from '../../components/Commons/Forms/FormControlMui';
import SelectMui from '../../components/Commons/Selects/SelectMui';
import AccordionMui from '../../components/Commons/Accordions/AccordionMui';
import { useSnackbar } from '../../contexts/snackbar.context';
import { formatMaxMoveEffect, getMaxMoveVariantLabel } from '../../utils/max-move';
import useDataStore from '../../composables/useDataStore';
import { formatPokemonDisplayName } from '../../utils/pokemon-display-name';

const nameSort = (rowA: IPokemonTopMove, rowB: IPokemonTopMove) => {
  const a = rowA.name.toLowerCase();
  const b = rowB.name.toLowerCase();
  return a === b ? 0 : a > b ? 1 : -1;
};

const numSortDps = (rowA: IPokemonTopMove, rowB: IPokemonTopMove) => {
  const a = toFloat(rowA.dps);
  const b = toFloat(rowB.dps);
  return a - b;
};

const numSortTdo = (rowA: IPokemonTopMove, rowB: IPokemonTopMove) => {
  const a = toFloat(rowA.tdo);
  const b = toFloat(rowB.tdo);
  return a - b;
};

const columns = createDataRows<TableColumnModify<IPokemonTopMove>>(
  {
    id: ColumnType.Id,
    name: 'Id',
    selector: (row) => row.num,
    sortable: true,
    minWidth: '40px',
  },
  {
    id: ColumnType.Name,
    name: 'Name',
    selector: (row) => (
      <LinkToTop
        to={`/pokemon/${row.num}${generateParamForm(row.form, row.pokemonType)}`}
        className="tw-inline-flex tw-items-center tw-gap-2"
      >
        <span className="tw-relative tw-inline-flex tw-items-center tw-justify-center">
          <PokemonIconType pokemonType={row.pokemonType} size={24} className="!tw-bottom-0 !tw-right-0 tw-z-1">
            <PokemonTableIcon {...row} />
          </PokemonIconType>
        </span>
        <span>{formatPokemonDisplayName(row.name)}</span>
      </LinkToTop>
    ),
    sortable: true,
    minWidth: '250px',
    sortFunction: nameSort,
  },
  {
    id: ColumnType.Type,
    name: 'Type',
    selector: (row) => (
      <>
        {row.moveType !== MoveType.None && (
          <span
            className={combineClasses(
              'type-icon-small ic',
              `${getKeyWithData(MoveType, row.moveType)?.toLowerCase()}-ic`
            )}
          >
            {getKeyWithData(MoveType, row.moveType)}
          </span>
        )}
      </>
    ),
    minWidth: '100px',
  },
  {
    id: ColumnType.DPS,
    name: 'DPS',
    selector: (row) => toFloatWithPadding(row.dps, 2),
    sortable: true,
    sortFunction: numSortDps,
    minWidth: '90px',
  },
  {
    id: ColumnType.TDO,
    name: 'TDO',
    selector: (row) => toFloatWithPadding(row.tdo, 2),
    sortable: true,
    sortFunction: numSortTdo,
    minWidth: '90px',
  }
);

const maxMoveColumns = columns.filter((column) => column.id !== ColumnType.DPS && column.id !== ColumnType.TDO);

const Move = (props: IMovePage & { preparedDetail?: PreparedDetail<MoveApiResponse> }) => {
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { optionsData } = useDataStore();

  const initialDetail = useRef(props.preparedDetail);
  const prepared = props.preparedDetail?.data;
  const requestedMoveType = searchParams.get(Params.MoveType)?.toLowerCase();
  const previousRequestedType = useRef(requestedMoveType);
  const [move, setMove] = useState(prepared?.data.move);
  const [loadError, setLoadError] = useState<string>();
  const [releasedGO, setReleaseGO] = useState(true);
  const [isMatch, setIsMatch] = useState(false);
  const [topListFilter, setTopListFilter] = useState<IPokemonTopMove[]>(prepared?.data.topPokemon ?? []);
  const [moveType, setMoveType] = useState<string | undefined>(
    prepared ? (prepared.data.move.isMultipleWithType ? prepared.meta.resolvedType : undefined) : requestedMoveType
  );
  const [progress, setProgress] = useState(Boolean(prepared));
  const [totalRows, setTotalRows] = useState(prepared?.meta.total ?? 0);
  const [page, setPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState({ field: 'dps', order: 'desc' as 'asc' | 'desc' });
  const [resetPaginationToggle, setResetPaginationToggle] = useState(false);
  const latestRequestRef = useRef(0);
  const skipResolvedMoveTypeRequestRef = useRef(false);

  const { showSnackbar } = useSnackbar();

  const menuItems = createDataRows<IMenuItem<IPokemonTopMove>>(
    {
      label: (
        <InputReleased
          releasedGO={releasedGO}
          setReleaseGO={(check) => setReleaseGO(check)}
          isAvailable={releasedGO}
          inputMode={'checkbox'}
        />
      ),
    },
    {
      label: (
        <FormControlMui
          control={<Checkbox checked={isMatch} onChange={(_, check) => setIsMatch(check)} />}
          label="Match Pokémon"
        />
      ),
    }
  );

  const weatherEffective = safeObjectEntries(optionsData.weatherBoost).find(([, types]) =>
    types.some((type) => isEqual(type, move?.type, EqualMode.IgnoreCaseSensitive))
  )?.[0];
  const pveStab = battleStab();
  const pvpStab = combatStab();
  const shadowAttack = combatShadowBonusAtk();
  const weatherAttack = optionsData.weatherBonus.attackBonusMultiplier || 1;
  const turnDurationSeconds = optionsData.combatOptions.turnDurationSeconds || 0.5;
  const pvpDurationSeconds = move
    ? move.typeMove === TypeMove.Fast
      ? Math.max(1, move.pvpTurns ?? Math.ceil(move.durationMs / (turnDurationSeconds * 1000))) * turnDurationSeconds
      : turnDurationSeconds
    : 0;
  const pvpTurns = move
    ? move.typeMove === TypeMove.Fast
      ? Math.max(1, move.pvpTurns ?? Math.ceil(move.durationMs / (turnDurationSeconds * 1000)))
      : 1
    : 0;

  const [titleProps, setTitleProps] = useState<TitleSEOProps>({
    title: 'Move - Information',
    description:
      'Comprehensive database of Pokémon GO moves. Find detailed information about Fast and Charged moves, power, energy, DPS, and more.',
    keywords: [
      'Pokémon GO',
      'moves',
      'fast moves',
      'charged moves',
      'PVP moves',
      'move stats',
      'move database',
      'PokéGO Breeze',
    ],
  });

  useTitle(titleProps);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [searchTerm]);

  useEffect(() => {
    if (previousRequestedType.current !== requestedMoveType) {
      previousRequestedType.current = requestedMoveType;
      setMoveType(requestedMoveType);
    }
  }, [requestedMoveType]);

  useEffect(() => {
    setPage(1);
    setResetPaginationToggle((value) => !value);
  }, [params.id, props.id, moveType, releasedGO, isMatch, debouncedSearch]);

  const skipStalePageRequest = useSkipStalePageRequest(
    page,
    JSON.stringify([params.id, props.id, moveType, releasedGO, isMatch, debouncedSearch])
  );

  useEffect(() => {
    if (skipResolvedMoveTypeRequestRef.current) {
      skipResolvedMoveTypeRequestRef.current = false;
      return;
    }
    if (skipStalePageRequest) {
      return;
    }
    const key = String(params.id ?? props.id ?? '').trim();
    if (!key) {
      return;
    }
    const handleError = (error: unknown) => {
      const message = getApiErrorMessage(error, 'Unable to load this move.');
      setMove(undefined);
      setTopListFilter([]);
      setTotalRows(0);
      setLoadError(message);
      showSnackbar(message, 'error');
      if (getApiError(error).status === 404) {
        setTitleProps({
          title: `#${key} - Not Found`,
          description: 'The requested move could not be found. Please check the move ID and try again.',
          keywords: ['Pokémon GO', 'move not found', 'error', 'PokéGO Breeze'],
        });
      }
    };
    const initial = initialDetail.current;
    if (initial) {
      initialDetail.current = undefined;
      if (!initial.data) {
        handleError(initial.error);
        setProgress(true);
      }
      return;
    }
    const requestId = ++latestRequestRef.current;
    const controller = new AbortController();
    setLoadError(undefined);
    setProgress(false);
    APIService.getFetchUrl<MoveApiResponse>(
      moveDetailsUrl({
        key,
        type: moveType,
        released: releasedGO,
        match: isMatch,
        q: debouncedSearch,
        sort: sort.field,
        order: sort.order,
        page,
        limit: rowsPerPage,
      }),
      { signal: controller.signal }
    )
      .then(({ data }) => {
        if (controller.signal.aborted || requestId !== latestRequestRef.current) {
          return;
        }
        setMove(data.data.move);
        const resolvedMoveType = data.data.move.isMultipleWithType ? data.meta.resolvedType : undefined;
        if (moveType !== resolvedMoveType) {
          skipResolvedMoveTypeRequestRef.current = true;
          setMoveType(resolvedMoveType);
        }
        setTopListFilter(data.data.topPokemon);
        setTotalRows(data.meta.total);
      })
      .catch((error) => {
        if (!controller.signal.aborted && requestId === latestRequestRef.current && !APIService.isCancel(error)) {
          handleError(error);
        }
      })
      .finally(() => {
        if (!controller.signal.aborted && requestId === latestRequestRef.current) {
          setProgress(true);
        }
      });
    return () => controller.abort();
  }, [
    params.id,
    props.id,
    moveType,
    releasedGO,
    isMatch,
    debouncedSearch,
    sort,
    page,
    rowsPerPage,
    skipStalePageRequest,
  ]);

  useEffect(() => {
    if (move) {
      const moveName = splitAndCapitalize(move.name.toLowerCase(), '_', ' ');
      const moveTypeName = capitalize(move.type);
      const moveCategory =
        move.typeMove === TypeMove.Fast ? 'Fast' : move.typeMove === TypeMove.Max ? 'Max' : 'Charged';
      setTitleProps({
        title: `${moveName} - ${moveTypeName} ${moveCategory} Move | PokéGO Breeze`,
        description:
          move.typeMove === TypeMove.Max
            ? `${moveName} is a ${moveTypeName}-type Max Move in Pokémon GO (#${move.track}). View its Max Battle effects by move level and eligible Pokémon.`
            : `${moveName} is a ${moveTypeName}-type ${moveCategory} move in Pokémon GO (#${move.track}). View power, energy cost, DPS, and which Pokémon can learn it.`,
        keywords: [
          'Pokémon GO',
          moveName,
          `${moveTypeName} type`,
          `${moveCategory} move`,
          'move stats',
          'battle moves',
          'PokéGO Breeze',
        ],
        image: APIService.getTypeHqSprite(move.type),
      });
    }
  }, [move]);

  const renderBonus = (bonusType: BonusType | undefined, value: string | number | string[]) => {
    if (
      isEqual(bonusType, BonusType.SpaceBonus) ||
      isEqual(bonusType, BonusType.SlowFreezeBonus) ||
      isEqual(bonusType, BonusType.AttackDefenseBonus) ||
      isEqual(bonusType, BonusType.MaxMoveBonus)
    ) {
      return value;
    } else if (isEqual(bonusType, BonusType.TimeBonus)) {
      return (
        <div className="tw-flex tw-flex-wrap tw-gap-2">
          {getValueOrDefault<string[]>(Array, value as string[]).map((item) => renderReward(item))}
        </div>
      );
    }
    return renderReward(value as string);
  };

  const renderReward = (itemName: string) => (
    <div className="tw-flex tw-items-center tw-flex-col">
      <div className="tw-w-9">
        <img alt="Icon Item" className="sprite-type" src={getItemSpritePath(itemName)} />
      </div>
      <span className="caption">{splitAndCapitalize(itemName?.toString().replace('ITEM_', ''), '_', ' ')}</span>
    </div>
  );

  if (loadError) {
    return (
      <Alert severity="error" className="tw-container tw-mt-4">
        {loadError}
      </Alert>
    );
  }

  return (
    <div className={combineClasses('tw-pb-3 poke-container', props.id ? '' : 'tw-container')}>
      {move ? (
        <div className="tw-flex tw-flex-col tw-gap-2">
          <div className="!tw-h-full head-box tw-flex tw-flex-wrap tw-items-center">
            <h1 className="text-move">
              <b>{splitAndCapitalize(move.name.toLowerCase(), '_', ' ')}</b>
            </h1>
            <TypeBar type={move.type} />
          </div>
          {move.isMultipleWithType && (
            <SelectMui
              formClassName="tw-mt-2"
              formSx={{ width: 250 }}
              onChangeSelect={(value) => {
                const type = value.toLowerCase();
                setSearchParams((currentSearchParams) => {
                  const nextSearchParams = new URLSearchParams(currentSearchParams);
                  nextSearchParams.set(Params.MoveType, type);
                  return nextSearchParams;
                });
                setMoveType(type);
              }}
              value={moveType}
              menuItems={getTypes()
                .filter(
                  (type) =>
                    !isEqual(
                      type,
                      getKeyWithData(PokemonTypeBadge, PokemonTypeBadge.Fairy),
                      EqualMode.IgnoreCaseSensitive
                    )
                )
                .map((value) => ({
                  value,
                  label: splitAndCapitalize(value, /(?=[A-Z])/, ' '),
                }))}
            />
          )}
        </div>
      ) : (
        <div className="slide-container !tw-px-0 !tw-pb-0 !tw-w-full tw-h-18">
          <Skeleton variant="rectangular" animation="wave" className="!tw-w-full !tw-h-full" />
        </div>
      )}
      <hr />
      <div className="row !tw-m-0">
        <div className="col !tw-p-0">
          <table className="table-info move-table">
            <thead className="tw-text-center">
              <tr>
                <th colSpan={3}>{`Stats ${splitAndCapitalize(move?.name.toLowerCase(), '_', ' ')} in Pokémon GO`}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>ID</td>
                <td colSpan={2}>
                  <b>{move && `#${move.track}`}</b>
                </td>
              </tr>
              <tr>
                <td>Name</td>
                <td colSpan={2}>
                  <b>{splitAndCapitalize(move?.name.toLowerCase(), '_', ' ')}</b>
                </td>
              </tr>
              <tr>
                <td>Type</td>
                <td colSpan={2}>
                  {move && (
                    <div className={combineClasses('type-icon-small tw-w-fit', move.type?.toLowerCase())}>
                      {capitalize(move.type)}
                    </div>
                  )}
                </td>
              </tr>
              <tr>
                <td>Move Type</td>
                <td colSpan={2}>
                  <b>{move && `${getKeyWithData(TypeMove, move.typeMove)} Move`}</b>
                </td>
              </tr>
              {move?.typeMove === TypeMove.Max && move.maxMoveType && (
                <Fragment>
                  <tr>
                    <td>Max Move Type</td>
                    <td colSpan={2}>
                      <b>{getKeyWithData(MaxMoveType, move.maxMoveType)}</b>
                    </td>
                  </tr>
                  <tr>
                    <td>Max Move Variant</td>
                    <td colSpan={2}>
                      <b>{getMaxMoveVariantLabel(move)}</b>
                    </td>
                  </tr>
                  <tr>
                    <td>Battle Availability</td>
                    <td colSpan={2}>
                      <b>Max Battles only</b>
                      <span className="caption tw-block">Unavailable in Trainer Battles and GO Battle League</span>
                    </td>
                  </tr>
                </Fragment>
              )}
              {move?.isMegaAttack && (
                <Fragment>
                  <tr>
                    <td>Battle Availability</td>
                    <td colSpan={2}>
                      <b>Mega Evolution only</b>
                    </td>
                  </tr>
                  <tr>
                    <td>Mega Level Power</td>
                    <td colSpan={2}>
                      <b>
                        {(move.megaLevelPowerMultipliers ?? [])
                          .map((multiplier, index) => `${['Base', 'High', 'Max', 'Super Max'][index]} ×${multiplier}`)
                          .join(' · ')}
                      </b>
                    </td>
                  </tr>
                </Fragment>
              )}
              <tr>
                <td>Weather Boosts</td>
                <td colSpan={2}>
                  {weatherEffective ? (
                    <div className="tw-flex tw-items-center tw-gap-2">
                      <img
                        className="img-type-icon"
                        height={25}
                        alt={`${getWeatherDisplayName(weatherEffective)} weather`}
                        src={APIService.getWeatherIconSprite(weatherEffective)}
                      />
                      <span className="caption">{getWeatherDisplayName(weatherEffective)}</span>
                    </div>
                  ) : (
                    <span className="caption">Weather mapping unavailable</span>
                  )}
                </td>
              </tr>
              {move?.typeMove === TypeMove.Max ? (
                <Fragment>
                  <tr className="tw-text-center">
                    <td className="table-sub-header" colSpan={3}>
                      Max Battle Stats
                    </td>
                  </tr>
                  {move.maxMoveLevels?.map((value, index) => (
                    <tr key={`max-level-${index + 1}`}>
                      <td>
                        Max Move Level {index + 1}
                        {index === 3 && (
                          <LabelBadge tone="accent" className="tw-ml-1">
                            Dynamax Cannon Adventure Effect
                          </LabelBadge>
                        )}
                      </td>
                      <td colSpan={2}>
                        {formatMaxMoveEffect(move, value)}
                        {move.maxMoveEffect === MaxMoveEffect.Power && ' power'}
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ) : (
                <Fragment>
                  <tr className="tw-text-center">
                    <td className="table-sub-header" colSpan={3}>
                      PVE Stats
                    </td>
                  </tr>
                  <tr>
                    <td>PVE Power</td>
                    <td colSpan={2}>{move?.pvePower}</td>
                  </tr>
                  <tr>
                    <td>
                      Scaled PVE Power
                      <LabelBadge tone="accent" className="tw-ml-1">
                        STAB + Weather + Shadow
                      </LabelBadge>
                    </td>
                    <td colSpan={2}>
                      {move && (
                        <div className="tw-flex tw-items-center tw-gap-1">
                          <span>{toFloatWithPadding(move.pvePower * pveStab * weatherAttack * shadowAttack, 2)}</span>
                        </div>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td>PVE Energy</td>
                    <td colSpan={2}>
                      {toNumber(move?.pveEnergy) > 0 && '+'}
                      {move?.pveEnergy}
                    </td>
                  </tr>
                  {move?.typeMove === TypeMove.Charged && (
                    <tr>
                      <td>PVE Bar Charged</td>
                      <td colSpan={2}>
                        <ChargedBar barCount={getBarCharge(move.pveEnergy, true)} color={move.type?.toLowerCase()} />
                      </td>
                    </tr>
                  )}
                  <tr className="tw-text-center">
                    <td className="table-sub-header" colSpan={3}>
                      PVP Stats
                    </td>
                  </tr>
                  <tr>
                    <td>PVP Power</td>
                    <td colSpan={2}>{move?.pvpPower}</td>
                  </tr>
                  <tr>
                    <td>
                      PVP Power
                      <LabelBadge tone="accent" className="tw-ml-1">
                        STAB + Shadow
                      </LabelBadge>
                    </td>
                    <td colSpan={2}>
                      {move && (
                        <div className="tw-flex tw-items-center tw-gap-1">
                          <span>{toFloatWithPadding(move.pvpPower * pvpStab * shadowAttack, 2)}</span>
                        </div>
                      )}
                    </td>
                  </tr>
                  <tr>
                    <td>PVP Energy</td>
                    <td colSpan={2}>
                      {toNumber(move?.pvpEnergy) > 0 && '+'}
                      {move?.pvpEnergy}
                    </td>
                  </tr>
                  {move?.typeMove === TypeMove.Charged && (
                    <tr>
                      <td>PVP Bar Charged</td>
                      <td colSpan={2}>
                        <ChargedBar barCount={getBarCharge(move.pvpEnergy)} color={move.type?.toLowerCase()} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              )}
              {isNotEmpty(move?.buffs) && (
                <Fragment>
                  <tr className="tw-text-center">
                    <td className="table-sub-header" colSpan={3}>
                      PVP Buffs
                    </td>
                  </tr>
                  {move?.buffs.map((value, index) => (
                    <tr key={index}>
                      <td className="target-buff">
                        <CircleIcon className="!tw-text-[4px]" /> {getKeyWithData(BuffType, value.target)}
                      </td>
                      <td>
                        {value.power > 0 ? <ArrowUpwardIcon color="success" /> : <ArrowDownwardIcon color="error" />}
                        <span className="tw-inline-block caption">
                          {value.type === TypeAction.Atk ? 'Attack ' : 'Defense '}
                          <span
                            className={combineClasses(
                              'buff-power',
                              value.power > 0 ? '!tw-text-success' : '!tw-text-error'
                            )}
                          >
                            <b>
                              {value.power > 0 && '+'}
                              {value.power}
                            </b>
                          </span>
                        </span>
                      </td>
                      <td className="tw-text-default">{toNumber(value.buffChance) * 100}%</td>
                    </tr>
                  ))}
                </Fragment>
              )}

              <tr className="tw-text-center">
                <td className="table-sub-header" colSpan={3}>
                  Other Stats
                </td>
              </tr>
              <tr>
                <td>Animation Duration</td>
                <td colSpan={2}>{move && `${move.durationMs} ms (${move.durationMs / 1000} sec)`}</td>
              </tr>
              <tr>
                <td>Damage Start Window</td>
                <td colSpan={2}>{move && `${move.damageWindowStartMs} ms (${move.damageWindowStartMs / 1000} sec)`}</td>
              </tr>
              <tr>
                <td>Damage End Window</td>
                <td colSpan={2}>{move && `${move.damageWindowEndMs} ms (${move.damageWindowEndMs / 1000} sec)`}</td>
              </tr>
              <tr>
                <td>Critical Chance</td>
                <td colSpan={2}>{move && `${move.criticalChance * 100}%`}</td>
              </tr>
              <tr className="tw-text-center">
                <td className="table-sub-header" colSpan={3}>
                  Effect
                </td>
              </tr>
              <tr>
                <td>Sound</td>
                <td colSpan={2}>
                  {move?.sound ? (
                    <audio className="tw-flex tw-w-full tw-h-7.5" controls preload="none">
                      <source src={APIService.getSoundMove(move.sound)} type="audio/wav" />
                      Your browser does not support the audio element.
                    </audio>
                  ) : (
                    <span>Unavailable</span>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <div className="col !tw-p-0">
          <table className="table-info move-damage-table">
            <thead className="tw-text-center">
              <tr>
                <th colSpan={2}>
                  {move?.typeMove === TypeMove.Max
                    ? `Pokémon with ${splitAndCapitalize(move?.name.toLowerCase(), '_', ' ')}`
                    : `${splitAndCapitalize(move?.name.toLowerCase(), '_', ' ')} Move Rates`}
                </th>
              </tr>
            </thead>
            <tbody>
              {move && move.typeMove !== TypeMove.Max && (
                <Fragment>
                  <tr className="tw-text-center">
                    <td className="table-sub-header" colSpan={2}>
                      PVE Stats
                    </td>
                  </tr>
                  <tr>
                    <td>PVE Power / Second</td>
                    <td>{move && `${toFloatWithPadding(move.pvePower / (move.durationMs / 1000), 2)}`}</td>
                  </tr>
                  <tr>
                    <td>
                      PVE Power / Second
                      <LabelBadge tone="info" className="tw-ml-1">
                        STAB
                      </LabelBadge>
                    </td>
                    <td>{move && `${toFloatWithPadding((move.pvePower * pveStab) / (move.durationMs / 1000), 2)}`}</td>
                  </tr>
                  <tr>
                    <td>
                      PVE Power / Second
                      <LabelBadge tone="info" className="tw-ml-1">
                        STAB + Weather
                      </LabelBadge>
                    </td>
                    <td>
                      {move &&
                        `${toFloatWithPadding((move.pvePower * pveStab * weatherAttack) / (move.durationMs / 1000), 2)}`}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      PVE Power / Second
                      <LabelBadge tone="accent" className="tw-ml-1">
                        STAB + Weather + Shadow Bonus
                      </LabelBadge>
                    </td>
                    <td>
                      {move &&
                        `${toFloatWithPadding((move.pvePower * pveStab * weatherAttack * shadowAttack) / (move.durationMs / 1000), 2)}`}
                    </td>
                  </tr>
                  {move?.typeMove === TypeMove.Fast && (
                    <tr>
                      <td>EPS</td>
                      <td>{move && `${toFloatWithPadding(move.pveEnergy / (move.durationMs / 1000), 2)}`}</td>
                    </tr>
                  )}
                  <tr className="tw-text-center">
                    <td className="table-sub-header" colSpan={2}>
                      PVP Stats
                    </td>
                  </tr>
                  {move?.typeMove === TypeMove.Fast ? (
                    <Fragment>
                      <tr>
                        <td>Turns</td>
                        <td>{pvpTurns}</td>
                      </tr>
                      <tr>
                        <td>Damage / Turn</td>
                        <td>{toFloatWithPadding(move.pvpPower / pvpTurns, 2)}</td>
                      </tr>
                      <tr>
                        <td>Energy / Turn</td>
                        <td>{toFloatWithPadding(move.pvpEnergy / pvpTurns, 2)}</td>
                      </tr>
                      <tr>
                        <td>Damage / Sec</td>
                        <td>{toFloatWithPadding(move.pvpPower / pvpDurationSeconds, 2)}</td>
                      </tr>
                      <tr>
                        <td>
                          Damage / Sec
                          <LabelBadge tone="accent" className="tw-ml-1">
                            STAB + Shadow
                          </LabelBadge>
                        </td>
                        <td>{toFloatWithPadding((move.pvpPower * pvpStab * shadowAttack) / pvpDurationSeconds, 2)}</td>
                      </tr>
                    </Fragment>
                  ) : (
                    <tr>
                      <td>Damage / Energy</td>
                      <td>{toFloatWithPadding(move.pvpPower / Math.abs(move.pvpEnergy), 2)}</td>
                    </tr>
                  )}
                </Fragment>
              )}
              {move?.bonus && (
                <tr>
                  <td className="table-sub-header !tw-p-0" colSpan={2}>
                    <AccordionMui
                      defaultValue={0}
                      items={[
                        {
                          value: 0,
                          noPadding: true,
                          label: 'Bonus Combat',
                          children: (
                            <table className="bonus-combat-table tw-w-full">
                              <tbody>
                                <tr>
                                  <td>Bonus Type</td>
                                  <td colSpan={2}>
                                    {splitAndCapitalize(
                                      getKeyWithData(BonusType, move.bonus.bonusType),
                                      /(?=[A-Z])/,
                                      ' '
                                    )}
                                  </td>
                                </tr>
                                <tr>
                                  <td>Duration</td>
                                  <td colSpan={2}>{`${move.bonus.durationMs} ms (${
                                    move.bonus.durationMs / 1000
                                  } sec)`}</td>
                                </tr>
                                <tr>
                                  <td>Extra Duration</td>
                                  <td colSpan={2}>{`${move.bonus.extraDurationMs} ms (${
                                    move.bonus.extraDurationMs / 1000
                                  } sec)`}</td>
                                </tr>
                                <tr>
                                  <td>Multi Use</td>
                                  <td colSpan={2}>
                                    {move.bonus.enableMultiUse ? (
                                      <DoneIcon color="success" />
                                    ) : (
                                      <CloseIcon color="error" />
                                    )}
                                  </td>
                                </tr>
                                <tr>
                                  <td>None Combat</td>
                                  <td colSpan={2}>
                                    {move.bonus.enableNonCombatMove ? (
                                      <DoneIcon color="success" />
                                    ) : (
                                      <CloseIcon color="error" />
                                    )}
                                  </td>
                                </tr>
                                <tr>
                                  <td>Cost</td>
                                  <td className="table-bonus-cost">
                                    <Candy id={0} /> {move.bonus.cost.candyCost}
                                  </td>
                                  <td className="table-bonus-cost">
                                    <div className="tw-inline-flex tw-justify-center tw-w-5">
                                      <img
                                        alt="Image Stardust"
                                        height={20}
                                        src={APIService.getItemSprite('stardust_painted')}
                                      />
                                    </div>
                                    {move.bonus.cost.stardustCost}
                                  </td>
                                </tr>
                                {safeObjectEntries<BonusEffectType>(move.bonus.bonusEffect).map(([k, v], i) => (
                                  <Fragment key={i}>
                                    <tr>
                                      <td colSpan={3} className="tw-text-center">
                                        Bonus Effect
                                        <LabelBadge tone="accent" className="tw-ml-1">
                                          {splitAndCapitalize(k, /(?=[A-Z])/, ' ')}
                                        </LabelBadge>
                                      </td>
                                    </tr>
                                    {k === 'attackDefenseBonus' && move.bonus?.bonusEffect.attackDefenseBonus ? (
                                      move.bonus?.bonusEffect.attackDefenseBonus.attributes.map((attr, index) => (
                                        <tr key={index}>
                                          <td>
                                            {attr.attackMultiplier !== undefined
                                              ? 'Attack multiplier'
                                              : 'Defense multiplier'}
                                            <span className="caption">
                                              (
                                              {attr.combatTypes
                                                .map((type) => capitalize(type.replace('COMBAT_TYPE_', '')))
                                                .join(', ')}
                                              )
                                            </span>
                                          </td>
                                          <td colSpan={2}>
                                            {renderBonus(
                                              move.bonus?.bonusType,
                                              `x${attr.attackMultiplier ?? attr.defenseMultiplier}`
                                            )}
                                          </td>
                                        </tr>
                                      ))
                                    ) : k === 'maxMoveBonus' && move.bonus?.bonusEffect.maxMoveBonus ? (
                                      <Fragment>
                                        <tr>
                                          <td>All Max Move levels</td>
                                          <td colSpan={2}>
                                            +{move.bonus?.bonusEffect.maxMoveBonus.numAllMaxMoveLevelIncrease}
                                          </td>
                                        </tr>
                                        {move.bonus?.bonusEffect.maxMoveBonus.excludedPokedexIds?.length ? (
                                          <tr>
                                            <td>Excluded Pokémon</td>
                                            <td colSpan={2}>
                                              {move.bonus.bonusEffect.maxMoveBonus.excludedPokedexIds
                                                .map((id) => splitAndCapitalize(id.toLowerCase(), '_', ' '))
                                                .join(', ')}
                                            </td>
                                          </tr>
                                        ) : null}
                                      </Fragment>
                                    ) : (
                                      safeObjectEntries<number | string[] | string>(v).map(([key, value], j) => (
                                        <tr key={j}>
                                          <td>{splitAndCapitalize(key, /(?=[A-Z])/, ' ')}</td>
                                          <td colSpan={2}>{renderBonus(move.bonus?.bonusType, value)}</td>
                                        </tr>
                                      ))
                                    )}
                                  </Fragment>
                                ))}
                              </tbody>
                            </table>
                          ),
                        },
                      ]}
                    />
                  </td>
                </tr>
              )}
              <tr className="tw-text-center">
                <td className="table-sub-header" colSpan={2}>
                  <div className="input-group tw-items-center tw-justify-center">
                    <span>{`Top Pokémon in move ${splitAndCapitalize(move?.name.toLowerCase(), '_', ' ')}`}</span>
                  </div>
                </td>
              </tr>
              <tr>
                <td className="table-top-of-move !tw-p-0" colSpan={2}>
                  <CustomDataTable
                    className="table-top-of-move-container"
                    customColumns={move?.typeMove === TypeMove.Max ? maxMoveColumns : columns}
                    data={topListFilter}
                    pagination
                    paginationServer
                    paginationTotalRows={totalRows}
                    paginationResetDefaultPage={resetPaginationToggle}
                    paginationPerPage={rowsPerPage}
                    defaultSortFieldId={move?.typeMove === TypeMove.Max ? ColumnType.Name : ColumnType.DPS}
                    defaultSortAsc={false}
                    sortServer
                    onSort={(column, direction) => {
                      const field =
                        column.id === ColumnType.Id
                          ? 'num'
                          : column.id === ColumnType.Name
                            ? 'name'
                            : column.id === ColumnType.TDO
                              ? 'tdo'
                              : 'dps';
                      setSort({ field, order: direction === 'asc' ? 'asc' : 'desc' });
                      setPage(1);
                      setResetPaginationToggle((value) => !value);
                    }}
                    onChangePage={setPage}
                    onChangeRowsPerPage={(currentRowsPerPage, currentPage) => {
                      setRowsPerPage(currentRowsPerPage);
                      setPage(currentPage);
                    }}
                    highlightOnHover
                    striped
                    fixedHeader
                    fixedHeaderScrollHeight="35vh"
                    progressPending={!progress && !isNotEmpty(topListFilter)}
                    progressComponent={<CircularProgressTable />}
                    isShowSearch
                    inputPlaceholder="Search Pokémon Name or ID"
                    onSearchTermChange={setSearchTerm}
                    debounceTime={300}
                    menuItems={menuItems}
                  />
                  <BackdropMui open={!progress && isNotEmpty(topListFilter)} isShowOnAbove={false} />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Move;
