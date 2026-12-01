import { getApiError, getApiErrorMessage } from '../../../services/api/api-error';
import { formatPokemonDisplayName, matchesPokemonDisplayName } from '../../../utils/pokemon/pokemon-display-name';
import React, { useState, useEffect, Fragment, useRef, useCallback, useMemo } from 'react';
import '../PVP.scss';

import {
  splitAndCapitalize,
  capitalize,
  getKeysObj,
  getValidPokemonImgPath,
  getKeyWithData,
} from '../../../utils/helpers/utils';
import APIService from '../../../services/api/api.service';
import { computeBgType, getPokemonBattleLeagueIcon, getPokemonBattleLeagueName } from '../../../utils/helpers/compute';

import { useNavigate, useParams, useSearchParams } from 'react-router-dom';

import VisibilityIcon from '@mui/icons-material/Visibility';

import { Params } from '../../../utils/configs/constants';
import { IPokemonBattleRanking, PokemonBattleRanking } from '../models/battle.model';
import {
  combineClasses,
  DynamicObj,
  getPropertyName,
  getValueOrDefault,
  isEqual,
  isInclude,
  isIncludeList,
  isNotEmpty,
  toNumber,
} from '../../../utils/extensions/extension';
import { EqualMode } from '../../../utils/enums/string.enum';
import { LeagueBattleType } from '../../../core/enums/league.enum';
import { SortType } from '../enums/pvp-ranking.enum';
import HeaderPVP from '../components/HeaderPVP';
import BodyPVP from '../components/BodyPVP';
import MoveSet from '../components/MoveSet';
import TypeEffectivePVP from '../components/TypeEffectivePVP';
import OverAllStats from '../components/OverAllStats';
import DataTableSortIcon from '../../../components/Commons/Tables/DataTableSortIcon';
import { ScoreType } from '../../../utils/enums/constants.enum';
import { SortDirectionType } from '../../Sheets/DpsTdo/enums/column-select-type.enum';
import { LinkToTop } from '../../../components/Link/LinkToTop';
import PokemonIconType from '../../../components/Sprites/PokemonIconType/PokemonIconType';
import Error from '../../Error/Error';
import { IStyleSheetData } from '../../models/page.model';
import { useTitle } from '../../../utils/hooks/useTitle';
import { TitleSEOProps } from '../../../utils/models/hook.model';
import useDataStore from '../../../composables/useDataStore';
import useSpinner from '../../../composables/useSpinner';
import ToggleGroupMui from '../../../components/Commons/Buttons/ToggleGroupMui';
import InputMuiSearch from '../../../components/Commons/Inputs/InputMuiSearch';
import AccordionMui from '../../../components/Commons/Accordions/AccordionMui';
import { Skeleton } from '@mui/material';
import { isNearScrollEnd } from '../../../utils/navigation/scroll';
import TableLoadingProgress from '../../../components/Commons/Tables/TableLoadingProgress';

const RankingPVP = (props: IStyleSheetData) => {
  const navigate = useNavigate();
  const { pvpData } = useDataStore();
  const { showSpinner, hideSpinner, showSpinnerMsg } = useSpinner();

  const [searchParams] = useSearchParams();
  const params = useParams();

  const [rankingData, setRankingData] = useState<IPokemonBattleRanking[]>([]);
  const sortedBy = useRef(SortType.Score);
  const [sorted, setSorted] = useState(SortDirectionType.DESC);

  const [search, setSearch] = useState('');
  const [isFound, setIsFound] = useState(true);
  const [loadedLeagueType, setLoadedLeagueType] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const requestController = useRef<AbortController>();

  const [resetItem, setResetItem] = useState(false);

  const [startIndex, setStartIndex] = useState(0);
  const firstInit = useRef(20);
  const eachCounter = useRef(10);

  const [titleProps, setTitleProps] = useState<TitleSEOProps>({
    title: 'PVP Rankings - Great, Ultra & Master League | PokéGO Breeze',
    description:
      'View detailed rankings of the best Pokémon for PVP battles in Pokémon GO. Compare stats, movesets, and performance across all leagues.',
    keywords: ['Pokémon GO', 'PVP ranking', 'best PVP Pokémon', 'meta rankings', 'battle league', 'PokéGO Breeze'],
  });

  useTitle(titleProps);

  const fetchPokemonRanking = useCallback(async () => {
    requestController.current?.abort();
    const controller = new AbortController();
    requestController.current = controller;
    setIsLoading(true);
    showSpinner();
    try {
      const cp = toNumber(params.cp);
      const pvpType = getValueOrDefault(
        String,
        searchParams.get(Params.LeagueType),
        getKeyWithData(ScoreType, ScoreType.Overall)
      ).toLowerCase();
      const file = (
        await APIService.getFetchUrl<IPokemonBattleRanking[]>(
          APIService.getRankingFile(params.serie, cp, pvpType, true),
          { signal: controller.signal }
        )
      ).data;
      if (controller.signal.aborted || requestController.current !== controller) {
        return;
      }
      if (!isNotEmpty(file)) {
        setRankingData([]);
        setLoadedLeagueType(null);
        setIsFound(false);
        return;
      }
      setIsFound(true);
      if (params.serie === LeagueBattleType.All) {
        setTitleProps({
          title: `PVP Ranking - ${getPokemonBattleLeagueName(cp)}`,
          description: `Top ranked Pokémon for ${getPokemonBattleLeagueName(
            cp
          )} PVP battles in Pokémon GO. Find the best Pokémon with optimal stats and movesets.`,
          keywords: [
            'Pokémon GO',
            `${getPokemonBattleLeagueName(cp)}`,
            'PVP ranking',
            'best PVP Pokémon',
            'meta rankings',
            'PokéGO Breeze',
          ],
          image: getPokemonBattleLeagueIcon(cp),
        });
      } else {
        {
          const leagueName = params.serie === LeagueBattleType.Remix ? getPokemonBattleLeagueName(cp) : '';
          const serieName = splitAndCapitalize(params.serie, '-', ' ');
          const leaguePrefix = leagueName ? `${leagueName} ` : '';
          setTitleProps({
            title: `PVP Ranking - ${leaguePrefix}${serieName} (${capitalize(pvpType)}) | PokéGO Breeze`,
            description: `Top ranked Pokémon for ${leaguePrefix}${serieName} (${capitalize(pvpType)}) battles in Pokémon GO. Find the best Pokémon with optimal stats and movesets.`,
            keywords: [
              'Pokémon GO',
              serieName,
              ...(leagueName ? [leagueName] : []),
              'PVP ranking',
              `${capitalize(pvpType)} ranking`,
              'best PVP Pokémon',
              'meta rankings',
              'PokéGO Breeze',
            ],
            image: getPokemonBattleLeagueIcon(cp),
          });
        }
      }
      const filePVP = file.map((data) => new PokemonBattleRanking(data));
      setRankingData(filePVP);
      setLoadedLeagueType(pvpType);
    } catch (e) {
      if (controller.signal.aborted || APIService.isCancel(e)) {
        return;
      }
      if (getApiError(e).status === 404) {
        setRankingData([]);
        setLoadedLeagueType(null);
        setIsFound(false);
      } else {
        showSpinnerMsg({
          isError: true,
          message: getApiErrorMessage(e, 'Unable to load PvP rankings.'),
        });
      }
    } finally {
      if (requestController.current === controller) {
        setIsLoading(false);
        hideSpinner();
      }
    }
  }, [searchParams, params.serie, params.cp]);

  useEffect(() => {
    const fetchPokemon = async () => {
      await fetchPokemonRanking();
    };
    fetchPokemon();
    return () => {
      requestController.current?.abort();
      requestController.current = undefined;
      hideSpinner();
    };
  }, [fetchPokemonRanking]);

  const renderHeader = (data: IPokemonBattleRanking) => (
    <div className="tw-flex tw-items-center tw-w-full tw-gap-3">
      <LinkToTop
        to={`/pvp/${params.cp}/${params.serie?.toLowerCase()}/${data.data?.speciesId?.replaceAll('_', '-')}?${
          Params.LeagueType
        }=${getValueOrDefault(String, loadedLeagueType, getKeyWithData(ScoreType, ScoreType.Overall)).toLowerCase()}`}
        funcOnClick={(event) => event.stopPropagation()}
      >
        <VisibilityIcon className="view-pokemon tw-text-default" fontSize="large" />
      </LinkToTop>
      <div className="tw-flex tw-justify-center">
        <span className="tw-relative tw-w-12.5">
          <PokemonIconType pokemonType={data.pokemonType} size={28}>
            <img
              alt="Image League"
              className="pokemon-sprite-accordion"
              src={APIService.getPokemonModel(data.form, data.id)}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = getValidPokemonImgPath(e.currentTarget.src, data.id, data.form);
              }}
            />
          </PokemonIconType>
        </span>
      </div>
      <div className="ranking-group tw-w-full">
        <b>{`#${data.id} ${formatPokemonDisplayName(data.name)}`}</b>
        <div className="tw-ml-3">
          <span className="ranking-score score-ic tw-text-black">{data.data?.score}</span>
        </div>
      </div>
    </div>
  );

  const renderBody = (data: IPokemonBattleRanking) => (
    <div className="pokemon-ranking-body ranking-body">
      <div className="tw-w-full ranking-info tw-mt-2">
        <HeaderPVP data={data} />
        <hr />
        <BodyPVP
          data={data.data}
          cp={params.cp}
          serie={params.serie}
          type={loadedLeagueType}
          styleList={props.styleSheet}
        />
      </div>
      <div className="tw-container">
        <hr />
      </div>
      <div className="stats-container">
        <OverAllStats data={data} cp={params.cp} type={loadedLeagueType} />
      </div>
      <div className="tw-container">
        <hr />
        <TypeEffectivePVP types={data.pokemon?.types} />
      </div>
      <div className="tw-container">
        <MoveSet moves={data.data?.moves} pokemon={data.pokemon} />
      </div>
    </div>
  );

  const setSortedPokemonBattle = useCallback(
    (primary: IPokemonBattleRanking, secondary: IPokemonBattleRanking) => {
      const sortedColumn = getPropertyName(primary.data || secondary.data, (o) => o.score);
      const a = primary.data as unknown as DynamicObj<number>;
      const b = secondary.data as unknown as DynamicObj<number>;
      return sorted === SortDirectionType.DESC ? b[sortedColumn] - a[sortedColumn] : a[sortedColumn] - b[sortedColumn];
    },
    [sorted]
  );

  const renderLeague = () => {
    const cp = toNumber(params.cp);
    const league = pvpData.rankings.find((item) => isEqual(item.id, params.serie) && isIncludeList(item.cp, cp));
    return (
      <Fragment>
        {league ? (
          <div className="tw-flex tw-flex-wrap tw-items-center tw-mt-2 tw-gap-x-2">
            <img
              alt="Image League"
              width={64}
              height={64}
              src={!league.logo ? getPokemonBattleLeagueIcon(cp) : APIService.getAssetPokeGo(league.logo)}
            />
            <h2>
              <b>
                {isEqual(league.name, LeagueBattleType.All, EqualMode.IgnoreCaseSensitive)
                  ? getPokemonBattleLeagueName(cp)
                  : league.name}
              </b>
            </h2>
          </div>
        ) : (
          <div className="slide-container !tw-mt-2">
            <Skeleton variant="rectangular" animation="wave" className="!tw-px-0 !tw-h-9 !tw-w-2/5" />
          </div>
        )}
      </Fragment>
    );
  };

  const filteredRankings = useMemo(
    () =>
      rankingData
        .filter(
          (pokemon) => pokemon.id && (matchesPokemonDisplayName(pokemon.name, search) || isInclude(pokemon.id, search))
        )
        .sort(setSortedPokemonBattle),
    [rankingData, search, setSortedPokemonBattle]
  );

  const visibleRankings = useMemo(
    () => filteredRankings.slice(0, firstInit.current + eachCounter.current * startIndex),
    [filteredRankings, startIndex]
  );

  const listenScrollEvent = (ele: React.UIEvent<HTMLDivElement, UIEvent>) => {
    if (isNearScrollEnd(ele.currentTarget)) {
      setStartIndex((current) => {
        const visibleCount = firstInit.current + eachCounter.current * current;
        return visibleCount < filteredRankings.length ? current + 1 : current;
      });
    }
  };

  return (
    <Error isError={!isFound} isShowTitle={!isFound}>
      <div className="tw-container pvp-container tw-pb-3">
        {renderLeague()}
        <hr />
        <ToggleGroupMui
          className="tw-flex tw-overflow-x-auto tw-mt-2 tw-w-full"
          isNoneBorder
          color="primary"
          exclusive
          value={getValueOrDefault(
            String,
            searchParams.get(Params.LeagueType),
            getKeyWithData(ScoreType, ScoreType.Overall)
          )}
          toggles={getKeysObj(ScoreType).map((type) => ({
            label: type,
            value: type,
            onClick: () => {
              navigate(`/pvp/rankings/${params.serie}/${params.cp}?${Params.LeagueType}=${type.toLowerCase()}`);
              setResetItem(true);
              setTimeout(() => {
                setResetItem(false);
              }, 100);
            },
          }))}
        />
        <InputMuiSearch value={search} placeholder="Enter Name or ID" onChange={(value) => setSearch(value)} />
        <div className="ranking-container" onScroll={listenScrollEvent.bind(this)} aria-busy={isLoading}>
          <div className="ranking-group tw-w-full ranking-header tw-gap-y-3">
            <div />
            <div className="tw-flex tw-mr-3">
              <div
                className="tw-text-center tw-w-max"
                onClick={() =>
                  setSorted(sorted === SortDirectionType.DESC ? SortDirectionType.ASC : SortDirectionType.DESC)
                }
              >
                <span
                  className={combineClasses(
                    'ranking-sort ranking-score',
                    sortedBy.current === SortType.Score ? 'ranking-selected' : ''
                  )}
                >
                  Score
                  <DataTableSortIcon direction={sorted === SortDirectionType.DESC ? 'desc' : 'asc'} />
                </span>
              </div>
            </div>
            <TableLoadingProgress loading={isLoading} label="Loading PVP rankings" />
          </div>
          <AccordionMui
            isShowAction
            resetItemOnChange={resetItem}
            items={visibleRankings.map((item, index) => ({
              value: index,
              label: renderHeader(item),
              renderChildren: () => renderBody(item),
              sxDetails: {
                backgroundImage: computeBgType(item.pokemon?.types, item.pokemonType, props.styleSheet, 0.3),
              },
            }))}
          />
        </div>
      </div>
    </Error>
  );
};

export default RankingPVP;
