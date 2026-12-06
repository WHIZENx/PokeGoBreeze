import { formatPokemonDisplayName } from '../../../utils/pokemon/pokemon-display-name';
import { useSnackbar } from '../../../contexts/snackbar.context';
import { getApiErrorMessage } from '../../../services/api/api-error';
import { Checkbox, FormControlLabel } from '@mui/material';
import React, { Fragment, useEffect, useRef, useState } from 'react';
import SelectBadge from '../../../components/Commons/Selects/SelectBadge';
import Find from '../../../components/Find/Find';
import Circle from '../../../components/Sprites/Circle/Circle';
import APIService from '../../../services/api/api.service';
import {
  createDataRows,
  getItemSpritePath,
  getKeyWithData,
  getPokemonFormWithNoneSpecialForm,
  LevelSlider,
} from '../../../utils/helpers/utils';

import './CatchChance.scss';
import {
  DynamicObj,
  getValueOrDefault,
  isUndefined,
  safeObjectEntries,
  toFloatWithPadding,
} from '../../../utils/extensions/extension';
import {
  Medal,
  MedalType,
  DataAdvance,
  PokemonCatchChance,
  AdvanceOption,
  PokeBallThreshold,
  ThrowThreshold,
  PokeBallOption,
} from './models/catch-chance.model';
import { PokeBallType } from './enums/poke-ball.enum';
import { PokemonType, ThrowType } from '../../../enums/type.enum';
import { BadgeType } from '../../../components/enums/badge-type.enum';
import { ItemName } from '../../News/enums/item-type.enum';
import { IPokemonFormModify } from '../../../core/models/API/form.model';
import { IPokemonDetail } from '../../../core/models/API/info.model';
import { useTitle } from '../../../utils/hooks/useTitle';
import {
  maxEncounterPlayerLevel,
  maxPokemonLevel,
  maxQuestEncounterPlayerLevel,
  minLevel,
  stepLevel,
} from '../../../utils/helpers/options-context.helpers';
import useSearch from '../../../composables/useSearch';
import SelectMui from '../../../components/Commons/Selects/SelectMui';
import BackdropMui from '../../../components/Commons/Backdrops/BackdropMui';
import { encounterProbabilityPercent, encounterTimeSeconds } from './catch-chance-display';

const balls = createDataRows<PokeBallThreshold>(
  {
    name: 'Poké Ball',
    itemName: ItemName.PokeBall,
    threshold: 1,
    pokeBallType: PokeBallType.PokeBall,
  },
  {
    name: 'Great Ball',
    itemName: ItemName.GreatBall,
    threshold: 1.5,
    pokeBallType: PokeBallType.GreatBall,
  },
  {
    name: 'Ultra Ball',
    itemName: ItemName.UltraBall,
    threshold: 2,
    pokeBallType: PokeBallType.UltraBall,
  }
);
const throws = createDataRows<ThrowThreshold>(
  { name: 'Normal Throw', threshold: [], throwType: ThrowType.Normal },
  { name: 'Nice Throw', threshold: [], throwType: ThrowType.Nice },
  { name: 'Great Throw', threshold: [], throwType: ThrowType.Great },
  { name: 'Excellent Throw', threshold: [], throwType: ThrowType.Excellent }
);

const CATCH_CHANCE_EXCLUDED_POKEMON_TYPES = [PokemonType.Purified] as const;

const CatchChance = () => {
  const { showSnackbar } = useSnackbar();
  const { searchingToolCurrentDetails } = useSearch();
  const circleDistance = useRef(200);

  const [form, setForm] = useState<IPokemonFormModify>();

  const [, setStatATK] = useState(0);
  const [, setStatDEF] = useState(0);
  const [, setStatSTA] = useState(0);

  const [data, setData] = useState<PokemonCatchChance>();
  const [dataAdv, setDataAdv] = useState(new DataAdvance());
  const [medal, setMedal] = useState(new Medal());
  const [level, setLevel] = useState(minLevel());
  const [radius, setRadius] = useState(circleDistance.current / 2);
  const [advThrow, setAdvThrow] = useState<ThrowThreshold>();
  const [advanceOption, setAdvanceOption] = useState(new AdvanceOption());
  const { ballType, isNormalThrow } = advanceOption;
  const [colorCircle, setColorCircle] = useState('#00ff00');
  const [calculatedCp, setCalculatedCp] = useState(0);
  const [isEncounter, setIsEncounter] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [options, setOptions] = useState(new PokeBallOption());
  const { isAdvance, isCurveBall, isRazzBerry, isGoldenRazzBerry, isSilverPinaps } = options;
  const isShadow = form?.form.pokemonType === PokemonType.Shadow;

  useTitle({
    title: 'Calculate Catch Chance - Tool',
    description:
      'Calculate the probability of catching any Pokémon in Pokémon GO based on ball type, berries, throw accuracy, and medals.',
    keywords: [
      'Pokémon GO',
      'catch rate',
      'catch calculator',
      'catch chance',
      'Poké Ball',
      'Great Ball',
      'Ultra Ball',
      'PokéGO Breeze',
    ],
  });

  useEffect(() => {
    if (searchingToolCurrentDetails) {
      findCatchCapture(searchingToolCurrentDetails);
    }
  }, [searchingToolCurrentDetails]);

  useEffect(() => {
    if (!form?.defaultId || !data || !medal.typePri) {
      return;
    }
    const selectedForm = getPokemonFormWithNoneSpecialForm(form.form.formName, form.form.pokemonType);
    const url = APIService.getCatchChance({
      id: form.defaultId,
      form: selectedForm,
      level,
      primaryMedal: medal.typePri.priority,
      secondaryMedal: medal.typeSec?.type ? medal.typeSec.priority : -1,
      ball: ballType,
      radius,
      normalThrow: isNormalThrow,
      curve: isCurveBall,
      razz: isRazzBerry,
      goldenRazz: isGoldenRazzBerry,
      silverPinap: isSilverPinaps,
      shadow: isShadow,
    });
    const controller = new AbortController();
    const { signal } = controller;
    APIService.getFetchUrl<{
      data: {
        matrix: DynamicObj<DynamicObj<number>>;
        cp: number;
        ringChance: number;
        advanced: { result: number; throwType: ThrowType };
      };
    }>(url, { signal })
      .then(({ data: response }) => {
        if (signal.aborted) {
          return;
        }
        const selectedBall = balls[ballType];
        const selectedThrow = throws[response.data.advanced.throwType];
        setAdvThrow(selectedThrow);
        setData((current) => (current ? { ...current, result: response.data.matrix } : current));
        setCalculatedCp(response.data.cp);
        setColorCircle(checkValueColor(response.data.ringChance));
        if (selectedBall) {
          setDataAdv(
            DataAdvance.create({
              result: response.data.advanced.result,
              ballName: selectedBall.name,
              ballItemName: selectedBall.itemName,
              pokeBallType: selectedBall.pokeBallType,
              throwText: selectedThrow?.name ?? 'Normal Throw',
              throwType: response.data.advanced.throwType,
            })
          );
        }
      })
      .catch((error: unknown) => {
        if (!signal.aborted) {
          setCalculatedCp(0);
          setDataAdv(new DataAdvance());
          setData((current) => (current ? { ...current, result: undefined } : current));
          showSnackbar(getApiErrorMessage(error, 'Unable to calculate the catch chance.'), 'error');
        }
      });
    return () => {
      controller.abort();
    };
  }, [
    form?.defaultId,
    form?.form.formName,
    form?.form.pokemonType,
    data?.baseCaptureRate,
    data?.shadowBaseCaptureRate,
    showSnackbar,
    radius,
    medal,
    level,
    isCurveBall,
    isRazzBerry,
    isGoldenRazzBerry,
    isSilverPinaps,
    ballType,
    isNormalThrow,
    isShadow,
  ]);

  useEffect(() => {
    setIsLoading(false);
  }, [form]);

  const findCatchCapture = (pokemon: Partial<IPokemonDetail>) => {
    if (!pokemon || !pokemon.encounter || isUndefined(pokemon.encounter.movementTimerS) || !pokemon.types) {
      setIsEncounter(false);
      return;
    }
    setIsEncounter(true);
    let medalType = new Medal();
    const [typePri, typeSec] = pokemon.types;
    medalType = Medal.create({
      ...medalType,
      typePri: MedalType.create({
        type: typePri,
        priority: medal && medal.typePri ? medal.typePri.priority : BadgeType.None,
      }),
    });
    if (typeSec) {
      medalType = Medal.create({
        ...medalType,
        typeSec: MedalType.create({
          type: typeSec,
          priority: medal && medal.typeSec ? medal.typeSec.priority : BadgeType.None,
        }),
      });
    }
    setMedal(medalType);
    setData(pokemon.encounter);
  };

  const onSetPriorityPri = (priority: BadgeType) => {
    setMedal(
      Medal.create({
        ...medal,
        typePri: MedalType.create({
          ...medal.typePri,
          priority,
        }),
      })
    );
  };

  const onSetPrioritySec = (priority: BadgeType) => {
    setMedal(
      Medal.create({
        ...medal,
        typeSec: MedalType.create({
          ...medal.typeSec,
          priority,
        }),
      })
    );
  };

  const onHandleLevel = (v: number) => {
    if (data) {
      setLevel(v);
    }
  };

  const onHandleRadius = (v: number) => {
    if (data) {
      setRadius(v);
    }
  };

  const checkValueColor = (value: number) => {
    if (value >= 66) {
      return `rgb(${255 - Math.round(((value - 66) * 255) / 34)}, 255, 0)`;
    } else if (value >= 36) {
      return `rgb(255, ${165 + Math.round(((value - 36) * 165) / 64)}, 0)`;
    } else if (value >= 26) {
      return `rgb(255, ${Math.round((165 / 10) * (value - 26))}, 0)`;
    } else {
      return '#ff0000';
    }
  };

  const getChanceCellStyle = (value: number): React.CSSProperties => ({
    color: 'var(--text-primary)',
    textDecorationColor: checkValueColor(value),
    textDecorationLine: 'underline',
    textDecorationThickness: '4px',
    textUnderlineOffset: '4px',
  });

  const clearStats = () => {
    setIsLoading(true);
  };

  return (
    <div className="tw-container tw-mt-2 tw-pb-3">
      <div className="row !tw-m-0">
        <div className="md:tw-w-1/2 !tw-p-0">
          <div className="tw-flex tw-justify-center">
            <Find
              isHide
              clearStats={clearStats}
              title="Select Pokémon"
              setStatATK={setStatATK}
              setStatDEF={setStatDEF}
              setStatSTA={setStatSTA}
              setForm={setForm}
              includePokemonGoBattleModifiers
              excludedPokemonTypes={CATCH_CHANCE_EXCLUDED_POKEMON_TYPES}
            />
          </div>
        </div>
        <div className="tw-relative tw-w-full tw-min-w-0 !tw-p-0 md:tw-w-1/2">
          <BackdropMui open={!isEncounter} isShowOnAbove={false} backgroundColor="var(--custom-background-unavailable)">
            <div className="tw-flex tw-justify-center tw-items-center tw-text-center">
              <h5 className="text-not-encounter">
                <b>
                  {formatPokemonDisplayName(getPokemonFormWithNoneSpecialForm(form?.form.name, form?.form.pokemonType))}
                </b>{' '}
                cannot be encountered in wild.
              </h5>
            </div>
          </BackdropMui>
          <div className="tw-flex tw-justify-center !tw-m-0">
            <div className="tw-min-w-0 tw-max-w-full">
              {medal && (
                <SelectBadge
                  type={medal.typePri.type}
                  priority={medal.typePri.priority}
                  setPriority={onSetPriorityPri}
                />
              )}
              {medal && medal.typeSec.type && (
                <SelectBadge
                  type={medal.typeSec.type}
                  priority={medal.typeSec.priority}
                  setPriority={onSetPrioritySec}
                />
              )}
              <div className="tw-flex tw-flex-wrap tw-justify-center tw-w-full tw-mt-2 tw-gap-2">
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={isCurveBall}
                      onChange={(_, check) => setOptions(PokeBallOption.create({ ...options, isCurveBall: check }))}
                    />
                  }
                  label="Curve Ball"
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={isRazzBerry}
                      onChange={(_, check) =>
                        setOptions(
                          PokeBallOption.create({
                            ...options,
                            isRazzBerry: check,
                            isSilverPinaps: check ? false : check,
                            isGoldenRazzBerry: check ? false : check,
                          })
                        )
                      }
                    />
                  }
                  label={
                    <div className="tw-flex tw-items-center tw-gap-2">
                      <img alt="Icon Item" height={32} src={getItemSpritePath(ItemName.RazzBerry)} />
                      <span>Razz Berry</span>
                    </div>
                  }
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={isGoldenRazzBerry}
                      onChange={(_, check) =>
                        setOptions(
                          PokeBallOption.create({
                            ...options,
                            isGoldenRazzBerry: check,
                            isSilverPinaps: check ? false : check,
                            isRazzBerry: check ? false : check,
                          })
                        )
                      }
                    />
                  }
                  label={
                    <div className="tw-flex tw-items-center tw-gap-2">
                      <img alt="Icon Item" height={32} src={APIService.getItemSprite('Item_0706')} />
                      <span>Golden Razz Berry</span>
                    </div>
                  }
                />
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={isSilverPinaps}
                      onChange={(_, check) =>
                        setOptions(
                          PokeBallOption.create({
                            ...options,
                            isSilverPinaps: check,
                            isGoldenRazzBerry: check ? false : check,
                            isRazzBerry: check ? false : check,
                          })
                        )
                      }
                    />
                  }
                  label={
                    <div className="tw-flex tw-items-center tw-gap-2">
                      <img alt="Icon Item" height={32} src={getItemSpritePath(ItemName.GoldenPinapBerry)} />
                      <span>Silver Pinaps</span>
                    </div>
                  }
                />
              </div>
              <div className="tw-flex tw-w-full tw-justify-center tw-mt-2 tw-px-3">
                <LevelSlider
                  aria-label="Level"
                  className="tw-w-3/4 tw-max-w-[400px]"
                  value={level}
                  defaultValue={minLevel()}
                  valueLabelDisplay="off"
                  marks={[
                    {
                      value: maxQuestEncounterPlayerLevel(),
                      label: <span className="tw-relative -tw-top-px">Max LV encounter in quest</span>,
                    },
                    {
                      value: maxEncounterPlayerLevel(),
                      label: <span className="tw-relative tw-bottom-5">Max LV encounter in wild</span>,
                    },
                  ]}
                  step={stepLevel()}
                  min={minLevel()}
                  max={maxPokemonLevel()}
                  disabled={!data}
                  onChange={(_, v) => onHandleLevel(v as number)}
                />
              </div>
              {!isAdvance && isEncounter && data?.result && (
                <div className="catch-chance-results tw-relative tw-mt-4" data-testid="catch-chance-results">
                  <BackdropMui open={isLoading} isShowOnAbove={false} noneCircular />
                  <div className="table-container">
                    <table className="table-catch-chance table-catch-chance-compact tw-w-full">
                      <thead>
                        <tr>
                          <th>Throwing</th>
                          {balls.map((value, index) => (
                            <th key={index}>
                              <div className="tw-flex tw-items-center tw-justify-center tw-gap-2">
                                <img alt="Icon Item" height={32} src={getItemSpritePath(value.itemName)} />
                                <span>{value.name}</span>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {throws.map((value, index) => (
                          <tr key={index} className="tw-text-center">
                            <td>{value.name}</td>
                            {safeObjectEntries(data.result)
                              .reduce(
                                (p, c) => [
                                  ...p,
                                  c[1][
                                    getValueOrDefault(String, getKeyWithData(ThrowType, value.throwType)?.toLowerCase())
                                  ],
                                ],
                                [] as number[]
                              )
                              .map((chance: number, chanceIndex) => (
                                <td key={chanceIndex} style={getChanceCellStyle(chance)}>
                                  {Math.round(chance)} %
                                </td>
                              ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
              <div className="tw-flex tw-w-full tw-mt-2 tw-justify-center tw-gap-3">
                {data?.baseFleeRate && (
                  <div className="tw-w-1/4 tw-text-center tw-inline-block">
                    <h1>FLEE</h1>
                    <hr className="tw-w-full" />
                    <h5>{Math.round(data.baseFleeRate * 100)}%</h5>
                  </div>
                )}
                <div className="tw-w-1/4 tw-text-center tw-inline-block">
                  <h1>CP</h1>
                  <hr className="tw-w-full" />
                  <h5>{calculatedCp}</h5>
                </div>
                <div className="tw-w-1/4 tw-text-center tw-inline-block">
                  <h1>LEVEL</h1>
                  <hr className="tw-w-full" />
                  <h5>{level}</h5>
                </div>
              </div>
              <div className="tw-flex tw-w-full tw-mt-2 tw-justify-center tw-gap-3">
                {data?.baseFleeRate && (
                  <div className="tw-w-1/4 tw-text-center tw-inline-block">
                    <h1>Attack</h1>
                    <hr className="tw-w-full" />
                    <h5>
                      {data &&
                        `${encounterProbabilityPercent(
                          data.attackProbability,
                          data.shadowAttackProbability,
                          isShadow
                        )}%`}
                    </h5>
                    <p>{data && `Time: ${toFloatWithPadding(encounterTimeSeconds(data.attackTimerS), 2)} sec`}</p>
                  </div>
                )}
                <div className="tw-w-1/4 tw-text-center tw-inline-block">
                  <h1>Dodge</h1>
                  <hr className="tw-w-full" />
                  <h5>
                    {data &&
                      `${encounterProbabilityPercent(data.dodgeProbability, data.shadowDodgeProbability, isShadow)}%`}
                  </h5>
                  <p>{data && `Time: ${toFloatWithPadding(encounterTimeSeconds(data.dodgeDurationS), 2)} sec`}</p>
                </div>
              </div>
            </div>
          </div>
          <div className="tw-flex tw-justify-center">
            <FormControlLabel
              control={
                <Checkbox
                  checked={isAdvance}
                  onChange={(_, check) => {
                    setOptions(PokeBallOption.create({ ...options, isAdvance: check }));
                  }}
                />
              }
              label="Advance options"
            />
          </div>
          {isAdvance && (
            <Fragment>
              <div className="tw-flex tw-justify-center tw-w-full">
                <div className="tw-flex tw-flex-wrap tw-justify-center tw-gap-2 !tw-w-fit">
                  <SelectMui
                    formSx={{ m: 1, width: 150 }}
                    inputLabel="Ball"
                    value={ballType}
                    onChangeSelect={(value) => setAdvanceOption({ ...advanceOption, ballType: value })}
                    menuItems={balls.map((value) => ({
                      className: 'tw-flex tw-gap-1',
                      value: value.pokeBallType,
                      label: (
                        <div className="tw-flex tw-items-center tw-gap-1">
                          <img alt="Icon Item" height={16} src={getItemSpritePath(value.itemName)} />
                          <span>{value.name}</span>
                        </div>
                      ),
                    }))}
                  />
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={isNormalThrow}
                        onChange={(_, check) => setAdvanceOption({ ...advanceOption, isNormalThrow: check })}
                      />
                    }
                    label="Normal Throw "
                  />
                </div>
              </div>
              <div className="row tw-mt-2 tw-relative !tw-m-0">
                <BackdropMui open={isNormalThrow} isShowOnAbove={false} noneCircular />
                <div className="md:tw-w-1/2">
                  <div className="tw-flex tw-flex-wrap tw-h-full tw-justify-center tw-items-center">
                    <div className="tw-w-full tw-text-center">
                      <LevelSlider
                        aria-label="Radius"
                        className="tw-w-full tw-max-w-75"
                        value={radius}
                        defaultValue={100}
                        valueLabelDisplay="off"
                        step={1}
                        min={0}
                        max={100}
                        marks={false}
                        disabled={!data}
                        onChange={(_, v) => onHandleRadius(v as number)}
                      />
                    </div>
                    <div className="tw-w-1/2 tw-text-center tw-inline-block tw-mb-3">
                      <h1>Radius</h1>
                      <hr className="tw-w-full" />
                      <h5>{radius}</h5>
                    </div>
                  </div>
                </div>
                <div className="md:tw-w-1/2 tw-flex tw-flex-col tw-justify-center tw-items-center !tw-p-0">
                  {advThrow && <h5 className="tw-text-center">{getKeyWithData(ThrowType, advThrow.throwType)}!</h5>}
                  <div className="tw-flex tw-justify-center tw-relative">
                    <Circle line={2} color="lightgray" size={circleDistance.current} />
                    <div className="tw-absolute circle-ring">
                      <Circle
                        line={2}
                        color={colorCircle}
                        size={circleDistance.current - ((100 - radius) * circleDistance.current) / 100}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Fragment>
          )}
          {isAdvance && isEncounter && (
            <div className="catch-chance-results tw-relative tw-mt-4" data-testid="catch-chance-results">
              <BackdropMui open={isLoading} isShowOnAbove={false} noneCircular />
              <div className="table-container">
                <table className="table-catch-chance table-catch-chance-compact tw-w-full">
                  <thead>
                    <tr>
                      <th>Throwing</th>
                      <th>
                        <div className="tw-flex tw-items-center tw-justify-center tw-gap-2">
                          <img alt="Icon Item" height={32} src={getItemSpritePath(dataAdv.ballItemName)} />
                          <span>{dataAdv.ballName}</span>
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="tw-text-center">
                      <td>{dataAdv.throwText}</td>
                      <td style={getChanceCellStyle(dataAdv.result)}>{Math.round(dataAdv.result)} %</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
      <hr />
      {!isAdvance && isEncounter && data?.result && (
        <div className="tw-container tw-mt-2">
          <table>
            <thead />
            <tbody>
              <tr>
                <td className="tw-text-center tw-w-1/4 tw-bg-table-info">
                  <b>The Throw</b>
                </td>
                <td className="tw-w-3/4">
                  Throwing inside the circle gives you an increased chance to catch, with the multiplier ranging between
                  1 - 2 times. We&apos;ve taken the averages of the circles, where the nice throw gives you a 1.15 times
                  multiplier, the great throw gives you a 1.5 times multiplier and excellent throw gives you a 1.85
                  times multiplier.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default CatchChance;
