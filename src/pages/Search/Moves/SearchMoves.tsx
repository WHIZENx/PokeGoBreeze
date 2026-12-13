import { useSnackbar } from '../../../contexts/snackbar.context';
import { getApiErrorMessage } from '../../../services/api/api-error';
import React, { useEffect, useRef, useState } from 'react';
import {
  capitalize,
  createDataRows,
  getDataWithKey,
  getKeyWithData,
  splitAndCapitalize,
} from '../../../utils/helpers/utils';

import './SearchMoves.scss';
import { ColumnType, TypeMove } from '../../../enums/type.enum';
import { ICombat } from '../../../core/models/combat.model';
import { useTitle } from '../../../utils/hooks/useTitle';
import { TableColumnModify } from '../../../utils/models/overrides/data-table.model';
import { combineClasses, toFloatWithPadding, toNumber } from '../../../utils/extensions/extension';
import { SelectType } from './enums/select-type.enum';
import { EqualMode } from '../../../utils/enums/string.enum';
import { Params } from '../../../utils/configs/constants';
import { LinkToTop } from '../../../components/Link/LinkToTop';
import CircularProgressTable from '../../../components/Sprites/CircularProgress/CircularProgress';
import CustomDataTable from '../../../components/Commons/Tables/CustomDataTable/CustomDataTable';
import { PokemonTypeBadge } from '../../../core/enums/pokemon-type.enum';
import { getTypes } from '../../../utils/helpers/options-context.helpers';
import SelectMui from '../../../components/Commons/Selects/SelectMui';
import InputMui from '../../../components/Commons/Inputs/InputMui';
import ProcessedDataService from '../../../services/data/processed-data.service';
import APIService from '../../../services/api/api.service';
import useSkipStalePageRequest from '../../../utils/hooks/useSkipStalePageRequest';
import { formatMaxMoveLevelSummary, getMaxMoveVariantLabel } from '../../../utils/battle/max-move';

type MoveTableRow = ICombat & { tableKey: string };

const columns = createDataRows<TableColumnModify<MoveTableRow>>(
  {
    id: ColumnType.Id,
    name: 'id',
    selector: (row) => row.track,
    sortable: true,
  },
  {
    id: ColumnType.Type,
    name: 'Type',
    selector: (row) => (
      <div className={combineClasses('type-icon-small', row.type?.toLowerCase())}>{capitalize(row.type)}</div>
    ),
    sortable: true,
  },
  {
    id: ColumnType.Name,
    name: 'Name',
    selector: (row) => (
      <LinkToTop
        to={`/move/${row.track}${row.isMultipleWithType ? `?${Params.MoveType}=${row.type?.toLowerCase()}` : ''}`}
      >
        {splitAndCapitalize(row.name, '_', ' ')}
      </LinkToTop>
    ),
    sortable: true,
    width: '180px',
  },
  {
    id: ColumnType.Power,
    name: 'Power (PVE/PVP)',
    selector: (row) => `${row.pvePower}/${row.pvpPower}`,
    sortable: true,
    width: '150px',
  },
  {
    id: ColumnType.DPS,
    name: 'PvE Power / Second',
    selector: (row) => toFloatWithPadding(row.pvePower / (row.durationMs / 1000), 2),
    sortable: true,
  }
);

const maxColumns = createDataRows<TableColumnModify<MoveTableRow>>(
  ...columns.slice(0, 3),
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

type MoveSortField = 'track' | 'type' | 'name' | 'power' | 'dps';

const getMoveSortField = (columnId: string | number | undefined): MoveSortField => {
  switch (toNumber(columnId)) {
    case ColumnType.Id:
      return 'track';
    case ColumnType.Type:
      return 'type';
    case ColumnType.Power:
      return 'power';
    case ColumnType.DPS:
      return 'dps';
    default:
      return 'name';
  }
};

const useMoveResults = (category: TypeMove, type: SelectType, name: string) => {
  const { showSnackbar } = useSnackbar();
  const [data, setData] = useState<MoveTableRow[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [page, setPage] = useState(1);
  const [debouncedName, setDebouncedName] = useState(name);
  const [sort, setSort] = useState<{ field: MoveSortField; order: 'asc' | 'desc' }>({
    field: 'name',
    order: 'asc',
  });
  const [isLoading, setIsLoading] = useState(true);
  const [resetPaginationToggle, setResetPaginationToggle] = useState(false);
  const latestRequestRef = useRef(0);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedName(name.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [name]);

  useEffect(() => {
    setPage(1);
    setResetPaginationToggle((value) => !value);
  }, [category, type, debouncedName]);

  const skipStalePageRequest = useSkipStalePageRequest(page, JSON.stringify([category, type, debouncedName]));

  useEffect(() => {
    if (skipStalePageRequest) {
      return;
    }
    const requestId = ++latestRequestRef.current;
    const controller = new AbortController();
    const moveType = type === SelectType.All ? undefined : getKeyWithData(PokemonTypeBadge, type)?.toLocaleLowerCase();

    setIsLoading(true);
    ProcessedDataService.getPage<ICombat>(
      'combats',
      {
        typeMove: category,
        type: moveType,
        q: debouncedName,
        page,
        limit: 50,
        sort: sort.field,
        order: sort.order,
      },
      { signal: controller.signal }
    )
      .then((result) => {
        if (controller.signal.aborted || requestId !== latestRequestRef.current) {
          return;
        }
        setData(
          result.data.map((move, index) => ({
            ...move,
            tableKey: `${move.track}:${move.id}:${move.type}:${move.typeMove}:${index}`,
          }))
        );
        setTotalRows(result.meta.total);
      })
      .catch((error) => {
        if (controller.signal.aborted || requestId !== latestRequestRef.current || APIService.isCancel(error)) {
          return;
        }
        showSnackbar(getApiErrorMessage(error, 'Unable to load moves.'), 'error');
      })
      .finally(() => {
        if (!controller.signal.aborted && requestId === latestRequestRef.current) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [category, type, debouncedName, page, sort, skipStalePageRequest, showSnackbar]);

  const changeSort = (columnId: string | number | undefined, order: 'asc' | 'desc') => {
    setSort({ field: getMoveSortField(columnId), order });
    setPage(1);
    setResetPaginationToggle((value) => !value);
  };

  return { data, totalRows, page, setPage, changeSort, isLoading, resetPaginationToggle };
};

interface IFilter {
  fMoveType: SelectType;
  fMoveName: string;
  cMoveType: SelectType;
  cMoveName: string;
  mMoveType: SelectType;
  mMoveName: string;
}

class Filter implements IFilter {
  fMoveType = SelectType.All;
  fMoveName = '';
  cMoveType = SelectType.All;
  cMoveName = '';
  mMoveType = SelectType.All;
  mMoveName = '';

  static create(value: IFilter) {
    const obj = new Filter();
    Object.assign(obj, value);
    return obj;
  }
}

const Search = () => {
  useTitle({
    title: 'Moves - Search',
    description:
      'Search and filter Pokémon GO moves by type, power, energy, and more. Find the best moves for your Pokémon in battles and raids.',
    keywords: ['Pokémon moves', 'move search', 'best moves', 'PVP moves', 'raid moves', 'Pokémon GO attacks'],
  });
  const [filters, setFilters] = useState(new Filter());

  const { fMoveType, fMoveName, cMoveType, cMoveName, mMoveType, mMoveName } = filters;

  const fastMoves = useMoveResults(TypeMove.Fast, fMoveType, fMoveName);
  const chargedMoves = useMoveResults(TypeMove.Charged, cMoveType, cMoveName);
  const maxMoves = useMoveResults(TypeMove.Max, mMoveType, mMoveName);

  const setMoveByType = (category: TypeMove, value: SelectType) => {
    if (category === TypeMove.Fast) {
      setFilters(Filter.create({ ...filters, fMoveType: value }));
    } else if (category === TypeMove.Max) {
      setFilters(Filter.create({ ...filters, mMoveType: value }));
    } else {
      setFilters(Filter.create({ ...filters, cMoveType: value }));
    }
  };

  const setMoveNameByType = (category: TypeMove, value: string) => {
    if (category === TypeMove.Fast) {
      setFilters(Filter.create({ ...filters, fMoveName: value }));
    } else if (category === TypeMove.Max) {
      setFilters(Filter.create({ ...filters, mMoveName: value }));
    } else {
      setFilters(Filter.create({ ...filters, cMoveName: value }));
    }
  };

  const moveList = (result: ReturnType<typeof useMoveResults>, type: SelectType, name: string, category: TypeMove) => {
    return (
      <div className="xl:tw-flex-1 table-movesets-col tw-min-w-0 !tw-p-0">
        <table className="table-info table-movesets">
          <thead />
          <tbody>
            <tr className="tw-text-center">
              <td className="table-sub-header" colSpan={3}>
                <div className="tw-grid tw-grid-cols-5 tw-items-center tw-gap-2 sm:tw-grid-cols-3 xl:tw-grid-cols-5">
                  <div className="tw-col-span-full sm:tw-col-span-1 xl:tw-col-span-full">{`${getKeyWithData(
                    TypeMove,
                    category
                  )} Moves List`}</div>
                  <div className="tw-col-span-2 tw-min-w-0 sm:tw-col-span-1 xl:tw-col-span-2">
                    <SelectMui
                      fullWidth
                      inputProps={{ 'aria-label': 'Type' }}
                      onChangeSelect={(value) => setMoveByType(category, toNumber(value))}
                      value={type}
                      inputLabel="Type"
                      menuItems={[
                        {
                          value: SelectType.All,
                          label: getKeyWithData(SelectType, SelectType.All),
                          defaultChecked: true,
                        },
                        ...getTypes().map((value) => ({
                          value: getDataWithKey<PokemonTypeBadge>(
                            PokemonTypeBadge,
                            value,
                            EqualMode.IgnoreCaseSensitive
                          ),
                          label: capitalize(value),
                        })),
                      ]}
                    />
                  </div>
                  <div className="tw-col-span-3 tw-min-w-0 sm:tw-col-span-1 xl:tw-col-span-3">
                    <InputMui
                      fullWidth
                      className="tw-min-w-0"
                      placeholder="Enter Name or ID"
                      inputProps={{ 'aria-label': 'Enter Name or ID' }}
                      defaultValue={name}
                      onChange={(value) => setMoveNameByType(category, value)}
                    />
                  </div>
                </div>
              </td>
            </tr>
            <tr>
              <td className="data-table">
                <div className="tw-relative" aria-busy={result.isLoading}>
                  <CustomDataTable
                    filteredEmptyState
                    customColumns={category === TypeMove.Max ? maxColumns : columns}
                    data={result.data}
                    keyField="tableKey"
                    defaultSortFieldId={ColumnType.Name}
                    sortServer
                    onSort={(column, direction) => result.changeSort(column.id, direction === 'desc' ? 'desc' : 'asc')}
                    pagination
                    paginationServer
                    paginationTotalRows={result.totalRows}
                    paginationDefaultPage={1}
                    paginationResetDefaultPage={result.resetPaginationToggle}
                    paginationPerPage={50}
                    paginationComponentOptions={{ noRowsPerPage: true }}
                    onChangePage={result.setPage}
                    fixedHeader
                    fixedHeaderScrollHeight="70vh"
                    progressPending={result.isLoading && result.data.length === 0}
                    progressComponent={<CircularProgressTable />}
                  />
                  {result.isLoading && result.data.length > 0 && (
                    <div className="tw-absolute tw-inset-0 tw-z-10 tw-flex tw-items-center tw-justify-center tw-bg-black tw-bg-opacity-20">
                      <CircularProgressTable />
                    </div>
                  )}
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="tw-container tw-my-4">
      <div className="table-head">Moveset list in Pokémon GO</div>
      <div className="row tw-w-full !tw-m-0">
        {moveList(fastMoves, fMoveType, fMoveName, TypeMove.Fast)}
        {moveList(chargedMoves, cMoveType, cMoveName, TypeMove.Charged)}
        {moveList(maxMoves, mMoveType, mMoveName, TypeMove.Max)}
      </div>
    </div>
  );
};

export default Search;
