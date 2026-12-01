import LabelBadge from '../../../components/Commons/Badges/LabelBadge';
import { formatPokemonDisplayName } from '../../../utils/pokemon/pokemon-display-name';
import useLatestRequest from '../../../utils/hooks/useLatestRequest';
import { getApiErrorMessage } from '../../../services/api/api-error';
import React, { Fragment, useCallback, useEffect, useState } from 'react';

import {
  getPokemonFormWithNoneSpecialForm,
  getItemSpritePath,
  getKeyWithData,
  LevelSlider,
  marks,
  PokeGoSlider,
  TypeRadioGroup,
} from '../../../utils/helpers/utils';
import { Box, FormControlLabel, Radio } from '@mui/material';

import APIService from '../../../services/api/api.service';

import './CalculateStats.scss';

import ATK_LOGO from '../../../assets/stats/attack.png';
import DEF_LOGO from '../../../assets/stats/defense.png';
import HP_LOGO from '../../../assets/stats/hp.png';
import Find from '../../../components/Find/Find';
import Candy from '../../../components/Sprites/Candy/Candy';
import CandyXL from '../../../components/Sprites/Candy/CandyXL';
import { IBattleLeagueCalculate, IStatsCalculate } from '../../../utils/models/calculate.model';
import DynamicInputCP from '../../../components/Commons/Inputs/DynamicInputCP';
import { useTitle } from '../../../utils/hooks/useTitle';
import { isUndefined, toNumber } from '../../../utils/extensions/extension';
import { getPokemonBattleLeagueIcon, getPokemonBattleLeagueName } from '../../../utils/helpers/compute';
import { BattleLeagueCPType } from '../../../utils/enums/compute.enum';
import { PokemonType } from '../../../enums/type.enum';
import { ItemName } from '../../News/enums/item-type.enum';
import {
  minCp,
  minIv,
  maxIv,
  minLevel,
  maxLevel,
  maxPokemonLevel,
  stepLevel,
} from '../../../utils/helpers/options-context.helpers';
import useSearch from '../../../composables/useSearch';
import ButtonMui from '../../../components/Commons/Buttons/ButtonMui';
import { useSnackbar } from '../../../contexts/snackbar.context';
import useSpinner from '../../../composables/useSpinner';
import type { CalculateStatsLevelResult } from '../../../services/models/tools-api.model';
import type { IPokemonFormModify } from '../../../core/models/API/form.model';
import { displayPokemonGoStat, displayPokemonGoStatDifference } from './calculate-stats-display';

const Calculate = () => {
  useTitle({
    title: 'Calculate CP&IV - Tool',
    description:
      'Calculate Pokémon GO CP and IV values with our advanced calculator. Optimize your Pokémon stats for battles, raids, and gym defense.',
    keywords: [
      'CP calculator',
      'IV calculator',
      'Pokémon GO stats',
      'CP optimization',
      'IV optimization',
      'Pokémon stats tool',
    ],
  });
  const { searchingToolCurrentDetails } = useSearch();

  const [searchCP, setSearchCP] = useState('');
  const [searchLevel, setSearchLevel] = useState<number>();

  const [ATKIv, setATKIv] = useState(0);
  const [DEFIv, setDEFIv] = useState(0);
  const [STAIv, setSTAIv] = useState(0);

  const [typePoke, setTypePoke] = useState(PokemonType.Normal);
  const [selectedForm, setSelectedForm] = useState<IPokemonFormModify>();
  const selectedFormType = selectedForm?.form.pokemonType;
  const isBattleModifierForm = selectedFormType === PokemonType.Shadow || selectedFormType === PokemonType.Purified;
  const calculatedPokemonType = isBattleModifierForm ? selectedFormType : typePoke;

  const [pokeStats, setPokeStats] = useState<IStatsCalculate>();
  const [statLevel, setStatLevel] = useState(1);
  const [statData, setStatData] = useState<CalculateStatsLevelResult>();
  const [levelResults, setLevelResults] = useState<Array<{ level: number; data: CalculateStatsLevelResult }>>([]);

  const [dataLittleLeague, setDataLittleLeague] = useState<IBattleLeagueCalculate>();
  const [dataGreatLeague, setDataGreatLeague] = useState<IBattleLeagueCalculate>();
  const [dataUltraLeague, setDataUltraLeague] = useState<IBattleLeagueCalculate>();
  const [dataMasterLeague, setDataMasterLeague] = useState<IBattleLeagueCalculate>();

  const { showSnackbar } = useSnackbar();
  const { showSpinner, hideSpinner } = useSpinner();
  const calculationRequest = useLatestRequest(hideSpinner);

  useEffect(() => {
    if (calculationRequest.cancel()) {
      hideSpinner();
    }
  }, [
    calculationRequest,
    hideSpinner,
    searchingToolCurrentDetails?.id,
    selectedForm,
    searchCP,
    searchLevel,
    calculatedPokemonType,
    ATKIv,
    DEFIv,
    STAIv,
  ]);

  const clearArrStats = () => {
    if (calculationRequest.cancel()) {
      hideSpinner();
    }
    setSearchCP('');
    setSearchLevel(undefined);
    setPokeStats(undefined);
    setStatLevel(1);
    setStatData(undefined);
    setLevelResults([]);
    setATKIv(0);
    setDEFIv(0);
    setSTAIv(0);
    setDataLittleLeague(undefined);
    setDataGreatLeague(undefined);
    setDataUltraLeague(undefined);
    setDataMasterLeague(undefined);
  };

  const calculateStatsPoke = useCallback(async () => {
    const selectedCP = Number(searchCP);
    if (!Number.isInteger(selectedCP) || selectedCP < minCp()) {
      showSnackbar(`Please input CP greater than or equal to ${minCp()}`, 'error');
      return;
    }
    const pokemonId = toNumber(searchingToolCurrentDetails?.id);
    const name = formatPokemonDisplayName(searchingToolCurrentDetails?.fullName);
    if (!pokemonId) {
      showSnackbar('Please select a Pokémon before calculating stats', 'error');
      return;
    }
    const signal = calculationRequest.start();
    showSpinner();
    try {
      const response = await APIService.postCalculateStats(
        {
          id: pokemonId,
          form: selectedForm
            ? getPokemonFormWithNoneSpecialForm(selectedForm.form.formName, selectedForm.form.pokemonType)
            : searchingToolCurrentDetails?.fullName,
          cp: selectedCP,
          level: searchLevel,
          pokemonType: calculatedPokemonType,
          iv: { atk: ATKIv, def: DEFIv, sta: STAIv },
          config: { minCp: minCp(), minLevel: minLevel(), maxLevel: maxLevel(), step: stepLevel() },
        },
        signal
      );
      if (signal.aborted) {
        return;
      }
      const result = response.data.data;
      if (!result.possible) {
        setPokeStats(undefined);
        setStatData(undefined);
        setLevelResults([]);
        setDataLittleLeague(undefined);
        setDataGreatLeague(undefined);
        setDataUltraLeague(undefined);
        setDataMasterLeague(undefined);
        showSnackbar(`${name} cannot reach CP ${result.stats.CP} with these IVs.`, 'info');
        return;
      }
      setPokeStats(result.stats);
      setStatLevel(result.stats.level);
      setStatData(result.current);
      setLevelResults(result.levels);
      setDataLittleLeague(result.leagues.little);
      setDataGreatLeague(result.leagues.great);
      setDataUltraLeague(result.leagues.ultra);
      setDataMasterLeague(result.leagues.master);
      showSnackbar(`Stats calculated for ${name} at CP ${result.stats.CP}.`, 'success');
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      setPokeStats(undefined);
      setStatData(undefined);
      setLevelResults([]);
      setDataLittleLeague(undefined);
      setDataGreatLeague(undefined);
      setDataUltraLeague(undefined);
      setDataMasterLeague(undefined);
      showSnackbar(getApiErrorMessage(error, 'Unable to calculate Pokémon stats.'), 'error');
    } finally {
      if (calculationRequest.finish(signal)) {
        hideSpinner();
      }
    }
  }, [
    searchingToolCurrentDetails?.id,
    ATKIv,
    DEFIv,
    STAIv,
    searchCP,
    searchLevel,
    searchingToolCurrentDetails?.fullName,
    selectedForm,
    calculatedPokemonType,
    showSnackbar,
    showSpinner,
    hideSpinner,
    calculationRequest,
  ]);

  const onCalculateStatsPoke = useCallback(
    (e: React.SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault();
      calculateStatsPoke();
    },
    [calculateStatsPoke]
  );

  const onHandleLevel = (level: number) => {
    const result = levelResults.find((item) => item.level === level)?.data;
    if (pokeStats && result) {
      setStatLevel(level);
      setStatData(result);
    }
  };

  const shadowAtkDisplayDifference = displayPokemonGoStatDifference(
    statData?.atkStat,
    statData?.atkStatDiff,
    'increase'
  );
  const shadowDefDisplayDifference = displayPokemonGoStatDifference(
    statData?.defStat,
    statData?.defStatDiff,
    'decrease'
  );

  const renderLeague = (cp: BattleLeagueCPType, dataLeague: IBattleLeagueCalculate | undefined) => (
    <>
      <tr className="tw-text-center">
        <td className="table-sub-header" colSpan={4}>
          <div className="tw-flex tw-items-center tw-justify-center tw-gap-2">
            <img alt="Image League" width={30} height={30} src={getPokemonBattleLeagueIcon(cp)} />
            <span className={dataLeague ? (dataLeague.isElidge ? '' : '!tw-text-error') : ''}>
              {getPokemonBattleLeagueName(cp)}
              {dataLeague && !dataLeague.isElidge && (
                <LabelBadge tone="error" className="tw-ml-1">
                  Not Eligible
                </LabelBadge>
              )}
            </span>
          </div>
        </td>
      </tr>
      <tr>
        <td>Level</td>
        <td colSpan={3}>{dataLeague?.isElidge ? dataLeague.level : '-'}</td>
      </tr>
      <tr>
        <td>CP</td>
        <td colSpan={3}>{dataLeague?.isElidge ? dataLeague.CP : '-'}</td>
      </tr>
      <tr>
        <td>
          <div className="tw-flex tw-items-center tw-gap-2">
            <img alt="Image Stardust" height={20} src={APIService.getItemSprite('stardust_painted')} />
            <span>Stardust Required</span>
          </div>
        </td>
        <td colSpan={3}>
          {dataLeague?.isElidge ? (
            <span className={`${getKeyWithData(PokemonType, statData?.pokemonType)?.toLowerCase()}-text`}>
              {dataLeague.rangeValue?.resultBetweenStardust}
            </span>
          ) : (
            '-'
          )}
        </td>
      </tr>
      <tr>
        <td>Candy Required</td>
        <td colSpan={3} className="!tw-p-0">
          <div className="tw-flex tw-items-center td-style custom-border-right tw-float-left tw-w-1/2">
            {dataLeague?.isElidge ? (
              <Candy id={searchingToolCurrentDetails?.id} className="tw-mr-2" />
            ) : (
              <img className="tw-mr-2" alt="Image Stardust" height={20} src={getItemSpritePath(ItemName.RareCandy)} />
            )}
            {dataLeague?.isElidge ? (
              <span
                className={
                  statData?.pokemonType !== PokemonType.Lucky
                    ? `${getKeyWithData(PokemonType, statData?.pokemonType)?.toLowerCase()}-text`
                    : ''
                }
              >
                {dataLeague.rangeValue?.resultBetweenCandy}
              </span>
            ) : (
              '-'
            )}
          </div>
          <div className="tw-flex tw-items-center td-style tw-float-right tw-w-1/2">
            {dataLeague?.isElidge ? (
              <CandyXL id={searchingToolCurrentDetails?.id} />
            ) : (
              <img className="tw-mr-2" alt="Image Stardust" height={20} src={getItemSpritePath(ItemName.XlRareCandy)} />
            )}
            {dataLeague?.isElidge ? (
              <span
                className={
                  statData?.pokemonType !== PokemonType.Lucky
                    ? `${getKeyWithData(PokemonType, statData?.pokemonType)?.toLowerCase()}-text`
                    : ''
                }
              >
                {dataLeague.rangeValue?.resultBetweenXLCandy}
              </span>
            ) : (
              '-'
            )}
          </div>
        </td>
      </tr>
      <tr>
        <td>Stats</td>
        <td className="tw-text-center">
          <div className="tw-flex tw-items-center tw-gap-2">
            <img alt="Image League" width={20} height={20} src={ATK_LOGO} />
            {dataLeague?.isElidge ? (
              <span className={statData?.pokemonType === PokemonType.Shadow ? '!tw-text-success' : ''}>
                {displayPokemonGoStat(dataLeague.stats?.atk)}
              </span>
            ) : (
              '-'
            )}
          </div>
        </td>
        <td className="tw-text-center">
          <div className="tw-flex tw-items-center tw-gap-2">
            <img alt="Image League" width={20} height={20} src={DEF_LOGO} />
            {dataLeague?.isElidge ? (
              <span className={statData?.pokemonType === PokemonType.Shadow ? '!tw-text-error' : ''}>
                {displayPokemonGoStat(dataLeague.stats?.def)}
              </span>
            ) : (
              '-'
            )}
          </div>
        </td>
        <td className="tw-text-center">
          <div className="tw-flex tw-items-center tw-gap-2">
            <img alt="Image League" width={20} height={20} src={HP_LOGO} />
            <span>{dataLeague?.isElidge ? displayPokemonGoStat(dataLeague.stats?.sta) : '-'}</span>
          </div>
        </td>
      </tr>
    </>
  );

  return (
    <Fragment>
      <div className="tw-container tw-mt-2 calculate-stats-page">
        <Find isHide clearStats={clearArrStats} setForm={setSelectedForm} includePokemonGoBattleModifiers />
        <h1 id="main" className="tw-text-center">
          Calculate Stats
        </h1>
        <form className="tw-mt-2" onSubmit={onCalculateStatsPoke.bind(this)}>
          <div className="form-group tw-flex tw-justify-center tw-text-center">
            <Box className="tw-w-1/2 tw-min-w-form">
              <div className="input-group tw-mb-3 tw-justify-center">
                <DynamicInputCP
                  statATK={searchingToolCurrentDetails?.statsGO?.atk}
                  statDEF={searchingToolCurrentDetails?.statsGO?.def}
                  statSTA={searchingToolCurrentDetails?.statsGO?.sta}
                  ivAtk={ATKIv}
                  ivDef={DEFIv}
                  ivSta={STAIv}
                  searchCP={searchCP}
                  setSearchCP={setSearchCP}
                  setSearchLevel={setSearchLevel}
                  minLevel={minLevel()}
                  maxLevel={calculatedPokemonType === PokemonType.Buddy ? maxLevel() : maxPokemonLevel()}
                  levelStep={stepLevel()}
                  minIv={minIv()}
                  maxIv={maxIv()}
                  minCp={minCp()}
                  label="Input CP"
                  width="50%"
                  minWidth={350}
                />
              </div>
            </Box>
          </div>
          <div className="form-group tw-flex tw-justify-center tw-text-center">
            <Box className="tw-w-1/2 tw-min-w-75">
              <div className="tw-flex tw-justify-between">
                <b>ATK</b>
                <b>{ATKIv}</b>
              </div>
              <PokeGoSlider
                value={ATKIv}
                aria-label="ATK marks"
                defaultValue={minIv()}
                min={minIv()}
                max={maxIv()}
                step={1}
                valueLabelDisplay="auto"
                marks={marks}
                onChange={(_, v) => {
                  setSearchCP('');
                  setSearchLevel(undefined);
                  setATKIv(v as number);
                }}
              />
              <div className="tw-flex tw-justify-between">
                <b>DEF</b>
                <b>{DEFIv}</b>
              </div>
              <PokeGoSlider
                value={DEFIv}
                aria-label="DEF marks"
                defaultValue={minIv()}
                min={minIv()}
                max={maxIv()}
                step={1}
                valueLabelDisplay="auto"
                marks={marks}
                onChange={(_, v) => {
                  setSearchCP('');
                  setSearchLevel(undefined);
                  setDEFIv(v as number);
                }}
              />
              <div className="tw-flex tw-justify-between">
                <b>STA</b>
                <b>{STAIv}</b>
              </div>
              <PokeGoSlider
                value={STAIv}
                aria-label="STA marks"
                defaultValue={minIv()}
                min={minIv()}
                max={maxIv()}
                step={1}
                valueLabelDisplay="auto"
                marks={marks}
                onChange={(_, v) => {
                  setSearchCP('');
                  setSearchLevel(undefined);
                  setSTAIv(v as number);
                }}
              />
            </Box>
          </div>
          {!isBattleModifierForm && (
            <div className="tw-flex tw-justify-center tw-text-center">
              <TypeRadioGroup
                row
                aria-labelledby="row-types-group-label"
                name="row-types-group"
                defaultValue={PokemonType.Normal}
                onChange={(e) => {
                  setSearchCP('');
                  setSearchLevel(undefined);
                  setPokeStats(undefined);
                  setStatData(undefined);
                  setLevelResults([]);
                  setStatLevel(0);
                  setDataLittleLeague(undefined);
                  setDataGreatLeague(undefined);
                  setDataUltraLeague(undefined);
                  setDataMasterLeague(undefined);
                  setTypePoke(toNumber(e.target.value));
                }}
              >
                <FormControlLabel
                  value={PokemonType.Normal}
                  control={<Radio />}
                  label={<span>{getKeyWithData(PokemonType, PokemonType.Normal)}</span>}
                />
                <FormControlLabel
                  value={PokemonType.Buddy}
                  control={<Radio />}
                  label={
                    <div className="tw-flex tw-items-center tw-gap-2">
                      <img height={28} alt="Image Buddy" src={APIService.getPokeBuddy()} />
                      <span>{getKeyWithData(PokemonType, PokemonType.Buddy)}</span>
                    </div>
                  }
                />
                <FormControlLabel
                  value={PokemonType.Lucky}
                  control={<Radio />}
                  label={
                    <div className="tw-flex tw-items-center tw-gap-2">
                      <img height={28} alt="Image Lucky" src={APIService.getPokeLucky()} />
                      <span>{getKeyWithData(PokemonType, PokemonType.Lucky)}</span>
                    </div>
                  }
                />
              </TypeRadioGroup>
            </div>
          )}
          <div className="form-group tw-flex tw-justify-center tw-text-center tw-mt-2">
            <ButtonMui type="submit" label="Calculate" />
          </div>
        </form>
        <div>
          <div className="tw-flex tw-justify-center tw-text-center tw-h-20">
            <Box className="tw-w-3/5 tw-min-w-content">
              <div className="tw-flex tw-justify-between">
                <b>Level</b>
                <b>{statData ? statLevel : 'None'}</b>
              </div>
              <LevelSlider
                aria-label="Level"
                value={statLevel}
                defaultValue={minLevel()}
                valueLabelDisplay="off"
                step={stepLevel()}
                min={minLevel()}
                max={calculatedPokemonType === PokemonType.Buddy ? maxLevel() : maxPokemonLevel()}
                marks={pokeStats ? [{ value: pokeStats.level, label: 'Result LV' }] : false}
                disabled={!pokeStats}
                onChange={(_, value) => onHandleLevel(value as number)}
              />
            </Box>
          </div>
          <div className="tw-flex tw-justify-center tw-mt-3">
            <Box className="tw-w-full tw-min-w-content tw-overflow-x-auto md:tw-w-4/5">
              <div className="row">
                <div className="col !tw-p-0">
                  <table className="table-info">
                    <thead>
                      <tr className="tw-text-center">
                        <th colSpan={2}>Simulate Power Up Pokémon</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Pokémon Level</td>
                        <td>{statLevel && statData ? statLevel : '-'}</td>
                      </tr>
                      <tr>
                        <td>Power Up Count</td>
                        <td>
                          {statData
                            ? !isUndefined(statData.powerUpCount)
                              ? statData.powerUpCount
                              : 'Unavailable'
                            : '-'}
                        </td>
                      </tr>
                      <tr>
                        <td>CP</td>
                        <td>{statData ? statData.CP : '-'}</td>
                      </tr>
                      <tr>
                        <td>
                          <div className="tw-flex tw-items-center tw-gap-2">
                            <img alt="Image Stardust" height={20} src={APIService.getItemSprite('stardust_painted')} />
                            <span>Stardust Required</span>
                          </div>
                        </td>
                        <td>
                          {statData ? (
                            statData.resultBetweenStardust > 0 ? (
                              <span>
                                {statData.resultBetweenStardust}
                                {statData.pokemonType && toNumber(statData.resultBetweenStardustDiff) > 0 && (
                                  <Fragment>
                                    {statData.pokemonType === PokemonType.Shadow && (
                                      <span className="shadow-text"> (+{statData.resultBetweenStardustDiff})</span>
                                    )}
                                    {statData.pokemonType === PokemonType.Purified && (
                                      <span className="purified-text"> (-{statData.resultBetweenStardustDiff})</span>
                                    )}
                                    {statData.pokemonType === PokemonType.Lucky && (
                                      <span className="buddy-text"> (-{statData.resultBetweenStardustDiff})</span>
                                    )}
                                  </Fragment>
                                )}
                              </span>
                            ) : (
                              'Unavailable'
                            )
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <div className="tw-flex tw-items-center tw-gap-2">
                            {statData ? (
                              <Candy id={searchingToolCurrentDetails?.id} />
                            ) : (
                              <img alt="Image Stardust" height={20} src={getItemSpritePath(ItemName.RareCandy)} />
                            )}
                            <span>Candy Required</span>
                          </div>
                        </td>
                        <td>
                          {statData ? (
                            statData.resultBetweenCandy > 0 ? (
                              <span>
                                {statData.resultBetweenCandy}
                                {statData.pokemonType && toNumber(statData.resultBetweenCandyDiff) > 0 && (
                                  <Fragment>
                                    {statData.pokemonType === PokemonType.Shadow && (
                                      <span className="shadow-text"> (+{statData.resultBetweenCandyDiff})</span>
                                    )}
                                    {statData.pokemonType === PokemonType.Purified && (
                                      <span className="purified-text"> (-{statData.resultBetweenCandyDiff})</span>
                                    )}
                                    {statData.pokemonType === PokemonType.Lucky && (
                                      <span className="buddy-text"> (-{statData.resultBetweenCandyDiff})</span>
                                    )}
                                  </Fragment>
                                )}
                              </span>
                            ) : (
                              'Unavailable'
                            )
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <div className="tw-flex tw-items-center tw-gap-2">
                            {statData ? (
                              <CandyXL id={searchingToolCurrentDetails?.id} />
                            ) : (
                              <img alt="Image Stardust" height={20} src={getItemSpritePath(ItemName.XlRareCandy)} />
                            )}
                            <span>XL Candy Required</span>
                          </div>
                        </td>
                        <td>
                          {statData ? (
                            statData.resultBetweenXLCandy > 0 ? (
                              <span>
                                {statData.resultBetweenXLCandy}
                                {statData.pokemonType && toNumber(statData.resultBetweenXLCandyDiff) > 0 && (
                                  <Fragment>
                                    {statData.pokemonType === PokemonType.Shadow && (
                                      <span className="shadow-text"> (+{statData.resultBetweenXLCandyDiff})</span>
                                    )}
                                    {statData.pokemonType === PokemonType.Purified && (
                                      <span className="purified-text"> (-{statData.resultBetweenXLCandyDiff})</span>
                                    )}
                                    {statData.pokemonType === PokemonType.Lucky && (
                                      <span className="buddy-text"> (-{statData.resultBetweenXLCandyDiff})</span>
                                    )}
                                  </Fragment>
                                )}
                              </span>
                            ) : (
                              'Unavailable'
                            )
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                      <tr className="tw-text-center">
                        <td className="table-sub-header" colSpan={2}>
                          Stats
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <div className="tw-flex tw-items-center tw-gap-2">
                            <img alt="Image League" width={20} height={20} src={ATK_LOGO} />
                            <span>ATK</span>
                          </div>
                        </td>
                        <td>
                          {statData ? (
                            statData.pokemonType !== PokemonType.Shadow ? (
                              displayPokemonGoStat(statData.stats.atk)
                            ) : (
                              <Fragment>
                                {displayPokemonGoStat(statData.atkStat)}
                                {shadowAtkDisplayDifference > 0 && (
                                  <span className="tw-text-success tw-font-medium">{` (+${shadowAtkDisplayDifference})`}</span>
                                )}
                              </Fragment>
                            )
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <div className="tw-flex tw-items-center tw-gap-2">
                            <img alt="Image League" width={20} height={20} src={DEF_LOGO} />
                            <span>DEF</span>
                          </div>
                        </td>
                        <td>
                          {statData ? (
                            statData.pokemonType !== PokemonType.Shadow ? (
                              displayPokemonGoStat(statData.stats.def)
                            ) : (
                              <Fragment>
                                {displayPokemonGoStat(statData.defStat)}
                                {shadowDefDisplayDifference > 0 && (
                                  <span className="tw-text-error tw-font-medium">{` (-${shadowDefDisplayDifference})`}</span>
                                )}
                              </Fragment>
                            )
                          ) : (
                            '-'
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td>
                          <div className="tw-flex tw-items-center tw-gap-2">
                            <img alt="Image League" width={20} height={20} src={HP_LOGO} />
                            <span>HP</span>
                          </div>
                        </td>
                        <td>{statData ? displayPokemonGoStat(statData.stats.sta) : '-'}</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="col !tw-p-0">
                  <table className="table-info battle-league">
                    <thead className="tw-text-center">
                      <tr>
                        <th colSpan={5}>Recommend in Battle League</th>
                      </tr>
                    </thead>
                    <tbody>
                      {renderLeague(BattleLeagueCPType.Little, dataLittleLeague)}
                      {renderLeague(BattleLeagueCPType.Great, dataGreatLeague)}
                      {renderLeague(BattleLeagueCPType.Ultra, dataUltraLeague)}
                      {renderLeague(BattleLeagueCPType.Master, dataMasterLeague)}
                    </tbody>
                  </table>
                </div>
              </div>
            </Box>
          </div>
        </div>
        <hr />
      </div>
    </Fragment>
  );
};

export default Calculate;
