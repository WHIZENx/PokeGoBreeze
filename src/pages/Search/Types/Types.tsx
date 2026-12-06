import { useSnackbar } from '../../../contexts/snackbar.context';
import { getApiErrorMessage } from '../../../services/api/api-error';
import React, { useState, useEffect, useRef } from 'react';
import APIService from '../../../services/api/api.service';
import {
  camelCase,
  capitalize,
  createDataRows,
  generateParamForm,
  getItemSpritePath,
  splitAndCapitalize,
} from '../../../utils/helpers/utils';
import './Types.scss';
import { computeBgType } from '../../../utils/helpers/compute';
import { ColumnType, PokemonType } from '../../../enums/type.enum';
import { IPokemonData } from '../../../core/models/pokemon.model';
import { ICombat } from '../../../core/models/combat.model';
import { TableColumnModify } from '../../../utils/models/overrides/data-table.model';
import { combineClasses, getPropertyName, getValueOrDefault, toNumber } from '../../../utils/extensions/extension';
import { ItemName } from '../../News/enums/item-type.enum';
import { LinkToTop } from '../../../components/Link/LinkToTop';
import IconType from '../../../components/Sprites/Icon/Type/Type';
import { IStyleSheetData } from '../../models/page.model';
import CustomDataTable from '../../../components/Commons/Tables/CustomDataTable/CustomDataTable';
import { useTitle } from '../../../utils/hooks/useTitle';
import { TitleSEOProps } from '../../../utils/models/hook.model';
import { getTypeEffective } from '../../../utils/helpers/options-context.helpers';
import SelectTypeComponent from '../../../components/Commons/Selects/SelectType';
import InputReleased from '../../../components/Commons/Inputs/InputReleased';
import TabsPanel from '../../../components/Commons/Tabs/TabsPanel';
import useSkipStalePageRequest from '../../../utils/hooks/useSkipStalePageRequest';
import { formatMaxMoveLevelSummary, getMaxMoveVariantLabel } from '../../../utils/battle/max-move';
import PokemonTableIcon from '../../../components/Sprites/PokemonTableIcon/PokemonTableIcon';
import PokemonIconType from '../../../components/Sprites/PokemonIconType/PokemonIconType';
import { Params } from '../../../utils/configs/constants';
import { formatPokemonDisplayName } from '../../../utils/pokemon/pokemon-display-name';

const nameSort = (rowA: IPokemonData | ICombat, rowB: IPokemonData | ICombat) => {
  const a = getValueOrDefault(String, rowA.name.toLowerCase());
  const b = getValueOrDefault(String, rowB.name.toLowerCase());
  return a === b ? 0 : a > b ? 1 : -1;
};

const columnPokemon = createDataRows<TableColumnModify<IPokemonData>>(
  {
    id: ColumnType.Id,
    name: 'ID',
    selector: (row) => row.num,
    sortable: true,
    width: '100px',
  },
  {
    id: ColumnType.Name,
    name: 'Pokémon Name',
    selector: (row) => (
      <LinkToTop
        to={`/pokemon/${row.num}${generateParamForm(row.form, row.pokemonType)}`}
        title={`#${row.num} ${formatPokemonDisplayName(row.name)}`}
      >
        <span className="tw-relative tw-mr-2 tw-inline-flex tw-items-center">
          <PokemonIconType pokemonType={row.pokemonType} size={24} className="!tw-bottom-0 !tw-right-0 tw-z-1">
            <PokemonTableIcon {...row} />
          </PokemonIconType>
        </span>
        {formatPokemonDisplayName(row.name)}
      </LinkToTop>
    ),
    sortable: true,
    minWidth: '300px',
    sortFunction: nameSort,
  },
  {
    id: ColumnType.Type,
    name: 'Type(s)',
    selector: (row) =>
      row.types.map((value, index) => (
        <IconType
          key={index}
          width={25}
          height={25}
          className="tw-mr-2"
          alt="Pokémon GO Type Logo"
          title={capitalize(value)}
          type={value}
        />
      )),
    width: '150px',
  },
  {
    id: ColumnType.Atk,
    name: 'ATK',
    selector: (row) => row.statsGO.atk,
    sortable: true,
    width: '100px',
  },
  {
    id: ColumnType.Def,
    name: 'DEF',
    selector: (row) => row.statsGO.def,
    sortable: true,
    width: '100px',
  },
  {
    id: ColumnType.Sta,
    name: 'STA',
    selector: (row) => row.statsGO.sta,
    sortable: true,
    width: '100px',
  }
);

const columnMove = createDataRows<TableColumnModify<ICombat>>(
  {
    id: ColumnType.Type,
    name: 'ID',
    selector: (row) => row.track,
    sortable: true,
    width: '100px',
  },
  {
    id: ColumnType.Name,
    name: 'Move Name',
    selector: (row) => (
      <LinkToTop
        className="tw-flex tw-items-center"
        to={`/move/${row.track}${row.isMultipleWithType && row.type ? `?${Params.MoveType}=${row.type.toLowerCase()}` : ''}`}
        title={`${splitAndCapitalize(row.name, '_', ' ')}`}
      >
        {splitAndCapitalize(row.name, '_', ' ')}
      </LinkToTop>
    ),
    sortable: true,
    minWidth: '300px',
    sortFunction: nameSort,
  },
  {
    id: ColumnType.PowerPVE,
    name: 'Power PVE',
    selector: (row) => row.pvePower,
    sortable: true,
    width: '120px',
  },
  {
    id: ColumnType.PowerPVP,
    name: 'Power PVP',
    selector: (row) => row.pvpPower,
    sortable: true,
    width: '120px',
  },
  {
    id: ColumnType.EnergyPVE,
    name: 'Energy PVE',
    selector: (row) => `${row.pveEnergy > 0 ? '+' : ''}${row.pveEnergy}`,
    sortable: true,
    width: '120px',
  },
  {
    id: ColumnType.EnergyPVP,
    name: 'Energy PVP',
    selector: (row) => `${row.pvpEnergy > 0 ? '+' : ''}${row.pvpEnergy}`,
    sortable: true,
    width: '120px',
  }
);

const columnMaxMove = createDataRows<TableColumnModify<ICombat>>(
  ...columnMove.slice(0, 2),
  {
    id: 'maxMoveVariant',
    name: 'Max Move Type',
    selector: (row) => getMaxMoveVariantLabel(row),
    width: '170px',
  },
  {
    id: ColumnType.Power,
    name: 'Level 1 / 2 / 3 / 4',
    selector: (row) => formatMaxMoveLevelSummary(row),
    sortable: true,
    minWidth: '230px',
  }
);

const TYPE_RESULTS_PER_PAGE = 25;

type TypeResultKind = 'pokemon-single' | 'pokemon-dual' | 'fast' | 'charged' | 'max';

interface TypeCounts {
  pokemon: number;
  typedPokemon: number;
  singlePokemon: number;
  dualPokemon: number;
  fastMoves: number;
  typedFastMoves: number;
  chargedMoves: number;
  typedChargedMoves: number;
  maxMoves: number;
  typedMaxMoves: number;
}

interface TypePage<T> {
  data: T[];
  meta: { total: number; counts: TypeCounts };
}

const typeSortField = (kind: TypeResultKind, columnId: string | number | undefined) => {
  switch (Number(columnId)) {
    case ColumnType.Id:
      return kind.startsWith('pokemon') ? 'num' : 'id';
    case ColumnType.Type:
      return kind.startsWith('pokemon') ? 'name' : 'track';
    case ColumnType.Atk:
      return 'atk';
    case ColumnType.Def:
      return 'def';
    case ColumnType.Sta:
      return 'sta';
    case ColumnType.PowerPVE:
      return 'pvePower';
    case ColumnType.PowerPVP:
      return 'pvpPower';
    case ColumnType.EnergyPVE:
      return 'pveEnergy';
    case ColumnType.EnergyPVP:
      return 'pvpEnergy';
    case ColumnType.Power:
      return kind === 'max' ? 'maxPower' : 'pvePower';
    default:
      return 'name';
  }
};

const useTypeResult = <T,>(kind: TypeResultKind, type: string, released: boolean, enabled: boolean) => {
  const { showSnackbar } = useSnackbar();
  const [data, setData] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<TypeCounts>();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState({ field: 'name', order: 'asc' as 'asc' | 'desc' });
  const [loading, setLoading] = useState(true);
  const [resetPaginationToggle, setResetPaginationToggle] = useState(false);
  const latestRequestRef = useRef(0);

  useEffect(() => {
    setPage(1);
    setResetPaginationToggle((value) => !value);
  }, [kind, type, released, search]);

  const skipStalePageRequest = useSkipStalePageRequest(page, JSON.stringify([kind, type, released, search]));

  useEffect(() => {
    if (!enabled || skipStalePageRequest) {
      return;
    }
    const requestId = ++latestRequestRef.current;
    const controller = new AbortController();
    setLoading(true);
    APIService.getFetchUrl<TypePage<T>>(
      APIService.getTypesData({
        kind,
        type,
        released,
        q: search.trim(),
        page,
        limit: TYPE_RESULTS_PER_PAGE,
        sort: sort.field,
        order: sort.order,
      }),
      { signal: controller.signal }
    )
      .then(({ data: result }) => {
        if (controller.signal.aborted || requestId !== latestRequestRef.current) {
          return;
        }
        setData(result.data);
        setTotal(result.meta.total);
        setCounts(result.meta.counts);
      })
      .catch((error) => {
        if (!controller.signal.aborted && requestId === latestRequestRef.current && !APIService.isCancel(error)) {
          setData([]);
          setTotal(0);
          setCounts(undefined);
          showSnackbar(getApiErrorMessage(error, 'Unable to load type results.'), 'error');
        }
      })
      .finally(() => {
        if (!controller.signal.aborted && requestId === latestRequestRef.current) {
          setLoading(false);
        }
      });
    return () => controller.abort();
  }, [enabled, kind, type, released, search, page, sort, skipStalePageRequest, showSnackbar]);

  const onSort = (columnId: string | number | undefined, order: 'asc' | 'desc') => {
    setSort({ field: typeSortField(kind, columnId), order });
    setPage(1);
    setResetPaginationToggle((value) => !value);
  };
  return { data, total, counts, page, setPage, setSearch, loading, onSort, resetPaginationToggle };
};

const SearchTypes = (props: IStyleSheetData) => {
  const typesEffective = getTypeEffective();
  const [releasedGO, setReleaseGO] = useState(true);
  const [activeTab, setActiveTab] = useState(0);

  const [currentType, setCurrentType] = useState(camelCase(getPropertyName(typesEffective, (o) => o.bug)));
  const singlePokemon = useTypeResult<IPokemonData>('pokemon-single', currentType, releasedGO, activeTab === 0);
  const dualPokemon = useTypeResult<IPokemonData>('pokemon-dual', currentType, releasedGO, activeTab === 1);
  const fastMoves = useTypeResult<ICombat>('fast', currentType, releasedGO, activeTab === 2);
  const chargedMoves = useTypeResult<ICombat>('charged', currentType, releasedGO, activeTab === 3);
  const maxMoves = useTypeResult<ICombat>('max', currentType, releasedGO, activeTab === 4);
  const counts = [singlePokemon, dualPokemon, fastMoves, chargedMoves, maxMoves][activeTab]?.counts;

  const [titleProps, setTitleProps] = useState<TitleSEOProps>({
    title: 'PokéGO Breeze - Type',
    description: 'Explore Pokémon type information, effectiveness, and related Pokémon and moves in Pokémon GO.',
    keywords: ['Pokémon GO', 'type effectiveness', 'type chart', 'Pokemon types', 'PokéGO Breeze'],
  });

  useTitle(titleProps);

  useEffect(() => {
    if (currentType) {
      setTitleProps({
        title: `${capitalize(currentType)} Type - Strengths, Weaknesses & Pokémon | PokéGO Breeze`,
        description: `Complete ${capitalize(currentType)}-type guide for Pokémon GO: type effectiveness chart, best ${capitalize(currentType)}-type Pokémon, and all ${capitalize(currentType)}-type moves.`,
        keywords: [
          'Pokémon GO',
          `${currentType} type`,
          `${currentType} Pokémon`,
          `${currentType} moves`,
          `${currentType} weakness`,
          `${currentType} effectiveness`,
          'PokéGO Breeze',
        ],
        image: APIService.getTypeSprite(currentType),
      });
    }
  }, [currentType]);

  const percentage = (value: number | undefined, total: number | undefined) => {
    const resultTotal = toNumber(total);
    return resultTotal > 0 ? Math.round((toNumber(value) * 100) / resultTotal) : 0;
  };

  return (
    <div className="tw-container tw-my-4">
      <header className="type-search-toolbar">
        <div>
          <h1 className="type-search-heading">{`${capitalize(currentType)} Type`}</h1>
          <span className="caption">{`${toNumber(counts?.typedPokemon)} of ${toNumber(counts?.pokemon)} Pokémon`}</span>
        </div>
      </header>

      <div className="type-search-controls">
        <SelectTypeComponent
          title="Select Type"
          data={typesEffective}
          currentType={currentType}
          setCurrentType={setCurrentType}
          filterType={[currentType]}
        />
        <InputReleased releasedGO={releasedGO} setReleaseGO={(check) => setReleaseGO(check)} isAvailable={releasedGO} />
      </div>

      <section
        className={combineClasses('type-overview', `${currentType.toLowerCase()}-border`)}
        style={{ background: computeBgType(currentType, PokemonType.Normal, props.styleSheet) }}
      >
        <div className="type-overview-identity text-shadow-black">
          <img
            className="type-overview-icon filter-shadow"
            alt={`${capitalize(currentType)} type`}
            src={APIService.getTypeHqSprite(currentType)}
          />
          <strong>{capitalize(currentType)}</strong>
        </div>
        <div className="type-overview-metrics">
          <div className="type-overview-metric">
            <div className="type-overview-label">
              <img alt="Pokémon" height={30} src={getItemSpritePath(ItemName.PokeBall)} />
              <span>Pokémon</span>
            </div>
            <strong>{toNumber(counts?.typedPokemon)}</strong>
            <span>{`${percentage(counts?.typedPokemon, counts?.pokemon)}% of ${toNumber(counts?.pokemon)}`}</span>
            <small>{`${toNumber(counts?.singlePokemon)} single / ${toNumber(counts?.dualPokemon)} dual`}</small>
          </div>
          <div className="type-overview-metric">
            <div className="type-overview-label">
              <img alt="Fast Move" height={30} src={APIService.getItemSprite('Item_1201')} />
              <span>Fast Moves</span>
            </div>
            <strong>{toNumber(counts?.typedFastMoves)}</strong>
            <span>{`${percentage(counts?.typedFastMoves, counts?.fastMoves)}% of ${toNumber(counts?.fastMoves)}`}</span>
          </div>
          <div className="type-overview-metric">
            <div className="type-overview-label">
              <img alt="Charged Move" height={30} src={APIService.getItemSprite('Item_1202')} />
              <span>Charged Moves</span>
            </div>
            <strong>{toNumber(counts?.typedChargedMoves)}</strong>
            <span>{`${percentage(counts?.typedChargedMoves, counts?.chargedMoves)}% of ${toNumber(counts?.chargedMoves)}`}</span>
          </div>
          <div className="type-overview-metric">
            <div className="type-overview-label">
              <img alt="Max Move" height={30} src={APIService.getItemSprite('Item_1202')} />
              <span>Max Moves</span>
            </div>
            <strong>{toNumber(counts?.typedMaxMoves)}</strong>
            <span>{`${percentage(counts?.typedMaxMoves, counts?.maxMoves)}% of ${toNumber(counts?.maxMoves)}`}</span>
          </div>
        </div>
      </section>

      <section className="type-search-results">
        <TabsPanel
          scrollableOnMobile
          value={activeTab}
          onChange={setActiveTab}
          tabs={[
            {
              label: 'Single Type',
              children: (
                <CustomDataTable
                  persistTableHead
                  customColumns={columnPokemon}
                  data={singlePokemon.data}
                  pagination
                  paginationServer
                  paginationTotalRows={singlePokemon.total}
                  paginationResetDefaultPage={singlePokemon.resetPaginationToggle}
                  paginationPerPage={TYPE_RESULTS_PER_PAGE}
                  paginationComponentOptions={{ noRowsPerPage: true }}
                  onChangePage={singlePokemon.setPage}
                  sortServer
                  onSort={(column, direction) => singlePokemon.onSort(column.id, direction)}
                  defaultSortFieldId={ColumnType.Name}
                  highlightOnHover
                  striped
                  headerLoadingLabel={singlePokemon.loading ? 'Loading single-type Pokémon' : undefined}
                  isShowSearch
                  inputPlaceholder="Search Pokémon Name or ID"
                  onSearchTermChange={singlePokemon.setSearch}
                  debounceTime={300}
                />
              ),
            },
            {
              label: 'Dual Type',
              children: (
                <CustomDataTable
                  persistTableHead
                  customColumns={columnPokemon}
                  data={dualPokemon.data}
                  pagination
                  paginationServer
                  paginationTotalRows={dualPokemon.total}
                  paginationResetDefaultPage={dualPokemon.resetPaginationToggle}
                  paginationPerPage={TYPE_RESULTS_PER_PAGE}
                  paginationComponentOptions={{ noRowsPerPage: true }}
                  onChangePage={dualPokemon.setPage}
                  sortServer
                  onSort={(column, direction) => dualPokemon.onSort(column.id, direction)}
                  defaultSortFieldId={ColumnType.Name}
                  highlightOnHover
                  striped
                  headerLoadingLabel={dualPokemon.loading ? 'Loading dual-type Pokémon' : undefined}
                  isShowSearch
                  inputPlaceholder="Search Pokémon Name or ID"
                  onSearchTermChange={dualPokemon.setSearch}
                  debounceTime={300}
                />
              ),
            },
            {
              label: 'Fast Moves',
              children: (
                <CustomDataTable
                  persistTableHead
                  customColumns={columnMove}
                  data={fastMoves.data}
                  pagination
                  paginationServer
                  paginationTotalRows={fastMoves.total}
                  paginationResetDefaultPage={fastMoves.resetPaginationToggle}
                  paginationPerPage={TYPE_RESULTS_PER_PAGE}
                  paginationComponentOptions={{ noRowsPerPage: true }}
                  onChangePage={fastMoves.setPage}
                  sortServer
                  onSort={(column, direction) => fastMoves.onSort(column.id, direction)}
                  defaultSortFieldId={ColumnType.Name}
                  highlightOnHover
                  striped
                  headerLoadingLabel={fastMoves.loading ? 'Loading Fast Moves' : undefined}
                  isShowSearch
                  inputPlaceholder="Search Move Name or ID"
                  onSearchTermChange={fastMoves.setSearch}
                  debounceTime={300}
                />
              ),
            },
            {
              label: 'Charged Moves',
              children: (
                <CustomDataTable
                  persistTableHead
                  customColumns={columnMove}
                  data={chargedMoves.data}
                  pagination
                  paginationServer
                  paginationTotalRows={chargedMoves.total}
                  paginationResetDefaultPage={chargedMoves.resetPaginationToggle}
                  paginationPerPage={TYPE_RESULTS_PER_PAGE}
                  paginationComponentOptions={{ noRowsPerPage: true }}
                  onChangePage={chargedMoves.setPage}
                  sortServer
                  onSort={(column, direction) => chargedMoves.onSort(column.id, direction)}
                  defaultSortFieldId={ColumnType.Name}
                  highlightOnHover
                  striped
                  headerLoadingLabel={chargedMoves.loading ? 'Loading Charged Moves' : undefined}
                  isShowSearch
                  inputPlaceholder="Search Move Name or ID"
                  onSearchTermChange={chargedMoves.setSearch}
                  debounceTime={300}
                />
              ),
            },
            {
              label: 'Max Moves',
              children: (
                <CustomDataTable
                  persistTableHead
                  customColumns={columnMaxMove}
                  data={maxMoves.data}
                  pagination
                  paginationServer
                  paginationTotalRows={maxMoves.total}
                  paginationResetDefaultPage={maxMoves.resetPaginationToggle}
                  paginationPerPage={TYPE_RESULTS_PER_PAGE}
                  paginationComponentOptions={{ noRowsPerPage: true }}
                  onChangePage={maxMoves.setPage}
                  sortServer
                  onSort={(column, direction) => maxMoves.onSort(column.id, direction)}
                  defaultSortFieldId={ColumnType.Name}
                  highlightOnHover
                  striped
                  headerLoadingLabel={maxMoves.loading ? 'Loading Max Moves' : undefined}
                  isShowSearch
                  inputPlaceholder="Search Max Move Name or ID"
                  onSearchTermChange={maxMoves.setSearch}
                  debounceTime={300}
                />
              ),
            },
          ]}
        />
      </section>
    </div>
  );
};

export default SearchTypes;
