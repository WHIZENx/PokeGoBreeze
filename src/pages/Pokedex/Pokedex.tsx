import LabelBadge from '../../components/Commons/Badges/LabelBadge';
import { getApiErrorMessage, isTransientApiError } from '../../services/api/api-error';
import React, { useState, useRef, useEffect, useCallback } from 'react';

import './Pokedex.scss';
import CardPokemonInfo from '../../components/Card/CardPokemonInfo';
import { getKeyWithData } from '../../utils/helpers/utils';
import APIService from '../../services/api/api.service';
import { genList, regionList, versionList } from '../../utils/configs/constants';
import { Alert, Checkbox, CircularProgress, FormControlLabel, ListItemText, Skeleton, Switch } from '@mui/material';
import useMediaQuery from '@mui/material/useMediaQuery';
import { IPokemonHomeModel, PokemonHomeModel } from '../../core/models/pokemon-home.model';
import type { PokedexApiResponse } from '../../core/models/API/pokedex.model';
import type { PreparedDetail } from '../../services/routing/detail-route.service';
import { retryTransientRead } from '../../services/routing/page-load-recovery';
import { useTitle } from '../../utils/hooks/useTitle';
import { PokemonClass, PokemonType } from '../../enums/type.enum';
import { combineClasses, isEqual, isIncludeList } from '../../utils/extensions/extension';
import { IStyleSheetData } from '../models/page.model';
import useIcon from '../../composables/useIcon';
import InputMuiSearch from '../../components/Commons/Inputs/InputMuiSearch';
import SelectMui from '../../components/Commons/Selects/SelectMui';
import ButtonMui from '../../components/Commons/Buttons/ButtonMui';
import ToggleType from '../../components/Commons/Buttons/ToggleType';
import FormControlMui from '../../components/Commons/Forms/FormControlMui';
import TableLoadingProgress from '../../components/Commons/Tables/TableLoadingProgress';
import useSkipStalePageRequest from '../../utils/hooks/useSkipStalePageRequest';
import useRetryOnResume from '../../utils/hooks/useRetryOnResume';
import { defaultPokedexQuery, serializePokedexSelection } from '../../utils/pokedex/pokedex-query';

const generationOptions = Object.values(genList).map((_, index) => index);
const versionOptions = versionList.map((_, index) => index);
const paginationProgressDelay = 200;
type ReleaseStatus = 'all' | 'released' | 'unreleased';

interface IFilter {
  isMatch: boolean;
  releaseStatus: ReleaseStatus;
  isShiny: boolean;
  gen: number[];
  version: number[];
  isMega: boolean;
  isGMax: boolean;
  isPrimal: boolean;
  isLegendary: boolean;
  isMythic: boolean;
  isUltraBeast: boolean;
}

class Filter implements IFilter {
  isMatch = false;
  releaseStatus: ReleaseStatus = defaultPokedexQuery.releaseStatus;
  isShiny = false;
  gen: number[] = [];
  version: number[] = [];
  isMega = false;
  isGMax = false;
  isPrimal = false;
  isLegendary = false;
  isMythic = false;
  isUltraBeast = false;

  static setFilterGenAndVersion(gen: number[], version: number[]) {
    const obj = new Filter();
    obj.gen = gen;
    obj.version = version;
    return obj;
  }
}

interface IBtnSelect {
  isSelectGen: boolean;
  isSelectVersion: boolean;
}

class BtnSelect implements IBtnSelect {
  isSelectGen = false;
  isSelectVersion = false;

  constructor({ ...props }: IBtnSelect) {
    Object.assign(this, props);
  }
}

const Pokedex = (props: IStyleSheetData & { preparedPage?: PreparedDetail<PokedexApiResponse> }) => {
  useTitle({
    title: 'PokéGO Breeze - Pokédex',
    description:
      'Complete Pokémon GO Pokédex with detailed information on all available Pokémon, including stats, moves, evolution chains, and forms.',
    keywords: ['Pokédex', 'Pokémon database', 'Pokémon GO Pokédex', 'Pokémon stats', 'Pokémon evolution'],
  });

  const { iconData } = useIcon();
  const prefersReducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const [selectTypes, setSelectTypes] = useState<string[]>([]);
  const [listOfPokemon, setListOfPokemon] = useState<IPokemonHomeModel[]>(() =>
    (props.preparedPage?.data?.data ?? []).map((item) => new PokemonHomeModel(item, item.assetForm))
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [isLoading, setIsLoading] = useState(!props.preparedPage);
  const [loadError, setLoadError] = useState(() =>
    props.preparedPage && 'error' in props.preparedPage
      ? {
          message: getApiErrorMessage(props.preparedPage.error, 'Unable to load the Pokédex.'),
          retryOnResume: isTransientApiError(props.preparedPage.error),
        }
      : undefined
  );
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(props.preparedPage?.data?.meta.pages ?? 1);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [showPaginationProgress, setShowPaginationProgress] = useState(false);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const preparedPageUrl = useRef(props.preparedPage?.key);
  const latestRequestRef = useRef(0);

  const [filters, setFilters] = useState(Filter.setFilterGenAndVersion(generationOptions, versionOptions));

  const {
    isMatch,
    releaseStatus,
    isShiny,
    gen,
    version,
    isMega,
    isGMax,
    isPrimal,
    isLegendary,
    isMythic,
    isUltraBeast,
  } = filters;

  const [btnSelected, setBtnSelected] = useState(
    new BtnSelect({
      isSelectGen: true,
      isSelectVersion: true,
    })
  );

  const addTypeArr = (value: string) => {
    let types = selectTypes;
    if (isIncludeList(types, value)) {
      return setSelectTypes([...types].filter((item) => !isEqual(item, value)));
    } else {
      types = types.slice(0, 1);
    }
    return setSelectTypes([...types, value]);
  };

  useEffect(() => {
    const timeoutId = window.setTimeout(() => setDebouncedSearch(searchTerm.trim()), 300);
    return () => window.clearTimeout(timeoutId);
  }, [searchTerm]);

  useEffect(() => {
    setPage(1);
  }, [
    debouncedSearch,
    selectTypes,
    isMatch,
    releaseStatus,
    isMega,
    isGMax,
    isPrimal,
    isLegendary,
    isMythic,
    isUltraBeast,
    gen,
    version,
  ]);

  const skipStalePageRequest = useSkipStalePageRequest(
    page,
    JSON.stringify([
      debouncedSearch,
      selectTypes,
      isMatch,
      releaseStatus,
      isMega,
      isGMax,
      isPrimal,
      isLegendary,
      isMythic,
      isUltraBeast,
      gen,
      version,
    ])
  );

  useEffect(() => {
    if (skipStalePageRequest) {
      return;
    }
    const pokemonType = isMega
      ? PokemonType.Mega
      : isGMax
        ? PokemonType.GMax
        : isPrimal
          ? PokemonType.Primal
          : undefined;
    const pokemonClass = isLegendary
      ? PokemonClass.Legendary
      : isMythic
        ? PokemonClass.Mythical
        : isUltraBeast
          ? PokemonClass.UltraBeast
          : undefined;
    const url = APIService.getPokedex({
      ...defaultPokedexQuery,
      q: debouncedSearch,
      match: isMatch,
      releaseStatus,
      types: selectTypes.join(','),
      generations: serializePokedexSelection(gen, generationOptions, (value) => value + 1),
      versions: serializePokedexSelection(version, versionOptions, (value) => versionList[value]),
      pokemonType,
      pokemonClass,
      page,
    });
    if (url === preparedPageUrl.current && retryAttempt === 0) {
      return;
    }
    preparedPageUrl.current = undefined;
    const requestId = ++latestRequestRef.current;
    const controller = new AbortController();
    setIsLoading(true);
    setLoadError(undefined);
    retryTransientRead(() => APIService.fetchPokedexPage(url, controller.signal), controller.signal)
      .then((data) => {
        if (controller.signal.aborted || requestId !== latestRequestRef.current) {
          return;
        }
        const rows = data.data.map((item) => new PokemonHomeModel(item, item.assetForm));
        setPages(data.meta.pages);
        setListOfPokemon((current) => (page === 1 ? rows : [...current, ...rows]));
      })
      .catch((error) => {
        if (!controller.signal.aborted && requestId === latestRequestRef.current && !APIService.isCancel(error)) {
          setLoadError({
            message: getApiErrorMessage(
              error,
              page === 1 ? 'Unable to load the Pokédex.' : 'Unable to load more Pokémon.'
            ),
            retryOnResume: isTransientApiError(error),
          });
        }
      })
      .finally(() => {
        if (!controller.signal.aborted && requestId === latestRequestRef.current) {
          setIsLoading(false);
        }
      });
    return () => controller.abort();
  }, [
    page,
    debouncedSearch,
    selectTypes,
    isMatch,
    releaseStatus,
    isMega,
    isGMax,
    isPrimal,
    isLegendary,
    isMythic,
    isUltraBeast,
    gen,
    version,
    retryAttempt,
    skipStalePageRequest,
  ]);

  const isLoadingMore = isLoading && page > 1;
  const canLoadMore = !isLoading && !loadError && !skipStalePageRequest && page < pages;

  useEffect(() => {
    if (!isLoadingMore) {
      setShowPaginationProgress(false);
      return;
    }
    const timeout = window.setTimeout(() => setShowPaginationProgress(true), paginationProgressDelay);
    return () => window.clearTimeout(timeout);
  }, [isLoadingMore]);

  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !canLoadMore) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          observer.disconnect();
          setIsLoading(true);
          setPage(page + 1);
        }
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [canLoadMore, page]);

  const retryLoad = useCallback(() => {
    setIsLoading(true);
    setLoadError(undefined);
    setRetryAttempt((current) => current + 1);
  }, []);
  useRetryOnResume(loadError?.retryOnResume ? retryLoad : undefined);

  const loadErrorAlert = loadError && (
    <Alert severity="error" action={<ButtonMui variant="text" size="small" onClick={retryLoad} label="Retry" />}>
      {loadError.message}
    </Alert>
  );

  const handleChangeGen = (value: number[]) => {
    const isSelect = isIncludeList(value, -1);
    if (isSelect) {
      setBtnSelected({
        ...btnSelected,
        isSelectGen: !btnSelected.isSelectGen,
      });
    }
    const gen = !isSelect ? value.sort((a, b) => a - b) : btnSelected.isSelectGen ? [] : generationOptions;

    setFilters({
      ...filters,
      gen,
    });
  };

  const handleChangeVersion = (value: number[]) => {
    const isSelect = isIncludeList(value, -1);
    if (isSelect) {
      setBtnSelected({
        ...btnSelected,
        isSelectVersion: !btnSelected.isSelectVersion,
      });
    }
    const version = !isSelect ? value.sort((a, b) => a - b) : btnSelected.isSelectVersion ? [] : versionOptions;

    setFilters({
      ...filters,
      version,
    });
  };

  return (
    <div className="tw-relative">
      <div className="tw-relative tw-text-center tw-w-full">
        <div className="head-types">Pokémon types (up to 2)</div>
        <ToggleType fullWidth value={selectTypes} onSelectType={(type) => addTypeArr(type)} />
        <div className="tw-w-full">
          <div className="border-input">
            <div className="head-types">Filters</div>
            <div className="row !tw-m-0">
              <div className="xl:tw-w-1/3 xl:tw-flex-initial !tw-p-0">
                <div className="tw-flex tw-flex-nowrap tw-items-center tw-gap-2 tw-pr-3">
                  <div className="tw-min-w-0 tw-flex-1">
                    <InputMuiSearch
                      isNoWrap
                      fullWidth
                      value={searchTerm}
                      onChange={(value) => setSearchTerm(value)}
                      placeholder="Enter Pokémon name or Pokédex number"
                      labelPrepend="Search"
                    />
                  </div>
                  <FormControlLabel
                    className="!tw-m-0 tw-shrink-0 tw-whitespace-nowrap"
                    control={
                      <Checkbox checked={isMatch} onChange={(_, check) => setFilters({ ...filters, isMatch: check })} />
                    }
                    label="Exact match"
                  />
                </div>
                <FormControlMui>
                  <div className="tw-w-full tw-px-3 tw-py-2">
                    <SelectMui<ReleaseStatus>
                      inputLabel="GO release status"
                      formClassName="tw-min-w-0"
                      fullWidth
                      value={releaseStatus}
                      onChangeSelect={(value) => setFilters({ ...filters, releaseStatus: value })}
                      menuItems={[
                        { value: 'all', label: 'All Pokémon' },
                        { value: 'released', label: 'Released in GO' },
                        { value: 'unreleased', label: 'Not released in GO' },
                      ]}
                    />
                  </div>
                  <FormControlMui
                    isNotGroup
                    control={
                      <Switch checked={isShiny} onChange={(_, check) => setFilters({ ...filters, isShiny: check })} />
                    }
                    className="tw-h-full"
                    label={
                      <span className="tw-flex tw-items-center">
                        Show Shiny when available
                        <img
                          className={combineClasses('tw-ml-1', isShiny ? 'filter-shiny' : 'filter-gray')}
                          width={28}
                          height={28}
                          alt="Pokémon GO Icon"
                          src={APIService.getShinyIcon()}
                        />
                      </span>
                    }
                  />
                </FormControlMui>
              </div>
              <div className="xl:tw-w-2/3 xl:tw-flex-initial border-input tw-p-2 tw-gap-2">
                <div className="tw-flex">
                  <SelectMui<number[]>
                    multiple
                    formClassName="tw-w-1/2"
                    formSx={{ m: 1 }}
                    inputLabel="Generations"
                    value={gen}
                    onChangeSelect={handleChangeGen}
                    renderValue={(selected) => `Gen ${selected.map((item) => (item + 1).toString()).join(', Gen ')}`}
                    insertItems={[
                      {
                        value: -1,
                        label: (
                          <ListItemText
                            primary={
                              <ButtonMui
                                fullWidth
                                color={btnSelected.isSelectGen ? 'error' : 'success'}
                                label={`${btnSelected.isSelectGen ? 'Deselect All' : 'Select All'}`}
                              />
                            }
                          />
                        ),
                        disabled: false,
                      },
                    ]}
                    menuItems={Object.values(genList).map((_, index) => ({
                      value: index,
                      label: (
                        <>
                          <Checkbox checked={isIncludeList(gen, index)} />
                          <ListItemText
                            primary={
                              <>
                                Generation {index + 1}
                                <LabelBadge className="tw-ml-1">{regionList[index + 1]}</LabelBadge>
                              </>
                            }
                          />
                        </>
                      ),
                    }))}
                  />
                  <SelectMui<number[]>
                    multiple
                    formClassName="tw-w-1/2"
                    formSx={{ m: 1 }}
                    inputLabel="Introduced in"
                    value={version}
                    onChangeSelect={handleChangeVersion}
                    renderValue={(selected) => selected.map((item) => versionList[item]).join(', ')}
                    insertItems={[
                      {
                        value: -1,
                        label: (
                          <ListItemText
                            primary={
                              <ButtonMui
                                color={btnSelected.isSelectVersion ? 'error' : 'success'}
                                label={`${btnSelected.isSelectVersion ? 'Deselect All' : 'Select All'}`}
                              />
                            }
                          />
                        ),
                      },
                    ]}
                    menuItems={Object.values(versionList).map((value, index) => ({
                      value: index,
                      label: (
                        <>
                          <Checkbox checked={isIncludeList(version, index)} />
                          <ListItemText primary={value} />
                        </>
                      ),
                    }))}
                  />
                </div>
                <div className="input-group border-input">
                  <span className="input-group-text !tw-max-h-[42px]">Filter by</span>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isMega}
                        onChange={(_, check) =>
                          setFilters({
                            ...filters,
                            isMega: check,
                            isGMax: check ? false : filters.isGMax,
                            isPrimal: check ? false : filters.isPrimal,
                          })
                        }
                      />
                    }
                    label="Mega"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isGMax}
                        onChange={(_, check) =>
                          setFilters({
                            ...filters,
                            isGMax: check,
                            isMega: check ? false : filters.isMega,
                            isPrimal: check ? false : filters.isPrimal,
                          })
                        }
                      />
                    }
                    label="Gigantamax"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isPrimal}
                        onChange={(_, check) =>
                          setFilters({
                            ...filters,
                            isPrimal: check,
                            isMega: check ? false : filters.isMega,
                            isGMax: check ? false : filters.isGMax,
                          })
                        }
                      />
                    }
                    label="Primal"
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isLegendary}
                        onChange={(_, check) =>
                          setFilters({
                            ...filters,
                            isLegendary: check,
                            isMythic: check ? false : filters.isMythic,
                            isUltraBeast: check ? false : filters.isUltraBeast,
                          })
                        }
                      />
                    }
                    label={getKeyWithData(PokemonClass, PokemonClass.Legendary)}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isMythic}
                        onChange={(_, check) =>
                          setFilters({
                            ...filters,
                            isMythic: check,
                            isLegendary: check ? false : filters.isLegendary,
                            isUltraBeast: check ? false : filters.isUltraBeast,
                          })
                        }
                      />
                    }
                    label={getKeyWithData(PokemonClass, PokemonClass.Mythical)}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isUltraBeast}
                        onChange={(_, check) =>
                          setFilters({
                            ...filters,
                            isUltraBeast: check,
                            isLegendary: check ? false : filters.isLegendary,
                            isMythic: check ? false : filters.isMythic,
                          })
                        }
                      />
                    }
                    label="Ultra Beast"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="tw-text-center tw-bg-custom-default">
        <div className="tw-relative">
          <TableLoadingProgress
            loading={isLoading && page === 1 && listOfPokemon.length > 0}
            label="Updating Pokédex results"
          />
        </div>
        {page === 1 && loadErrorAlert}
        <ul className="tw-grid pokemon-content" aria-label="Pokédex results" aria-busy={isLoading}>
          {isLoading &&
            listOfPokemon.length === 0 &&
            Array.from({ length: 12 }, (_, index) => (
              <li key={index} className="tw-p-2" aria-hidden="true">
                <Skeleton
                  variant="rounded"
                  animation={prefersReducedMotion ? false : 'wave'}
                  data-skeleton-surface="page"
                  className="!tw-h-pokemon-profile"
                />
              </li>
            ))}
          {listOfPokemon.map((row) => (
            <CardPokemonInfo
              key={`${row.id}-${row.form ?? ''}-${row.pokemonType}`}
              name={row.name}
              form={row.form}
              isDefaultImg={isShiny}
              image={row.image}
              id={row.id}
              types={row.types}
              pokemonStat={row.goStats}
              icon={iconData}
              releasedGO={row.releasedGO}
              pokemonType={row.pokemonType}
              styleList={props.styleSheet}
            />
          ))}
        </ul>
        {(page < pages || isLoadingMore || (page > 1 && loadError)) && (
          <div ref={loadMoreRef} className="tw-grid tw-min-h-12 tw-place-items-center">
            {page > 1 && loadError
              ? loadErrorAlert
              : isLoadingMore &&
                showPaginationProgress && <CircularProgress aria-label="Loading more Pokémon" size={28} />}
          </div>
        )}
      </div>
    </div>
  );
};

export default Pokedex;
