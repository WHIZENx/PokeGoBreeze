import LabelBadge from '../../../components/Commons/Badges/LabelBadge';
import useLatestRequest from '../../../utils/hooks/useLatestRequest';
import { getApiErrorMessage } from '../../../services/api/api-error';
import React, { Fragment, useEffect, useState } from 'react';
import SelectMove from '../../../components/Commons/Selects/SelectMove';
import Raid from '../../../components/Raid/Raid';
import Find from '../../../components/Find/Find';

import {
  addSelectMovesByType,
  generateParamForm,
  getKeyWithData,
  isInvalidIV,
  isSpecialMegaFormType,
  splitAndCapitalize,
} from '../../../utils/helpers/utils';
import { RAID_BATTLE_EXCLUDED_POKEMON_TYPES, RAID_BOSS_TIER } from '../../../utils/configs/constants';
import { isRaidBattlePokemonEligible } from '../../../utils/battle/raid-battle';
import { Badge, Checkbox, FormControlLabel, IconButton, LinearProgress, Switch } from '@mui/material';

import './RaidBattle.scss';
import APIService from '../../../services/api/api.service';
import TypeInfo from '../../../components/Sprites/Type/Type';
import TypeBadge from '../../../components/Sprites/TypeBadge/TypeBadge';

import PokemonRaid from '../../../components/Raid/PokemonRaid';

import AddIcon from '@mui/icons-material/Add';
import AddCircleIcon from '@mui/icons-material/AddCircle';
import RemoveCircleIcon from '@mui/icons-material/RemoveCircle';
import EditIcon from '@mui/icons-material/Edit';
import TimerIcon from '@mui/icons-material/Timer';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import DeleteIcon from '@mui/icons-material/Delete';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

import update from 'immutability-helper';
import {
  IPokemonData,
  IPokemonMoveData,
  IPokemonRaidModel,
  PokemonData,
  PokemonDataStats,
  PokemonRaidModel,
} from '../../../core/models/pokemon.model';
import {
  ISelectMoveModel,
  SelectMoveModel,
  SelectMovePokemonModel,
} from '../../../components/Commons/Inputs/models/select-move.model';
import { MoveType, PokemonType, TypeMove } from '../../../enums/type.enum';
import { useTitle } from '../../../utils/hooks/useTitle';
import {
  combineClasses,
  getValueOrDefault,
  isNotEmpty,
  toFloat,
  toFloatWithPadding,
  toNumber,
} from '../../../utils/extensions/extension';
import {
  BattleResult,
  MovePokemon,
  IRaidResult,
  ITrainerBattle,
  RaidSetting,
  TrainerBattle,
  Filter,
  FilterGroup,
  RaidOption,
} from './models/raid-battle.model';
import { RaidState, SortType } from './enums/raid-state.enum';
import { SortDirectionType } from '../../Sheets/DpsTdo/enums/column-select-type.enum';
import { ICombat } from '../../../core/models/combat.model';
import { LinkToTop } from '../../../components/Link/LinkToTop';
import PokemonIconType from '../../../components/Sprites/PokemonIconType/PokemonIconType';
import PokemonTableIcon, {
  resolveExactPokemonIconIndex,
} from '../../../components/Sprites/PokemonTableIcon/PokemonTableIcon';
import { formatPokemonDisplayName } from '../../../utils/pokemon/pokemon-display-name';
import { StatsIV } from '../../../core/models/stats.model';
import { defaultPokemonLevel, maxIv, minIv } from '../../../utils/helpers/options-context.helpers';
import useAssets from '../../../composables/useAssets';
import useSpinner from '../../../composables/useSpinner';
import usePokemon from '../../../composables/usePokemon';
import useSearch from '../../../composables/useSearch';
import { getLevelList } from '../../../utils/helpers/compute';
import InputMui from '../../../components/Commons/Inputs/InputMui';
import FormControlMui from '../../../components/Commons/Forms/FormControlMui';
import InputReleased from '../../../components/Commons/Inputs/InputReleased';
import ButtonMui from '../../../components/Commons/Buttons/ButtonMui';
import { useSnackbar } from '../../../contexts/snackbar.context';
import DialogMui from '../../../components/Commons/Dialogs/Dialogs';
import Tooltips from '../../../components/Commons/Tooltips/Tooltips';
import type { RaidApiResponse, RaidBattleRequest } from '../../../services/models/tools-api.model';
import useDataStore from '../../../composables/useDataStore';
import DismissibleAlert from '../../../components/Commons/Alerts/DismissibleAlert';
import { isSuperMegaRaidLevel } from '../../../utils/battle/raid-tier';
import { useImageSourceSequence } from '../../../utils/hooks/useImageSourceSequence';
import { normalizePokemonFormIdentity } from '../../../utils/pokemon/pokemon-form-identity';

const SORT_MENU_ITEMS = [
  { value: SortType.DPS, label: 'Damage Per Second' },
  { value: SortType.TDO, label: 'Total Damage Output' },
  { value: SortType.TTK, label: 'Time To Kill' },
  { value: SortType.TANK, label: 'Tankiness' },
];

const PRIORITY_MENU_ITEMS = [
  { value: SortDirectionType.ASC, label: 'Best' },
  { value: SortDirectionType.DESC, label: 'Worst' },
];

const RaidCounterImage = ({
  pokemon,
  pokemonType,
  form,
  asset,
}: {
  pokemon: IPokemonData;
  pokemonType?: PokemonType;
  form: string;
  asset?: string;
}) => {
  const isDefaultForm =
    normalizePokemonFormIdentity(pokemon.num, form) === normalizePokemonFormIdentity(pokemon.num, 'NORMAL');
  const { source, advanceSource } = useImageSourceSequence([
    asset ? APIService.getPokemonModel(asset) : undefined,
    asset?.endsWith('.icon') ? APIService.getPokemonSqModel(asset) : undefined,
    isDefaultForm ? APIService.getPokeSprite(pokemon.num) : undefined,
  ]);
  const icon = { ...pokemon, form, pokemonType };

  return !source && resolveExactPokemonIconIndex(icon) !== undefined ? (
    <span className="tw-flex tw-h-32 tw-items-center tw-justify-center">
      <PokemonTableIcon {...icon} size={128} />
    </span>
  ) : (
    <img
      key={source}
      className="pokemon-sprite-raid"
      alt={formatPokemonDisplayName(pokemon.name)}
      src={source ?? APIService.getPokeSprite()}
      onError={source ? advanceSource : undefined}
    />
  );
};

const RaidBattle = () => {
  useTitle({
    title: 'Raid Battle Estimator - Tools',
    description: 'Estimate Pokémon GO raid damage and compare counters using a simplified DPS/TDO model.',
    keywords: [
      'raid battle simulator',
      'Pokémon GO raids',
      'raid counters',
      'raid strategy',
      'raid boss guide',
      'raid team builder',
    ],
  });
  const { getFilteredPokemons } = usePokemon();
  const { findExactAssetForm } = useAssets();
  const { showSpinner, hideSpinner } = useSpinner();
  const raidRequest = useLatestRequest(hideSpinner);
  const { retrieveMoves } = usePokemon();
  const { searchingToolCurrentData } = useSearch();
  const { optionsData } = useDataStore();
  const raidLobbyLimits = [
    optionsData.raid.maxPlayersPerLobby,
    optionsData.battleOptions.maximumAttackersPerBattle,
  ].filter((limit) => limit > 0);
  const maxRaidTrainers = raidLobbyLimits.length ? Math.min(...raidLobbyLimits) : Number.POSITIVE_INFINITY;

  const [statBossATK, setStatBossATK] = useState(0);
  const [statBossDEF, setStatBossDEF] = useState(0);
  const [statBossHP, setStatBossHP] = useState(0);

  const [tier, setTier] = useState(1);
  const [raidLevel, setRaidLevel] = useState<string>();

  const [fMove, setFMove] = useState<ISelectMoveModel>();
  const [cMove, setCMove] = useState<ISelectMoveModel>();

  const [resultFMove, setResultFMove] = useState<ISelectMoveModel[]>();
  const [resultCMove, setResultCMove] = useState<ISelectMoveModel[]>();

  const [options, setOptions] = useState(
    new RaidOption({
      isWeatherBoss: false,
      isWeatherCounter: false,
      isReleased: true,
      enableTimeAllow: true,
    })
  );

  const initFilter = FilterGroup.create({
    level: defaultPokemonLevel(),
    pokemonType: PokemonType.Normal,
    iv: StatsIV.setValue(maxIv(), maxIv(), maxIv()),
    onlyShadow: false,
    onlyMega: false,
    onlyReleasedGO: true,
    sortBy: SortType.DPS,
    sorted: SortDirectionType.ASC,
  });

  const [filters, setFilters] = useState(
    new Filter({
      used: initFilter,
      selected: initFilter,
    })
  );

  const initPokemonStats = new PokemonDataStats({
    level: filters.selected.level,
    pokemonType: PokemonType.Normal,
    iv: StatsIV.setValue(filters.selected.iv.atkIV, filters.selected.iv.defIV, filters.selected.iv.staIV),
  });

  const { used, selected } = filters;

  const { isWeatherBoss, isReleased, enableTimeAllow } = options;
  const defaultRaidTimer =
    tier === 4 && !isSpecialMegaFormType(searchingToolCurrentData?.form?.form?.pokemonType)
      ? 180
      : RAID_BOSS_TIER[tier].timer;

  const [timeAllow, setTimeAllow] = useState(0);

  const [resultBoss, setResultBoss] = useState<BattleResult>();
  const [resultRaid, setResultRaid] = useState<IRaidResult[]>();
  const [resultRaidOutcome, setResultRaidOutcome] = useState<'win' | 'timeout' | 'team_fainted'>();
  const [result, setResult] = useState<IPokemonMoveData[]>([]);

  const [disableSearch, setDisableSearch] = useState(false);
  const [show, setShow] = useState(false);
  const [showOption, setShowOption] = useState(false);
  const [showSettingPokemon, setShowSettingPokemon] = useState(new RaidSetting());
  const [showMovePokemon, setShowMovePokemon] = useState(new MovePokemon());

  const [hoverSlot, setHoverSlot] = useState<string>();

  const handleClose = () => {
    setTrainerBattle(update(trainerBattle, { [trainerBattleId]: { pokemons: { $set: tempPokemonBattle } } }));
    setShow(false);
  };

  const handleSave = () => {
    setTrainerBattle(update(trainerBattle, { [trainerBattleId]: { pokemons: { $set: pokemonBattle } } }));
    setShow(false);
  };

  const handleShow = (pokemons: IPokemonRaidModel[], id: number) => {
    setShow(true);
    setTrainerBattleId(id);
    setPokemonBattle(pokemons);
    setTempPokemonBattle([...pokemons]);
  };

  const handleShowOption = () => {
    setShowOption(true);
  };

  const handleShowMovePokemon = (pokemon: IPokemonMoveData | undefined) => {
    setHoverSlot(undefined);
    setShowMovePokemon(
      MovePokemon.create({
        isShow: true,
        id: toNumber(pokemon?.pokemon?.num),
        pokemon,
      })
    );
  };

  const handleSaveOption = () => {
    if (isInvalidIV(selected.iv.atkIV) || isInvalidIV(selected.iv.defIV) || isInvalidIV(selected.iv.staIV)) {
      return;
    }
    const changeResult = JSON.stringify(selected) !== JSON.stringify(used);
    setFilters({
      ...filters,
      used: selected,
    });
    setShowOption(false);

    if (changeResult) {
      void handleCalculate(true, selected);
    }
  };

  const handleCloseOption = () => {
    setShowOption(false);
  };

  const handleCloseSettingPokemon = () => {
    setShowSettingPokemon(new RaidSetting());
  };

  const handleCloseMovePokemon = () => {
    setHoverSlot(undefined);
    setShowMovePokemon(new MovePokemon());
  };

  const handleSaveSettingPokemon = () => {
    const pokemon = showSettingPokemon.pokemon;
    if (
      isInvalidIV(pokemon?.stats?.iv.atkIV) ||
      isInvalidIV(pokemon?.stats?.iv.defIV) ||
      isInvalidIV(pokemon?.stats?.iv.staIV)
    ) {
      return;
    }
    setPokemonBattle(
      update(pokemonBattle, {
        [showSettingPokemon.id]: {
          dataTargetPokemon: {
            $set: pokemon,
          },
        },
      })
    );
    handleCloseSettingPokemon();
  };

  const initTrainer = TrainerBattle.create({
    pokemons: [new PokemonRaidModel()],
    trainerId: 1,
  });

  const [trainerBattle, setTrainerBattle] = useState([initTrainer]);

  const [trainerBattleId, setTrainerBattleId] = useState(0);
  const [pokemonBattle, setPokemonBattle] = useState<IPokemonRaidModel[]>([]);
  const [tempPokemonBattle, setTempPokemonBattle] = useState<IPokemonRaidModel[]>([]);
  const [countTrainer, setCountTrainer] = useState(1);
  const [isLoadedForms, setIsLoadedForms] = useState(false);

  const { showSnackbar } = useSnackbar();

  const clearDataBoss = (isClear = true) => {
    if (isClear) {
      if (raidRequest.cancel()) {
        hideSpinner();
      }
      setResult([]);
      setResultRaid(undefined);
      setResultRaidOutcome(undefined);
      setResultBoss(undefined);
      setDisableSearch(false);
    }
  };

  const onCopyPokemon = (index: number) => {
    if (pokemonBattle.length >= 6) {
      return;
    }
    setPokemonBattle(update(pokemonBattle, { $push: [pokemonBattle[index]] }));
  };

  const onRemovePokemon = (index: number) => {
    setPokemonBattle(update(pokemonBattle, { $splice: [[index, 1]] }));
  };

  const onOptionsPokemon = (index: number, pokemon: IPokemonData | undefined) => {
    setShowSettingPokemon(
      RaidSetting.create({
        isShow: true,
        id: index,
        pokemon,
      })
    );
  };

  const findMove = (id: number, form: string, pokemonType = PokemonType.None) => {
    const result = retrieveMoves(id, form, pokemonType);
    if (result) {
      const simpleFMove = addSelectMovesByType(result, TypeMove.Fast);
      setFMove(simpleFMove.at(0));
      setResultFMove(simpleFMove);
      const simpleCMove = addSelectMovesByType(result, TypeMove.Charged);
      setCMove(simpleCMove.at(0));
      setResultCMove(simpleCMove);
    } else {
      setFMove(undefined);
      setResultFMove(undefined);
      setCMove(undefined);
      setResultCMove(undefined);
    }
  };

  const calculateBossBattle = async (filter: typeof used, signal: AbortSignal) => {
    const sort =
      filter.sortBy === SortType.TDO
        ? 'tdo'
        : filter.sortBy === SortType.TTK
          ? 'ttkAtk'
          : filter.sortBy === SortType.TANK
            ? 'ttkDef'
            : 'dps';
    const lowerIsBetter = sort === 'ttkAtk';
    const showWorst = filter.sorted === SortDirectionType.DESC;
    const order = showWorst === lowerIsBetter ? 'desc' : 'asc';

    try {
      const response = await APIService.getFetchUrl<RaidApiResponse>(
        APIService.getDpsTdo({
          raid: true,
          best: true,
          bestBy: sort,
          sort,
          order,
          page: 1,
          limit: 10,
          released: filter.onlyReleasedGO,
          enableShadow: filter.onlyShadow || undefined,
          enableMega: filter.onlyMega || undefined,
          showGMax: false,
          ivAtk: filter.iv.atkIV,
          ivDef: filter.iv.defIV,
          ivHp: filter.iv.staIV,
          level: filter.level,
          targetId: searchingToolCurrentData?.form?.defaultId,
          targetForm: searchingToolCurrentData?.pokemon?.fullName,
          targetFast: fMove?.name,
          targetCharged: cMove?.name,
          targetAtk: statBossATK,
          targetDef: statBossDEF,
          targetHp: statBossHP,
          tier,
          raidLevel,
          bossBoost: options.isWeatherBoss,
          counterBoost: options.isWeatherCounter,
          timeAllow,
        }),
        { signal }
      );
      if (signal.aborted) {
        return;
      }
      const summary = response.data.meta.raidSummary;
      if (!summary?.dps || !summary.tdo || !summary.hp || !summary.suggestedPlayers) {
        throw new Error('invalid_raid_summary');
      }
      setResult(response.data.data);
      setResultBoss({
        minDPS: summary.dps.min,
        maxDPS: summary.dps.max,
        averageDPS: summary.dps.average,
        minTDO: summary.tdo.min,
        maxTDO: summary.tdo.max,
        averageTDO: summary.tdo.average,
        minHP: summary.hp.min,
        maxHP: summary.hp.max,
        averageHP: summary.hp.average,
        minimumPlayers: summary.suggestedPlayers.minimum ?? summary.suggestedPlayers.hard ?? 1,
        recommendedPlayers: summary.suggestedPlayers.recommended ?? summary.suggestedPlayers.easy ?? 1,
        recommendationTeamSize: summary.suggestedPlayers.teamSize ?? 6,
        recommendationEfficiency: summary.suggestedPlayers.recommendedEfficiency ?? 0.85,
        recommendationRelobbyDelay: summary.suggestedPlayers.relobbyDelaySeconds ?? 10,
        playerConstraint: summary.suggestedPlayers.constraint,
      });
      setDisableSearch(true);
    } catch (error) {
      if (!signal.aborted) {
        showSnackbar(getApiErrorMessage(error, 'Unable to calculate the raid estimate.'), 'error');
      }
    }
  };

  const disableRaidBattle = (trainerBattle: ITrainerBattle[]) => {
    const trainer = trainerBattle.map((trainer) => trainer.pokemons);
    const trainerNoPokemon = trainer.filter((pokemon) =>
      isNotEmpty(
        pokemon.filter(
          (item) => !item.dataTargetPokemon || !item.fMoveTargetPokemon?.name || !item.cMoveTargetPokemon?.name
        )
      )
    );
    return isNotEmpty(trainerNoPokemon) || trainerBattle.length > maxRaidTrainers;
  };

  const calculateTrainerBattle = async (trainerBattle: ITrainerBattle[]) => {
    if (trainerBattle.length > maxRaidTrainers) {
      showSnackbar(`A raid lobby supports up to ${maxRaidTrainers} trainers.`, 'error');
      return;
    }
    if (disableRaidBattle(trainerBattle)) {
      showSnackbar('Please select Pokémon to raid battle!', 'error');
      return;
    }
    const bossId = searchingToolCurrentData?.form?.defaultId;
    if (!bossId || !fMove?.name || !cMove?.name) {
      showSnackbar('Please select raid boss moves!', 'error');
      return;
    }

    const payload: RaidBattleRequest = {
      boss: {
        id: bossId,
        form: searchingToolCurrentData?.pokemon?.fullName,
        fast: fMove.name,
        charged: cMove.name,
        tier,
        raidLevel,
        atk: statBossATK,
        def: statBossDEF,
        hp: statBossHP,
        boost: isWeatherBoss,
      },
      settings: {
        timeAllow,
        enableTimeAllow,
        counterBoost: options.isWeatherCounter,
      },
      trainers: trainerBattle.map((trainer) => ({
        trainerId: trainer.trainerId,
        pokemons: trainer.pokemons.map((selected) => {
          const pokemon = selected.dataTargetPokemon;
          const stats = pokemon?.stats ?? used;
          return {
            id: toNumber(pokemon?.num),
            form: pokemon?.fullName,
            fast: getValueOrDefault(String, selected.fMoveTargetPokemon?.name),
            charged: getValueOrDefault(String, selected.cMoveTargetPokemon?.name),
            level: stats.level,
            pokemonType: stats.pokemonType,
            iv: { atk: stats.iv.atkIV, def: stats.iv.defIV, hp: stats.iv.staIV },
            fMoveType: selected.fMoveTargetPokemon?.moveType,
            cMoveType: selected.cMoveTargetPokemon?.moveType,
          };
        }),
      })),
    };

    const signal = raidRequest.start();
    showSpinner();
    try {
      if (!resultBoss) {
        await calculateBossBattle(used, signal);
      }
      if (signal.aborted) {
        return;
      }
      const response = await APIService.postRaidBattle(payload, signal);
      if (signal.aborted) {
        return;
      }
      setResultRaid(response.data.data);
      setResultRaidOutcome(response.data.meta.outcome);
      showSnackbar('Raid battle calculated.', 'success');
    } catch (error) {
      if (!signal.aborted) {
        showSnackbar(getApiErrorMessage(error, 'Unable to simulate the raid battle.'), 'error');
      }
    } finally {
      if (raidRequest.finish(signal)) {
        hideSpinner();
      }
    }
  };

  useEffect(() => {
    if (searchingToolCurrentData) {
      setIsLoadedForms(true);
    } else {
      setIsLoadedForms(false);
    }
  }, [searchingToolCurrentData]);

  useEffect(() => {
    if (searchingToolCurrentData?.form && isNotEmpty(getFilteredPokemons())) {
      findMove(
        toNumber(searchingToolCurrentData?.form.defaultId, 1),
        getValueOrDefault(String, searchingToolCurrentData?.form.form?.name),
        searchingToolCurrentData?.form.form?.pokemonType
      );
    }
  }, [getFilteredPokemons, searchingToolCurrentData?.form]);

  useEffect(() => {
    setDisableSearch(false);
  }, [options.enableTimeAllow, options.isReleased, options.isWeatherBoss, options.isWeatherCounter, timeAllow]);

  const handleCalculate = async (isClear = true, filter = used) => {
    clearDataBoss(isClear);
    const signal = raidRequest.start();
    showSpinner();
    try {
      await calculateBossBattle(filter, signal);
    } finally {
      if (raidRequest.finish(signal)) {
        hideSpinner();
      }
    }
  };

  const calculateHpBar = (bossHp: number, tdo: number, sumDps: number) => {
    const dps = (sumDps * 100) / bossHp;
    const percent = (Math.floor(bossHp - tdo) * 100) / Math.floor(bossHp);
    return (
      <div className="tw-relative tw-my-2.5" data-testid="raid-boss-hp">
        <div className="tw-flex tw-w-full">
          <LinearProgress
            color="success"
            className="!tw-h-7.5 tw-rounded-s-sm"
            style={{ width: `${Math.round(percent)}%` }}
            variant="determinate"
            value={100}
          />
          <LinearProgress
            color="error"
            className="!tw-h-7.5 tw-rounded-e-sm"
            style={{ width: `${Math.round(100 - percent)}%` }}
            variant="determinate"
            value={100}
          />
        </div>
        <div className="tw-absolute tw-inset-0 tw-flex tw-items-center">
          <div className="line-dps tw-relative tw-max-w-full" style={{ width: `calc(${dps}% + 2px)` }}>
            <hr className="tw-w-full !tw-mt-0.75" />
            <span className="line-left">
              <b>|</b>
            </span>
            <span className="line-right">
              <b>|</b>
            </span>
            <div className="caption text-dps">DPS</div>
          </div>
        </div>
        <div className="box-text tw-absolute tw-inset-0 tw-flex tw-items-center tw-justify-end tw-pr-1 tw-text-black !tw-text-extra-small">
          <span>HP: {`${Math.floor(bossHp - tdo)} / ${Math.floor(bossHp)}`}</span>
        </div>
      </div>
    );
  };

  const resultBattle = (bossHp: number, timer: number, isFinal: boolean) => {
    if (!isFinal) {
      return (
        <td colSpan={3} className="!tw-text-center bg-summary !tw-bg-amber-600">
          <span className="tw-text-white">CONTINUE</span>
        </td>
      );
    }
    const status =
      resultRaidOutcome === 'win'
        ? RaidState.Win
        : resultRaidOutcome === 'timeout' || (enableTimeAllow && timer >= timeAllow)
          ? RaidState.TimeOut
          : bossHp > 0
            ? RaidState.Loss
            : RaidState.Win;
    const result = splitAndCapitalize(getKeyWithData(RaidState, status), /(?=[A-Z])/, ' ').toUpperCase();
    return (
      <>
        {status === RaidState.Win ? (
          <td colSpan={3} className="!tw-text-center bg-summary !tw-bg-green-600">
            <span className="tw-text-white">{result}</span>
          </td>
        ) : (
          <td colSpan={3} className="!tw-text-center bg-summary !tw-bg-red-600">
            <span className="tw-text-white">{result}</span>
          </td>
        )}
      </>
    );
  };

  const modalFormFilters = () => (
    <form>
      <label className="tw-mb-2">Pokémon level</label>
      <InputMui
        labelPrepend="Level"
        className="tw-mb-3"
        value={filters.selected.level}
        fullWidth
        select
        menuItems={getLevelList().map((value) => ({ value, label: value }))}
        onChange={(value) => setFilters({ ...filters, selected: { ...selected, level: toFloat(value) } })}
      />
      <label className="tw-mb-2">Pokémon IV</label>
      <div className="input-control-group tw-mb-3">
        <InputMui
          labelPrepend="ATK"
          value={filters.selected.iv.atkIV}
          placeholder="IV ATK"
          fullWidth
          inputProps={{
            type: 'number',
            min: minIv(),
            max: maxIv(),
            required: true,
            onInput: (e) =>
              setFilters({
                ...filters,
                selected: { ...selected, iv: { ...selected.iv, atkIV: toNumber(e.currentTarget.value) } },
              }),
          }}
        />
        <InputMui
          labelPrepend="DEF"
          value={filters.selected.iv.defIV}
          placeholder="IV DEF"
          fullWidth
          inputProps={{
            type: 'number',
            min: minIv(),
            max: maxIv(),
            required: true,
            onInput: (e) =>
              setFilters({
                ...filters,
                selected: { ...selected, iv: { ...selected.iv, defIV: toNumber(e.currentTarget.value) } },
              }),
          }}
        />
        <InputMui
          labelPrepend="STA"
          value={filters.selected.iv.staIV}
          placeholder="IV STA"
          fullWidth
          inputProps={{
            type: 'number',
            min: minIv(),
            max: maxIv(),
            required: true,
            onInput: (e) =>
              setFilters({
                ...filters,
                selected: { ...selected, iv: { ...selected.iv, staIV: toNumber(e.currentTarget.value) } },
              }),
          }}
        />
      </div>
      <div className="input-group tw-mb-3">
        <span className="input-group-text">Search filter only by</span>
        <FormControlLabel
          control={
            <Checkbox
              checked={filters.selected.onlyShadow}
              onChange={(_, check) =>
                setFilters({
                  ...filters,
                  selected: { ...selected, onlyShadow: check, onlyMega: check ? false : selected.onlyMega },
                })
              }
            />
          }
          label={getKeyWithData(PokemonType, PokemonType.Shadow)}
        />
        <FormControlLabel
          control={
            <Checkbox
              checked={filters.selected.onlyMega}
              onChange={(_, check) =>
                setFilters({
                  ...filters,
                  selected: { ...selected, onlyMega: check, onlyShadow: check ? false : selected.onlyShadow },
                })
              }
            />
          }
          label={getKeyWithData(PokemonType, PokemonType.Mega)}
        />
      </div>
      <div className="input-group tw-mb-3">
        <InputReleased
          releasedGO={filters.selected.onlyReleasedGO}
          setReleaseGO={(check) => setFilters({ ...filters, selected: { ...selected, onlyReleasedGO: check } })}
          isAvailable={filters.selected.onlyReleasedGO}
        />
      </div>
      <InputMui
        labelPrepend="Sorting"
        value={filters.selected.sortBy}
        fullWidth
        select
        menuItems={SORT_MENU_ITEMS}
        onChange={(value) => setFilters({ ...filters, selected: { ...selected, sortBy: toNumber(value) } })}
      />
      <InputMui
        labelPrepend="Priority"
        value={filters.selected.sorted}
        fullWidth
        select
        menuItems={PRIORITY_MENU_ITEMS}
        onChange={(value) => setFilters({ ...filters, selected: { ...selected, sorted: toNumber(value) } })}
      />
    </form>
  );

  const modalFormSetting = () => {
    const pokemon = showSettingPokemon.pokemon;
    if (!pokemon) {
      return <></>;
    }
    return (
      <Fragment>
        <div className="tw-w-full tw-flex tw-flex-col tw-items-center">
          <div className="tw-relative tw-w-24">
            <PokemonIconType pokemonType={showSettingPokemon.pokemon?.stats?.pokemonType} size={36}>
              <PokemonTableIcon
                {...pokemon}
                pokemonType={pokemon.stats?.pokemonType ?? pokemon.pokemonType}
                size={96}
              />
            </PokemonIconType>
          </div>
          <div>
            <b>{formatPokemonDisplayName(pokemon.name)}</b>
          </div>
        </div>
        <form className="tw-mt-2">
          <FormControlMui
            control={
              <Checkbox
                checked={showSettingPokemon.pokemon?.stats?.pokemonType === PokemonType.Shadow}
                disabled={
                  isSpecialMegaFormType(showSettingPokemon.pokemon?.pokemonType) ||
                  showSettingPokemon.pokemon?.pokemonType === PokemonType.GMax
                }
                onChange={(_, check) => {
                  if (showSettingPokemon.pokemon?.stats) {
                    setShowSettingPokemon(
                      RaidSetting.create({
                        ...showSettingPokemon,
                        pokemon: {
                          ...showSettingPokemon.pokemon,
                          stats: {
                            ...showSettingPokemon.pokemon.stats,
                            pokemonType: check ? PokemonType.Shadow : PokemonType.Normal,
                          },
                        },
                      })
                    );
                  }
                }}
              />
            }
            label={
              <div className="tw-flex tw-items-center tw-gap-2">
                <img
                  className={showSettingPokemon.pokemon?.stats?.pokemonType === PokemonType.Shadow ? '' : 'filter-gray'}
                  width={28}
                  height={28}
                  alt="Pokémon GO Icon"
                  src={APIService.getPokeShadow()}
                />
                <span
                  className={
                    showSettingPokemon.pokemon?.stats?.pokemonType === PokemonType.Shadow
                      ? 'tw-text-foreground-primary'
                      : 'tw-text-lightgray'
                  }
                >
                  {getKeyWithData(PokemonType, PokemonType.Shadow)}
                </span>
              </div>
            }
          />
          <div>
            <label className="tw-mb-2">Pokémon level</label>
          </div>
          <InputMui
            labelPrepend="Level"
            className="tw-mb-3"
            value={pokemon.stats?.level}
            fullWidth
            select
            menuItems={getLevelList().map((value) => ({ value, label: value }))}
            onChange={(value) => {
              if (showSettingPokemon.pokemon?.stats) {
                setShowSettingPokemon(
                  RaidSetting.create({
                    ...showSettingPokemon,
                    pokemon: {
                      ...showSettingPokemon.pokemon,
                      stats: { ...showSettingPokemon.pokemon.stats, level: toFloat(value) },
                    },
                  })
                );
              }
            }}
          />
          <label className="tw-mb-2">Pokémon IV</label>
          <div className="input-control-group tw-mb-3">
            <InputMui
              labelPrepend="ATK"
              value={pokemon.stats?.iv.atkIV}
              placeholder="IV ATK"
              fullWidth
              inputProps={{
                type: 'number',
                min: minIv(),
                max: maxIv(),
                required: true,
                onInput: (e) => {
                  if (showSettingPokemon.pokemon?.stats) {
                    setShowSettingPokemon(
                      RaidSetting.create({
                        ...showSettingPokemon,
                        pokemon: {
                          ...showSettingPokemon.pokemon,
                          stats: {
                            ...showSettingPokemon.pokemon.stats,
                            iv: { ...showSettingPokemon.pokemon.stats.iv, atkIV: toNumber(e.currentTarget.value) },
                          },
                        },
                      })
                    );
                  }
                },
              }}
            />
            <InputMui
              labelPrepend="DEF"
              value={pokemon.stats?.iv.defIV}
              placeholder="IV DEF"
              fullWidth
              inputProps={{
                type: 'number',
                min: minIv(),
                max: maxIv(),
                required: true,
                onInput: (e) => {
                  if (showSettingPokemon.pokemon?.stats) {
                    setShowSettingPokemon(
                      RaidSetting.create({
                        ...showSettingPokemon,
                        pokemon: {
                          ...showSettingPokemon.pokemon,
                          stats: {
                            ...showSettingPokemon.pokemon.stats,
                            iv: { ...showSettingPokemon.pokemon.stats.iv, defIV: toNumber(e.currentTarget.value) },
                          },
                        },
                      })
                    );
                  }
                },
              }}
            />
            <InputMui
              labelPrepend="STA"
              value={pokemon.stats?.iv.staIV}
              placeholder="IV STA"
              fullWidth
              inputProps={{
                type: 'number',
                min: minIv(),
                max: maxIv(),
                required: true,
                onInput: (e) => {
                  if (showSettingPokemon.pokemon?.stats) {
                    setShowSettingPokemon(
                      RaidSetting.create({
                        ...showSettingPokemon,
                        pokemon: {
                          ...showSettingPokemon.pokemon,
                          stats: {
                            ...showSettingPokemon.pokemon.stats,
                            iv: { ...showSettingPokemon.pokemon.stats.iv, staIV: toNumber(e.currentTarget.value) },
                          },
                        },
                      })
                    );
                  }
                },
              }}
            />
          </div>
        </form>
      </Fragment>
    );
  };

  const renderMove = (value: Partial<ICombat> | undefined) => (
    <div
      className={combineClasses(
        value?.type?.toLowerCase(),
        'tw-relative type-select-bg tw-flex tw-items-center filter-shadow'
      )}
    >
      {value && value.moveType !== MoveType.None && (
        <span className="move-badge">
          <span
            className={combineClasses(
              'type-icon-small ic',
              `${getKeyWithData(MoveType, value.moveType)?.toLowerCase()}-ic`
            )}
          >
            {getKeyWithData(MoveType, value.moveType)}
          </span>
        </span>
      )}
      <div className="tw-w-3 tw-contents">
        <img
          className="pokemon-sprite-small sprite-type-select filter-shadow"
          alt="Pokémon GO Type Logo"
          src={APIService.getTypeHqSprite(value?.type)}
        />
      </div>
      <span className="filter-shadow">{splitAndCapitalize(value?.name, '_', ' ')}</span>
    </div>
  );

  const onHoverSlot = (id: string) => {
    setHoverSlot(id);
  };

  const onLeaveSlot = () => {
    setHoverSlot(undefined);
  };

  const onMovePokemon = (trainerIndex: number, slotIndex: number) => {
    if (!showMovePokemon.pokemon?.pokemon) {
      return;
    }
    const src = showMovePokemon.pokemon;
    setTrainerBattle((prev) => {
      const trainer = prev[trainerIndex];
      const slot = trainer.pokemons[slotIndex];
      const stats = slot.dataTargetPokemon?.stats ?? initPokemonStats;
      const dataTargetPokemon = PokemonData.copy(src.pokemon);
      if (dataTargetPokemon) {
        dataTargetPokemon.stats = new PokemonDataStats({
          ...stats,
          pokemonType: src.pokemonType ?? PokemonType.None,
        });
      }
      const updatedSlot = PokemonRaidModel.create({
        ...slot,
        dataTargetPokemon,
        fMoveTargetPokemon: new SelectMoveModel(src.fMove?.name, src.fMoveType),
        cMoveTargetPokemon: new SelectMoveModel(src.cMove?.name, src.cMoveType),
      });
      return update(prev, { [trainerIndex]: { pokemons: { [slotIndex]: { $set: updatedSlot } } } });
    });
    handleCloseMovePokemon();
  };

  const modalMovePokemon = () => {
    const pokemon = showMovePokemon.pokemon;
    if (!pokemon) {
      return <></>;
    }
    return (
      <Fragment>
        <div className="tw-flex tw-flex-wrap tw-items-center tw-pl-2 tw-gap-x-1">
          <div className="pokemon-battle">
            <span className="tw-relative">
              <PokemonIconType pokemonType={pokemon.pokemonType} size={18}>
                {pokemon.pokemon && <PokemonTableIcon {...pokemon.pokemon} size={36} />}
              </PokemonIconType>
            </span>
          </div>
          <div className="tw-flex tw-flex-wrap tw-items-center tw-gap-x-2">
            {renderMove({ ...pokemon.fMove, moveType: pokemon.fMoveType })}
            {renderMove({ ...pokemon.cMove, moveType: pokemon.cMoveType })}
          </div>
        </div>
        <p className="tw-mt-2">Select slot Pokémon that you want to replace.</p>
        <div className="tw-mt-2 tw-justify-center tw-px-2">
          {trainerBattle.map((trainer, trainerIndex) => (
            <div className="trainer-battle tw-flex tw-items-center tw-relative" key={trainer.trainerId}>
              <Badge
                color="primary"
                overlap="circular"
                badgeContent={`Trainer ${trainer.trainerId}`}
                anchorOrigin={{
                  vertical: 'top',
                  horizontal: 'left',
                }}
              >
                <img
                  width={80}
                  height={80}
                  alt="Image Trainer"
                  src={APIService.getTrainerModel(trainer.trainerId % 294)}
                />
              </Badge>
              <div className="pokemon-battle-group">
                {trainer.pokemons.map((poke, index) => (
                  <div
                    onMouseOver={() => onHoverSlot(`${trainer.trainerId}-${index}`)}
                    onMouseLeave={onLeaveSlot}
                    onTouchEnd={onLeaveSlot}
                    key={index}
                    className={combineClasses(
                      'pokemon-battle',
                      hoverSlot === `${trainer.trainerId}-${index}` ? 'slot-active' : ''
                    )}
                    onClick={() => onMovePokemon(trainerIndex, index)}
                  >
                    {poke.dataTargetPokemon ? (
                      <span className="tw-relative">
                        <PokemonIconType
                          pokemonType={
                            hoverSlot === `${trainer.trainerId}-${index}`
                              ? pokemon.pokemonType
                              : poke.dataTargetPokemon.stats?.pokemonType
                          }
                          size={18}
                        >
                          <PokemonTableIcon
                            {...(hoverSlot === `${trainer.trainerId}-${index}`
                              ? (pokemon.pokemon ?? poke.dataTargetPokemon)
                              : poke.dataTargetPokemon)}
                            size={36}
                          />
                        </PokemonIconType>
                      </span>
                    ) : (
                      <span>
                        <AddIcon fontSize="large" className="tw-text-lightgray" />
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Fragment>
    );
  };

  const modalDetailsPokemon = (pokemon: IPokemonMoveData | undefined) => {
    if (!pokemon?.pokemon) {
      return <></>;
    }
    return (
      <div className="tw-flex tw-flex-wrap tw-items-center tw-gap-2">
        {renderMove(pokemon.fMove)}
        {renderMove(pokemon.cMove)}
      </div>
    );
  };

  const renderPokemon = (value: IPokemonMoveData) => {
    const { pokemon, pokemonType } = value;
    if (!pokemon) {
      return null;
    }
    const isModified = pokemonType === PokemonType.Shadow || pokemonType === PokemonType.Purified;
    const form =
      (isModified ? (pokemon.form ?? '').replace(/(?:^|[-_])(?:SHADOW|PURIFIED)$/i, '') : pokemon.form) || 'NORMAL';
    const asset = findExactAssetForm(pokemon.num, form);
    return (
      <LinkToTop
        to={`/pokemon/${pokemon.num}${generateParamForm(pokemon.form, pokemonType)}`}
        className="sprite-raid tw-relative"
      >
        <PokemonIconType pokemonType={pokemonType} size={64}>
          <RaidCounterImage pokemon={pokemon} pokemonType={pokemonType} form={form} asset={asset} />
        </PokemonIconType>
      </LinkToTop>
    );
  };

  return (
    <Fragment>
      <DismissibleAlert severity="warning" className="!tw-m-3">
        This raid estimator runs all Trainers concurrently and advances each Trainer through their six-Pokémon team
        independently. Damage uses the current Game Master move values and raid settings. It does not simulate dodging,
        Friendship boosts, Mega/Primal ally auras, Party Power cycles, Shadow Raid enrage, Super Mega shields, faint or
        relobby delays, network latency, or Max Battles. Legacy raid tiers remain available only for historical
        comparisons.
      </DismissibleAlert>
      {isSuperMegaRaidLevel(raidLevel) && (
        <DismissibleAlert severity="info" className="!tw-m-3">
          Super Mega uses the provisional Tier {tier} research profile: 25,000 HP, 0.79 CPM, and a 300-second timer. The
          estimate does not include its shield phase because the current Game Master does not expose the shield count,
          trigger, or damage reduction.
        </DismissibleAlert>
      )}
      {optionsData.raid.maxPlayersPerLobby > 0 ? (
        <DismissibleAlert severity="info" className="!tw-m-3 tw-flex tw-items-center">
          <span>
            Current raid lobby limits: <b>{optionsData.raid.maxPlayersPerLobby}</b> total ·{' '}
            <b>{optionsData.raid.maxRemotePlayersPerLobby}</b> remote · remote raids from Trainer Level{' '}
            <b>{optionsData.raid.minimumRemotePlayerLevel}</b> · invite cutoff{' '}
            <b>{optionsData.raid.inviteCutoffSeconds}s</b>
          </span>
          {optionsData.raid.entryCosts.length ? (
            <Tooltips
              arrow
              title={
                <div className="tw-max-w-96 tw-text-sm">
                  <b className="tw-block tw-mb-1">Special raid entry costs</b>
                  {optionsData.raid.entryCosts.map((level) => (
                    <div className="tw-mb-2" key={level.raidLevel}>
                      <b className="tw-block">
                        {splitAndCapitalize(level.raidLevel.replace('RAID_LEVEL_', '').toLowerCase(), '_', ' ')}
                      </b>
                      {level.raidEntryCost.map((cost, index) => (
                        <span className="tw-block" key={`${cost.raidType}-${index}`}>
                          {splitAndCapitalize(cost.raidType.toLowerCase(), '_', ' ')}:{' '}
                          {cost.itemRequirement
                            .map((requirement) => {
                              const item =
                                typeof requirement.item === 'number'
                                  ? `Item ${requirement.item}`
                                  : splitAndCapitalize(requirement.item.replace('ITEM_', '').toLowerCase(), '_', ' ');
                              return `${item} ×${requirement.count}`;
                            })
                            .join(' + ')}
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              }
            >
              <button
                type="button"
                aria-label="Special raid entry costs"
                className="tw-ml-1 tw-inline-flex tw-border-0 tw-bg-transparent tw-p-0 tw-align-middle"
              >
                <InfoOutlinedIcon fontSize="small" />
              </button>
            </Tooltips>
          ) : null}
        </DismissibleAlert>
      ) : null}
      <div className="row !tw-m-0 tw-overflow-x-hidden">
        <div className="lg:tw-flex-1 !tw-p-0">
          <Find
            isHide
            title="Raid Boss"
            clearStats={clearDataBoss}
            excludedPokemonTypes={RAID_BATTLE_EXCLUDED_POKEMON_TYPES}
            pokemonFilter={isRaidBattlePokemonEligible}
          />
        </div>
        <div className="lg:tw-flex-1 tw-flex tw-justify-center tw-items-center !tw-p-0">
          <div className="tw-relative tw-mt-2 tw-w-full">
            {!isNotEmpty(resultFMove) && !isNotEmpty(resultCMove) && (
              <div className="tw-absolute tw-w-full tw-h-full tw-z-2">
                <div className="moveset-error" />
                <span className="moveset-error-msg">Moveset not Available</span>
              </div>
            )}
            <h3 className="tw-text-center tw-underline">Select Boss Moveset</h3>
            <div className="tw-mt-2 tw-grid tw-grid-cols-1 tw-gap-3 md:tw-grid-cols-2">
              <div className="tw-flex tw-justify-center">
                <div className="tw-w-full tw-max-w-compact">
                  <h6 className="tw-text-center">
                    <b>Fast Moves</b>
                  </h6>
                  <SelectMove
                    pokemon={
                      new SelectMovePokemonModel(
                        searchingToolCurrentData?.form?.defaultId,
                        searchingToolCurrentData?.form?.form?.formName,
                        searchingToolCurrentData?.form?.form?.pokemonType
                      )
                    }
                    clearData={clearDataBoss}
                    move={fMove}
                    setMovePokemon={setFMove}
                    moveType={TypeMove.Fast}
                  />
                </div>
              </div>
              <div className="tw-flex tw-justify-center">
                <div className="tw-w-full tw-max-w-compact">
                  <h6 className="tw-text-center">
                    <b>Charged Moves</b>
                  </h6>
                  <SelectMove
                    pokemon={
                      new SelectMovePokemonModel(
                        searchingToolCurrentData?.form?.defaultId,
                        searchingToolCurrentData?.form?.form?.formName,
                        searchingToolCurrentData?.form?.form?.pokemonType
                      )
                    }
                    clearData={clearDataBoss}
                    move={cMove}
                    setMovePokemon={setCMove}
                    moveType={TypeMove.Charged}
                  />
                </div>
              </div>
            </div>
            <hr />
            <Raid
              clearData={clearDataBoss}
              setTierBoss={setTier}
              setRaidLevelBoss={setRaidLevel}
              setTimeAllow={setTimeAllow}
              pokemonType={searchingToolCurrentData?.form?.form?.pokemonType}
              id={searchingToolCurrentData?.form?.defaultId}
              statATK={searchingToolCurrentData?.pokemon?.statsGO?.atk}
              statDEF={searchingToolCurrentData?.pokemon?.statsGO?.def}
              setStatBossATK={setStatBossATK}
              setStatBossDEF={setStatBossDEF}
              setStatBossHP={setStatBossHP}
              isLoadedForms={isLoadedForms}
            />
            <hr />
            <div className="row tw-items-center tw-mt-2 !tw-m-0">
              <div className="!tw-w-1/2 tw-flex-none tw-flex tw-justify-end">
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={isWeatherBoss}
                      onChange={(_, check) => setOptions({ ...options, isWeatherBoss: check })}
                    />
                  }
                  label="Boss Weather Boost"
                />
              </div>
              <div className="!tw-w-1/2 tw-flex-none">
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={isReleased}
                      onChange={(_, check) => setOptions({ ...options, isReleased: check })}
                    />
                  }
                  label="Only Release in Pokémon GO"
                />
              </div>
            </div>
            <div className="row tw-items-center tw-mt-2 !tw-m-0">
              <div className="!tw-w-1/2 tw-flex-none tw-flex tw-justify-end">
                <FormControlLabel
                  control={
                    <Switch
                      checked={enableTimeAllow}
                      onChange={(_, check) => setOptions({ ...options, enableTimeAllow: check })}
                    />
                  }
                  label={
                    <>
                      Time Allow
                      <LabelBadge className="tw-ml-1">Default: {defaultRaidTimer} sec</LabelBadge>
                    </>
                  }
                />
              </div>
              <div className="!tw-w-1/2 tw-flex-none tw-pl-0">
                <InputMui
                  labelAppend="sec"
                  placeholder="Battle Time"
                  value={timeAllow}
                  inputAlign="right"
                  inputProps={{
                    type: 'number',
                    min: 0,
                    disabled: !enableTimeAllow,
                    onInput: (e) => setTimeAllow(toNumber(e.currentTarget.value)),
                  }}
                />
              </div>
            </div>
            {resultFMove && resultCMove && (
              <div className="tw-text-center tw-mt-2">
                <ButtonMui
                  className="tw-w-1/2"
                  disabled={disableSearch}
                  onClick={() => handleCalculate()}
                  label="Search"
                />
              </div>
            )}
          </div>
        </div>
      </div>
      <hr />
      <div className="tw-container tw-pb-3">
        <div className="tw-flex tw-flex-wrap tw-items-center tw-justify-between">
          <div>
            <h4>
              {`${used.sorted ? 'Worst' : 'Best'} 10 Counters Level: `}
              {<span>{`${used.level} - ${used.iv.atkIV}/${used.iv.defIV}/${used.iv.staIV}`}</span>}
            </h4>
            <p className="tw-text-link">
              <b>
                {`Sort By: ${
                  used.sortBy === SortType.DPS
                    ? 'Damage Per Seconds (DPS)'
                    : used.sortBy === SortType.TDO
                      ? 'Total Damage Output (TDO)'
                      : used.sortBy === SortType.TTK
                        ? 'Time To Kill'
                        : 'Tankiness'
                } `}
                <span className="tw-text-error">{`${used.onlyShadow ? '*Only Shadow' : ''}${
                  used.onlyMega ? '*Only Mega' : ''
                }`}</span>
              </b>
            </p>
          </div>
          <div>
            <ButtonMui onClick={handleShowOption} label="Search options" />
          </div>
        </div>
        {isNotEmpty(result) && (
          <div className="top-raid-group">
            {result.map((value, index) => (
              <div className="tw-relative top-raid-pokemon" key={index}>
                <div>
                  <IconButton
                    color="success"
                    className="tw-absolute !tw-p-0"
                    onClick={() => handleShowMovePokemon(value)}
                  >
                    <AddCircleIcon fontSize="large" />
                  </IconButton>
                </div>
                <div className="tw-flex tw-flex-col tw-gap-2">
                  <div className="tw-flex tw-justify-center tw-w-full">{renderPokemon(value)}</div>
                  <span className="tw-flex tw-justify-center tw-gap-2 tw-font-bold tw-w-full">
                    <span>#{value.pokemon?.num}</span>
                    <span>{formatPokemonDisplayName(value.pokemon?.name)}</span>
                  </span>
                  <span className="tw-flex tw-gap-2">
                    <span>DPS:</span>
                    <b>{toFloatWithPadding(value.dpsAtk, 2)}</b>
                  </span>
                  <span className="tw-flex tw-gap-2">
                    <span>Total Damage Output:</span>
                    <b>{toFloatWithPadding(value.tdoAtk, 2)}</b>
                  </span>
                  <span className="tw-flex tw-gap-2">
                    <span>Death:</span>
                    <b className={value.death === 0 ? '!tw-text-success' : '!tw-text-error'}>{value.death}</b>
                  </span>
                  <span className="tw-flex tw-gap-2">
                    <span>
                      Time to Kill <LabelBadge>Boss</LabelBadge>:
                    </span>
                    <b>{toFloatWithPadding(value.ttkAtk, 2)} sec</b>
                  </span>
                  <span className="tw-flex tw-gap-2">
                    <span>Time is Killed:</span>
                    <b>{toFloatWithPadding(value.ttkDef, 2)} sec</b>
                  </span>
                </div>
                <hr />
                <div className="tw-mb-3">
                  <TypeBadge title="Fast Move" move={value.fMove} moveType={value.fMoveType ?? MoveType.None} />
                  <TypeBadge title="Charged Move" move={value.cMove} moveType={value.cMoveType ?? MoveType.None} />
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="row tw-mt-5 tw-mb-2 tw-mx-0">
          <div className="lg:tw-w-5/12 tw-justify-center tw-mb-3">
            {trainerBattle.map((trainer, index) => (
              <div className="trainer-battle tw-flex tw-items-center tw-relative" key={index}>
                <Badge
                  color="primary"
                  overlap="circular"
                  badgeContent={`Trainer ${index + 1}`}
                  anchorOrigin={{
                    vertical: 'top',
                    horizontal: 'left',
                  }}
                >
                  <img
                    width={80}
                    height={80}
                    alt="Image Trainer"
                    src={APIService.getTrainerModel(trainer.trainerId % 294)}
                  />
                </Badge>
                <ButtonMui
                  className="!tw-mr-2"
                  onClick={() => handleShow(trainer.pokemons, index)}
                  label={<EditIcon fontSize="small" />}
                />
                <div className="pokemon-battle-group">
                  {trainer.pokemons.map((pokemon, index) => (
                    <div key={index} className="pokemon-battle">
                      {pokemon.dataTargetPokemon ? (
                        <span className="tw-relative">
                          <PokemonIconType pokemonType={pokemon.dataTargetPokemon.stats?.pokemonType} size={18}>
                            <PokemonTableIcon {...pokemon.dataTargetPokemon} size={36} />
                          </PokemonIconType>
                        </span>
                      ) : (
                        <span>
                          <AddIcon fontSize="large" className="tw-text-lightgray" />
                        </span>
                      )}
                    </div>
                  ))}
                </div>
                <span className="tw-flex tw-items-center ic-group tw-gap-2">
                  <ButtonMui
                    isRound
                    className="ic-copy !tw-p-0 !tw-min-w-8 !tw-h-8"
                    disabled={!trainer.pokemons.at(0)?.dataTargetPokemon || trainerBattle.length >= maxRaidTrainers}
                    title="Copy"
                    label={<ContentCopyIcon color="inherit" className="!tw-text-small" />}
                    onClick={() => {
                      setCountTrainer(countTrainer + 1);
                      setTrainerBattle(
                        update(trainerBattle, {
                          $push: [{ ...trainerBattle[index], trainerId: countTrainer + 1 }],
                        })
                      );
                    }}
                  />
                  <ButtonMui
                    isRound
                    className="ic-remove !tw-p-0 !tw-min-w-8 !tw-h-8"
                    disabled={index === 0}
                    color="error"
                    title="Remove"
                    label={<DeleteIcon color="inherit" className="!tw-text-small" />}
                    onClick={() => setTrainerBattle(update(trainerBattle, { $splice: [[index, 1]] }))}
                  />
                </span>
              </div>
            ))}
            <div className="tw-text-center tw-mt-2">
              <ButtonMui
                onClick={() => calculateTrainerBattle(trainerBattle)}
                disabled={disableRaidBattle(trainerBattle)}
                label="Calculate Raid Estimate"
              />
            </div>
            <div className="tw-flex tw-flex-wrap tw-justify-center tw-items-center tw-mt-2">
              <IconButton
                disabled={trainerBattle.length <= 1}
                color="error"
                onClick={() => setTrainerBattle(update(trainerBattle, { $splice: [[trainerBattle.length - 1]] }))}
              >
                <RemoveCircleIcon fontSize="large" />
              </IconButton>
              <div className="count-pokemon">{trainerBattle.length}</div>
              <IconButton
                disabled={trainerBattle.length >= maxRaidTrainers}
                color="success"
                onClick={() => {
                  setCountTrainer(countTrainer + 1);
                  setTrainerBattle(
                    update(trainerBattle, {
                      $push: [{ ...initTrainer, trainerId: countTrainer + 1 }],
                    })
                  );
                }}
              >
                <AddCircleIcon fontSize="large" />
              </IconButton>
            </div>
          </div>
          <div className="lg:tw-w-7/12 stats-boss tw-h-full">
            <div className="tw-flex tw-flex-wrap tw-items-center tw-gap-x-3">
              <h3>
                <b>
                  {searchingToolCurrentData?.form ? `#${searchingToolCurrentData?.form?.defaultId}` : ''}{' '}
                  {searchingToolCurrentData?.form
                    ? formatPokemonDisplayName(searchingToolCurrentData?.form.form?.name)
                    : formatPokemonDisplayName(searchingToolCurrentData?.pokemon?.fullName)}{' '}
                  {isSuperMegaRaidLevel(raidLevel) ? `Super Mega Tier ${tier}` : `Tier ${tier}`}
                </b>
              </h3>
              <TypeInfo arr={searchingToolCurrentData?.form?.form?.types} />
            </div>
            <div className="tw-flex tw-flex-wrap tw-items-center tw-gap-x-3">
              <TypeBadge title="Fast Move" move={fMove} moveType={fMove?.moveType ?? MoveType.None} />
              <TypeBadge title="Charged Move" move={cMove} moveType={cMove?.moveType ?? MoveType.None} />
            </div>
            {resultBoss && (
              <Fragment>
                <hr />
                <div className="row !tw-m-0">
                  <div className="lg:tw-w-1/2 tw-flex tw-flex-col tw-gap-2 tw-mb-3">
                    <span className="tw-flex tw-gap-2">
                      <span>DPS:</span>
                      <b>
                        {toFloatWithPadding(resultBoss.minDPS, 2)} - {toFloatWithPadding(resultBoss.maxDPS, 2)}
                      </b>
                    </span>
                    <span className="tw-flex tw-gap-2">
                      <span>Average DPS:</span>
                      <b>{toFloatWithPadding(resultBoss.averageDPS, 2)}</b>
                    </span>
                    <span className="tw-flex tw-gap-2 tw-flex-col">
                      <span>Total Damage Output:</span>
                      <b>
                        {toFloatWithPadding(resultBoss.minTDO, 2)} - {toFloatWithPadding(resultBoss.maxTDO, 2)}
                      </b>
                    </span>
                    <span className="tw-flex tw-gap-2">
                      <span>Average Total Damage Output:</span>
                      <b>{toFloatWithPadding(resultBoss.averageTDO, 2)}</b>
                    </span>
                    <span className="tw-flex tw-gap-2">
                      <span>Boss HP Remaining:</span>
                      <b>
                        {Math.round(resultBoss.minHP)} - {Math.round(resultBoss.maxHP)}
                      </b>
                    </span>
                    <span className="tw-flex tw-gap-2">
                      <span>Boss Average HP Remaining:</span>
                      <b>{Math.round(resultBoss.averageHP)}</b>
                    </span>
                  </div>
                  <div className="lg:tw-w-1/2 tw-flex tw-flex-wrap tw-justify-center tw-items-center tw-mb-3">
                    <h2 className="tw-text-center !tw-m-0">Suggested players</h2>
                    <hr className="tw-w-full" />
                    <div className="tw-flex tw-items-center tw-gap-3">
                      <div className="tw-inline-block tw-text-center">
                        <h3 className="tw-block !tw-m-0">{resultBoss.minimumPlayers}</h3>
                        <span className="caption !tw-text-error">Minimum</span>
                      </div>
                      <h3 className="!tw-m-0">–</h3>
                      <div className="tw-inline-block tw-text-center">
                        <h3 className="tw-block !tw-m-0">{resultBoss.recommendedPlayers}</h3>
                        <span className="caption !tw-text-success">Recommended</span>
                      </div>
                    </div>
                    {resultBoss.playerConstraint?.mechanic === 'super-mega-shields' ? (
                      <p className="caption tw-w-full tw-mt-2 tw-text-center">
                        Minimum is constrained by Super Mega shields and assumes every Trainer brings an eligible Mega
                        Pokémon, without a shield-breaking Adventure Effect. Recommended also applies the in-game
                        player-count warning threshold and the DPS margin.
                      </p>
                    ) : (
                      <p className="caption tw-w-full tw-mt-2 tw-text-center">
                        Minimum assumes an optimized team of {resultBoss.recommendationTeamSize} counters and about{' '}
                        {resultBoss.recommendationRelobbyDelay}s to relobby after a full team faints. Recommended uses a
                        varied six-Pokémon counter team with a{' '}
                        {Math.round((1 - resultBoss.recommendationEfficiency) * 100)}% execution margin. Fewer than the
                        minimum is unlikely to finish in time; the range between them may be difficult.
                      </p>
                    )}
                  </div>
                </div>
              </Fragment>
            )}
            {isNotEmpty(resultRaid) && (
              <Fragment>
                <hr />
                <ul className="tw-mt-2">
                  {resultRaid?.map((result, turn) => (
                    <li className="tw-mb-3" key={turn}>
                      <h4>
                        <b>Battle Phase {turn + 1}</b>
                      </h4>
                      <div className="tw-w-full tw-overflow-x-auto">
                        <table className="table-info table-round-battle">
                          <thead className="tw-text-center">
                            <tr className="table-header">
                              <th>Trainer ID</th>
                              <th>Pokémon</th>
                              <th>DPS</th>
                              <th>TDO</th>
                              <th>TTD</th>
                              <th>HP</th>
                            </tr>
                          </thead>
                          <tbody className="tw-text-center">
                            {result.pokemon.map((data, index) => (
                              <tr key={index}>
                                <td>#{toNumber(data.trainerId)}</td>
                                <td className="!tw-text-center">
                                  <Tooltips
                                    hideBackground
                                    arrow
                                    colorArrow="var(--custom-pop-over)"
                                    title={<div className="popover-info">{modalDetailsPokemon(data)}</div>}
                                  >
                                    <span className="tooltips-info">
                                      <div className="tw-flex tw-items-center table-pokemon">
                                        <span className="tw-relative tw-inline-flex tw-flex-none">
                                          <PokemonIconType pokemonType={data.pokemonType} size={18}>
                                            {data.pokemon && <PokemonTableIcon {...data.pokemon} size={36} />}
                                          </PokemonIconType>
                                        </span>
                                        <span className="caption link-url">
                                          {formatPokemonDisplayName(data.pokemon?.name)}
                                        </span>
                                      </div>
                                    </span>
                                  </Tooltips>
                                </td>
                                <td>{toFloatWithPadding(data.dpsAtk, 2)}</td>
                                <td>{Math.floor(data.tdoAtk) === 0 ? '-' : toFloatWithPadding(data.tdoAtk, 2)}</td>
                                <td>
                                  {Math.floor(toNumber(data.atkHpRemain)) === 0
                                    ? toFloatWithPadding(data.ttkDef, 2)
                                    : '-'}
                                </td>
                                <td>
                                  <b>
                                    <span
                                      className={
                                        Math.floor(toNumber(data.atkHpRemain)) === 0
                                          ? '!tw-text-error'
                                          : '!tw-text-success'
                                      }
                                    >
                                      {Math.max(0, Math.floor(toNumber(data.atkHpRemain)))}
                                    </span>
                                    {' / '}
                                    {Math.floor(toNumber(data.hp))}
                                  </b>
                                </td>
                              </tr>
                            ))}
                            {((turn > 0 && Math.floor(result.summary.tdoAtk) > 0) ||
                              turn === 0 ||
                              (!enableTimeAllow && result.summary.timer <= timeAllow)) && (
                              <tr>
                                <td colSpan={6}>
                                  {calculateHpBar(result.summary.bossHp, result.summary.tdoAtk, result.summary.dpsAtk)}
                                </td>
                              </tr>
                            )}
                            <tr className="text-summary">
                              <td colSpan={2}>Total DPS: {toFloatWithPadding(result.summary.dpsAtk, 2)}</td>
                              <td className="tw-text-center" colSpan={2}>
                                Total TDO: {toFloatWithPadding(result.summary.tdoAtk, 2)}
                              </td>
                              <td colSpan={2}>Boss HP Remain: {Math.floor(result.summary.bossHpRemaining)}</td>
                            </tr>
                            {((turn > 0 && Math.floor(result.summary.tdoAtk) > 0) ||
                              turn === 0 ||
                              (!enableTimeAllow && result.summary.timer <= timeAllow)) && (
                              <tr className="text-summary">
                                <td colSpan={3}>
                                  <div className="tw-flex tw-items-center tw-gap-2">
                                    <TimerIcon />
                                    <span>
                                      Elapsed Battle Time: {toFloatWithPadding(result.summary.timer, 2)}
                                      {enableTimeAllow && ` / ${timeAllow}`}
                                    </span>
                                  </div>
                                </td>
                                {resultBattle(
                                  Math.floor(result.summary.bossHpRemaining),
                                  result.summary.timer,
                                  turn === resultRaid.length - 1
                                )}
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </li>
                  ))}
                </ul>
              </Fragment>
            )}
          </div>
        </div>
      </div>
      <DialogMui
        open={show && !showSettingPokemon.isShow}
        onClose={handleClose}
        title={`Trainer #${trainerBattleId + 1}`}
        content={
          <>
            <div className="tw-max-h-dialog tw-overflow-y-auto">
              {pokemonBattle.map((pokemon, index) => (
                <div className={index === 0 ? '' : 'tw-mt-2'} key={index}>
                  <PokemonRaid
                    isControls
                    id={index}
                    pokemon={pokemon}
                    data={pokemonBattle}
                    setData={setPokemonBattle}
                    defaultSetting={initPokemonStats}
                    onCopyPokemon={onCopyPokemon}
                    onRemovePokemon={onRemovePokemon}
                    onOptionsPokemon={onOptionsPokemon}
                  />
                </div>
              ))}
            </div>
            <div className="tw-flex tw-flex-wrap tw-justify-center tw-items-center tw-mt-2">
              <IconButton
                disabled={pokemonBattle.length <= 1}
                color="error"
                onClick={() => setPokemonBattle(update(pokemonBattle, { $splice: [[pokemonBattle.length - 1]] }))}
              >
                <RemoveCircleIcon fontSize="large" />
              </IconButton>
              <div className="count-pokemon">{pokemonBattle.length}</div>
              <IconButton
                disabled={pokemonBattle.length >= 6}
                color="success"
                onClick={() => setPokemonBattle(update(pokemonBattle, { $push: [new PokemonRaidModel()] }))}
              >
                <AddCircleIcon fontSize="large" />
              </IconButton>
            </div>
          </>
        }
        actions={[
          {
            label: 'Cancel',
            color: 'tertiary',
            isClose: true,
          },
          {
            label: 'Save',
            onClick: handleSave,
          },
        ]}
      />

      <DialogMui
        open={showOption}
        onClose={handleCloseOption}
        title="Search Options"
        content={<div className="tw-max-h-dialog tw-overflow-y-auto">{modalFormFilters()}</div>}
        actions={[
          {
            label: 'Cancel',
            color: 'tertiary',
            isClose: true,
          },
          {
            label: 'Save',
            onClick: handleSaveOption,
          },
        ]}
      />

      <DialogMui
        open={showSettingPokemon.isShow}
        onClose={handleCloseSettingPokemon}
        title="Pokémon Settings"
        content={<div className="tw-max-h-dialog tw-overflow-y-auto">{modalFormSetting()}</div>}
        actions={[
          {
            label: 'Cancel',
            color: 'tertiary',
            isClose: true,
          },
          {
            label: 'Save',
            onClick: handleSaveSettingPokemon,
          },
        ]}
      />

      <DialogMui
        open={showMovePokemon.isShow}
        onClose={handleCloseMovePokemon}
        title="Move Pokémon"
        content={<div className="tw-max-h-dialog tw-overflow-y-auto">{modalMovePokemon()}</div>}
        actions={[
          {
            label: 'Cancel',
            color: 'tertiary',
            isClose: true,
          },
        ]}
      />
    </Fragment>
  );
};

export default RaidBattle;
