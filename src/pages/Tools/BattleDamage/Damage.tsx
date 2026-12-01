import LabelBadge from '../../../components/Commons/Badges/LabelBadge';
import useLatestRequest from '../../../utils/hooks/useLatestRequest';
import { getApiErrorMessage } from '../../../services/api/api-error';
import { Checkbox, Chip, FormControlLabel, Switch } from '@mui/material';
import React, { Fragment, useCallback, useEffect, useMemo, useState } from 'react';

import { capitalize, getKeyWithData, isSpecialFormType, LevelRating } from '../../../utils/helpers/utils';

import './Damage.scss';
import TypeInfo from '../../../components/Sprites/Type/Type';
import { Box } from '@mui/system';
import DamageTable from './DamageTable';

import ATK_LOGO from '../../../assets/stats/attack.png';
import { Favorite, FavoriteBorder } from '@mui/icons-material';
import Find from '../../../components/Find/Find';
import StatsDamageTable from './StatsDamageTable';

import SelectCustomMove from '../../../components/Commons/Selects/SelectCustomMove';
import { findStabType } from '../../../utils/helpers/compute';
import { ICombat } from '../../../core/models/combat.model';
import { PokemonDmgOption } from '../../../core/models/damage.model';
import { useTitle } from '../../../utils/hooks/useTitle';
import {
  combineClasses,
  getValueOrDefault,
  padding,
  safeObjectEntries,
  toNumber,
} from '../../../utils/extensions/extension';
import { MaxMoveType, PokemonType, ThrowType, TypeMove } from '../../../enums/type.enum';
import {
  getMultiplyFriendship,
  getThrowCharge,
  maxIv,
  maxTrainerFriendshipLevel,
} from '../../../utils/helpers/options-context.helpers';
import useSearch from '../../../composables/useSearch';
import SelectMui from '../../../components/Commons/Selects/SelectMui';
import ButtonMui from '../../../components/Commons/Buttons/ButtonMui';
import { useSnackbar } from '../../../contexts/snackbar.context';
import APIService from '../../../services/api/api.service';
import useSpinner from '../../../composables/useSpinner';
import { defaultMaxMoveLevel, getMaxMoveLevelValue } from '../../../utils/battle/max-move';

const chargeBadgeColors: Record<string, string> = {
  normal: 'tw-border-slate-400 tw-bg-slate-200 tw-text-slate-900',
  nice: 'tw-border-sky-400 tw-bg-sky-100 tw-text-sky-900',
  great: 'tw-border-amber-400 tw-bg-amber-100 tw-text-amber-900',
  excellent: 'tw-border-emerald-400 tw-bg-emerald-100 tw-text-emerald-900',
};

interface IFilter {
  isWeather: boolean;
  isDodge: boolean;
  isTrainer: boolean;
  friendshipLevel: number;
  throwLevel: number;
}

class Filter implements IFilter {
  isWeather = false;
  isDodge = false;
  isTrainer = false;
  friendshipLevel = 0;
  throwLevel = ThrowType.Excellent;

  static create(value: IFilter) {
    const obj = new Filter();
    Object.assign(obj, value);
    return obj;
  }
}

const Damage = () => {
  useTitle({
    title: 'Damage Simulator - Battle Simulator',
    description:
      'Simulate battle damage in Pokémon GO with our advanced damage calculator. Compare Pokémon attacks, optimize movesets, and plan your battle strategy.',
    keywords: [
      'damage simulator',
      'battle simulator',
      'Pokémon GO battles',
      'damage calculator',
      'move damage',
      'battle strategy',
    ],
  });
  const { searchingToolCurrentData, searchingToolObjectData } = useSearch();

  const [move, setMove] = useState<ICombat>();
  const [maxMoveLevel, setMaxMoveLevel] = useState(defaultMaxMoveLevel);

  const [statLevel, setStatLevel] = useState(1);
  const [statType, setStatType] = useState(PokemonType.Normal);

  const [statLevelObj, setStatLevelObj] = useState(1);
  const [statTypeObj, setStatTypeObj] = useState(PokemonType.Normal);

  const [enableFriend, setEnableFriend] = useState(false);
  const [battleState, setBattleState] = useState(new Filter());
  const { isWeather, isDodge, isTrainer } = battleState;
  const [result, setResult] = useState(new PokemonDmgOption());
  const attackerFormType = searchingToolCurrentData?.form?.form?.pokemonType;
  const defenderFormType = searchingToolObjectData?.form?.form?.pokemonType;
  const attackerBattleModifier = isSpecialFormType(attackerFormType) ? attackerFormType : undefined;
  const defenderBattleModifier = isSpecialFormType(defenderFormType) ? defenderFormType : undefined;
  const calculatedStatType = attackerBattleModifier ?? statType;
  const calculatedStatTypeObj = defenderBattleModifier ?? statTypeObj;

  const { showSnackbar } = useSnackbar();
  const { showSpinner, hideSpinner } = useSpinner();
  const damageRequest = useLatestRequest(hideSpinner);
  const isMaxMove = move?.typeMove === TypeMove.Max;
  const isChargeAbilityDisabled = !isTrainer || move?.typeMove !== TypeMove.Charged;
  const selectedMovePower = isMaxMove
    ? toNumber(getMaxMoveLevelValue(move, maxMoveLevel))
    : toNumber(battleState.isTrainer ? move?.pvpPower : move?.pvePower);

  const throwChargeMenuItems = useMemo(
    () =>
      safeObjectEntries(getThrowCharge()).map(([type, value], index) => ({
        value: index,
        label: (
          <span className="tw-flex tw-w-full tw-items-center tw-justify-between tw-gap-2">
            <span>{capitalize(type)}</span>
            <span
              aria-hidden={isChargeAbilityDisabled || undefined}
              className={combineClasses(
                'tw-inline-flex tw-min-w-12 tw-shrink-0 tw-justify-center tw-rounded-full tw-border tw-px-2 tw-py-0.5 tw-text-caption tw-font-semibold tw-tabular-nums',
                chargeBadgeColors[type],
                isChargeAbilityDisabled && 'tw-invisible'
              )}
            >
              ×{value}
            </span>
          </span>
        ),
      })),
    [isChargeAbilityDisabled]
  );

  const clearData = () => {
    if (damageRequest.cancel()) {
      hideSpinner();
    }
    setResult(new PokemonDmgOption());
  };

  const clearMove = () => {
    setMove(undefined);
    clearData();
  };

  const selectMove = (selected?: ICombat) => {
    setMove(selected);
    clearData();
    if (selected?.typeMove === TypeMove.Max && (battleState.isTrainer || battleState.isDodge)) {
      if (battleState.isTrainer) {
        setEnableFriend(false);
      }
      setBattleState(
        Filter.create({
          ...battleState,
          isTrainer: false,
          isDodge: false,
          friendshipLevel: battleState.isTrainer ? 0 : battleState.friendshipLevel,
        })
      );
    }
  };

  useEffect(() => {
    if (damageRequest.cancel()) {
      hideSpinner();
    }
  }, [
    damageRequest,
    hideSpinner,
    move,
    battleState,
    selectedMovePower,
    calculatedStatType,
    calculatedStatTypeObj,
    statLevel,
    statLevelObj,
    searchingToolCurrentData?.form,
    searchingToolObjectData?.form,
  ]);

  const onCalculateDamagePoke = useCallback(
    async (e: React.SyntheticEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (!move) {
        showSnackbar('Please select move for pokémon!', 'error');
        return;
      }
      const typeMove = move.typeMove;
      if (typeMove === undefined) {
        showSnackbar('The selected move has no battle category.', 'error');
        return;
      }
      const attacker = searchingToolCurrentData?.pokemon?.statsGO;
      const defender = searchingToolObjectData?.pokemon?.statsGO;
      if (!attacker || !defender) {
        showSnackbar('Please select attacker and defender Pokémon!', 'error');
        return;
      }
      const signal = damageRequest.start();
      showSpinner();
      try {
        const response = await APIService.postDamageSimulator(
          {
            mode: 'damage',
            attacker: {
              base: attacker,
              level: statLevel,
              pokemonType: calculatedStatType,
              types: searchingToolCurrentData?.form?.form?.types ?? [],
            },
            defender: {
              base: defender,
              level: statLevelObj,
              pokemonType: calculatedStatTypeObj,
              types: searchingToolObjectData?.form?.form?.types ?? [],
            },
            move: {
              type: getValueOrDefault(String, move.type),
              power: selectedMovePower,
              charged: typeMove === TypeMove.Charged,
              typeMove,
            },
            battle: {
              isWb: battleState.isWeather,
              isDodge: battleState.isDodge,
              isTrainer: isMaxMove ? false : battleState.isTrainer,
              friendshipLevel: enableFriend ? battleState.friendshipLevel : 0,
              throwLevel: battleState.throwLevel,
              isMega: searchingToolCurrentData?.form?.form?.pokemonType === PokemonType.Mega,
            },
            config: {
              iv: maxIv(),
            },
          },
          signal
        );
        if (signal.aborted) {
          return;
        }
        const data = response.data.data;
        if (data.mode !== 'damage') {
          return;
        }
        setResult(
          PokemonDmgOption.create({
            battleState: data.battleState,
            move,
            movePower: selectedMovePower,
            maxMoveLevel: isMaxMove ? maxMoveLevel : undefined,
            damage: data.damage,
            hp: data.hp,
            currPoke: searchingToolCurrentData?.form,
            objPoke: searchingToolObjectData?.form,
            type: calculatedStatType,
            typeObj: calculatedStatTypeObj,
            currLevel: statLevel,
            objLevel: statLevelObj,
          })
        );
      } catch (error) {
        if (signal.aborted) {
          return;
        }
        setResult(new PokemonDmgOption());
        showSnackbar(getApiErrorMessage(error, 'Unable to simulate damage.'), 'error');
      } finally {
        if (damageRequest.finish(signal)) {
          hideSpinner();
        }
      }
    },
    [
      enableFriend,
      battleState,
      isMaxMove,
      maxMoveLevel,
      selectedMovePower,
      move,
      searchingToolCurrentData?.form,
      searchingToolObjectData?.form,
      calculatedStatType,
      calculatedStatTypeObj,
      statLevel,
      statLevelObj,
      showSnackbar,
      showSpinner,
      hideSpinner,
      damageRequest,
    ]
  );

  const handleCheckbox = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.name === 'isTrainer' && event.target.checked) {
      setEnableFriend(false);
      setBattleState(
        Filter.create({
          ...battleState,
          isTrainer: true,
          isWeather: false,
          isDodge: false,
          friendshipLevel: 0,
        })
      );
      return;
    }
    setBattleState({
      ...battleState,
      [event.target.name]: event.target.checked,
    });
  };

  return (
    <Fragment>
      <div className="battle-game tw-grid tw-w-full tw-grid-cols-1 lg:tw-grid-cols-2">
        <div className="border-window tw-flex tw-min-w-0 tw-w-full tw-flex-col tw-items-center">
          <Find isHide title="Attacker Pokémon" clearStats={clearMove} includePokemonGoBattleModifiers />
          <StatsDamageTable
            pvp={isTrainer}
            setStatLevel={setStatLevel}
            setStatType={setStatType}
            statATK={searchingToolCurrentData?.pokemon?.statsGO?.atk}
            statDEF={searchingToolCurrentData?.pokemon?.statsGO?.def}
            statSTA={searchingToolCurrentData?.pokemon?.statsGO?.sta}
            pokemonType={searchingToolCurrentData?.form?.form?.pokemonType}
          />
        </div>
        <div className="border-window tw-flex tw-min-w-0 tw-w-full tw-flex-col tw-items-center">
          <Find
            isHide
            title="Defender Pokémon"
            isSwap
            clearStats={clearData}
            isObjective
            includePokemonGoBattleModifiers
          />
          <StatsDamageTable
            pvp={isTrainer}
            setStatLevel={setStatLevelObj}
            setStatType={setStatTypeObj}
            statATK={searchingToolObjectData?.pokemon?.statsGO?.atk}
            statDEF={searchingToolObjectData?.pokemon?.statsGO?.def}
            statSTA={searchingToolObjectData?.pokemon?.statsGO?.sta}
            pokemonType={searchingToolObjectData?.form?.form?.pokemonType}
          />
        </div>
      </div>
      <h1 id="main" className="tw-text-center">
        Battle Damage Calculate
      </h1>
      <div className="tw-flex tw-justify-center">
        <div className="tw-mt-2 tw-container row tw-mb-3">
          <div className="col tw-mb-3">
            <form onSubmit={onCalculateDamagePoke.bind(this)}>
              <div className="tw-flex tw-justify-center">
                <div className="tw-grid tw-w-full tw-max-w-lg tw-grid-cols-2 tw-gap-2 tw-text-center">
                  <div>
                    <Chip component="h5" label="Attacker Type" size="small" color="success" variant="outlined" />
                    {searchingToolCurrentData?.form && <TypeInfo arr={searchingToolCurrentData?.form.form?.types} />}
                  </div>
                  <div>
                    <Chip component="h5" label="Defender Type" size="small" color="error" variant="outlined" />
                    {searchingToolObjectData?.form && <TypeInfo arr={searchingToolObjectData?.form.form?.types} />}
                  </div>
                </div>
              </div>
              <SelectCustomMove
                text="Select Moves"
                id={searchingToolCurrentData?.form?.defaultId}
                isSelectDefault
                form={getValueOrDefault(
                  String,
                  searchingToolCurrentData?.form
                    ? searchingToolCurrentData?.form.form?.name
                    : searchingToolCurrentData?.form?.form?.formName
                )}
                setMove={selectMove}
                move={move}
                includeMaxMoves
                maxMoveType={MaxMoveType.Attack}
                isHighlight
                pokemonType={calculatedStatType}
              />
              <div className="tw-mt-2">
                {move && (
                  <div className="tw-m-auto tw-w-75">
                    <p>
                      - Move Ability Type: <b>{getKeyWithData(TypeMove, move.typeMove)}</b>
                    </p>
                    <p>
                      {'- Move Type: '}
                      <span className={combineClasses('type-icon-small', move.type?.toLowerCase())}>
                        {capitalize(move.type)}
                      </span>
                    </p>
                    {findStabType(searchingToolCurrentData?.form?.form?.types, move.type)}
                    <p>
                      {'- Damage: '}
                      <b>
                        {selectedMovePower}
                        {findStabType(searchingToolCurrentData?.form?.form?.types, move.type) && (
                          <LabelBadge tone="success" className="tw-ml-1">
                            ×1.2
                          </LabelBadge>
                        )}
                      </b>
                    </p>
                    {isMaxMove && (
                      <>
                        <SelectMui
                          formClassName="tw-mt-2"
                          formSx={{ width: 220 }}
                          inputLabel="Max Move Level"
                          value={maxMoveLevel}
                          onChangeSelect={(value) => {
                            setMaxMoveLevel(toNumber(value));
                            clearData();
                          }}
                          menuItems={[1, 2, 3, 4].map((level) => ({
                            value: level,
                            label: (
                              <>
                                Level {level}
                                {level === 4 && (
                                  <LabelBadge tone="accent" className="tw-ml-1">
                                    Adventure Effect
                                  </LabelBadge>
                                )}
                              </>
                            ),
                          }))}
                        />
                        <p className="caption tw-mt-2">Max Moves are available only in Max Battles.</p>
                      </>
                    )}
                  </div>
                )}
                <div className="tw-text-center">
                  <FormControlLabel
                    control={<Checkbox checked={isWeather} onChange={handleCheckbox} name="isWeather" />}
                    label="Weather Boosts"
                    disabled={isTrainer}
                  />
                  <FormControlLabel
                    control={<Checkbox checked={isDodge} onChange={handleCheckbox} name="isDodge" />}
                    label="Dodge"
                    disabled={isTrainer || isMaxMove}
                  />
                  <FormControlLabel
                    control={<Checkbox checked={isTrainer} onChange={handleCheckbox} name="isTrainer" />}
                    label="Trainer"
                    disabled={isMaxMove}
                  />
                  <Box className="tw-flex tw-items-center tw-justify-center">
                    <FormControlLabel
                      control={
                        <Switch
                          onChange={(_, check) => {
                            setEnableFriend(check);
                            setBattleState(
                              Filter.create({
                                ...battleState,
                                friendshipLevel: 0,
                              })
                            );
                          }}
                          disabled={isTrainer}
                        />
                      }
                      label="Friendship Level:"
                    />
                    <LevelRating
                      disabled={!enableFriend}
                      onChange={(_, value) => {
                        setBattleState(
                          Filter.create({
                            ...battleState,
                            friendshipLevel: toNumber(value),
                          })
                        );
                      }}
                      defaultValue={0}
                      max={maxTrainerFriendshipLevel()}
                      size="large"
                      value={battleState.friendshipLevel}
                      emptyIcon={<FavoriteBorder fontSize="inherit" />}
                      icon={<Favorite fontSize="inherit" />}
                    />
                    <Box className="tw-ml-4 tw-text-sm tw-text-success">
                      x{padding(getMultiplyFriendship(battleState.friendshipLevel), 2)}
                    </Box>
                  </Box>
                  <Box className="tw-mt-4">
                    <SelectMui
                      formSx={{ width: 200 }}
                      inputLabel="Charge ability"
                      value={battleState.throwLevel}
                      onChangeSelect={(throwLevel) => setBattleState({ ...battleState, throwLevel })}
                      menuItems={throwChargeMenuItems}
                      disabled={isChargeAbilityDisabled}
                    />
                  </Box>
                  <ButtonMui
                    label={
                      <div className="tw-flex tw-items-center tw-gap-1">
                        <img alt="ATK" width={20} height={20} src={ATK_LOGO} />
                        <span>Battle</span>
                      </div>
                    }
                    type="submit"
                    className="!tw-mt-2"
                  />
                </div>
              </div>
            </form>
          </div>
          <div className="col">
            <DamageTable result={result} />
          </div>
        </div>
      </div>
    </Fragment>
  );
};

export default Damage;
