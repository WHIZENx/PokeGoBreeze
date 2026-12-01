import React, { Fragment, useEffect, useMemo, useState } from 'react';
import Stats from '../Info/Stats/Stats';
import { calculateRaidStat } from '../../utils/battle/calculate';

import { RAID_BOSS_TIER } from '../../utils/configs/constants';

import { getFormFromForms } from '../../utils/helpers/utils';
import { StatsRankingPokemonGO } from '../../core/models/stats.model';
import { IToolsComponent } from '../models/component.model';
import { TypeAction } from '../../enums/type.enum';
import { isUndefined, toNumber } from '../../utils/extensions/extension';
import useStats from '../../composables/useStats';
import StatsTable from '../Commons/Tables/Stats/StatsTable';
import SelectTierMui from '../Commons/Selects/SelectTierMui';
import { normalizeRaidSelection } from '../../utils/battle/raid-tier';
import useDataStore from '../../composables/useDataStore';

const Tools = (props: IToolsComponent) => {
  const { statsData } = useStats();
  const { optionsData } = useDataStore();
  const pokemonId = props.form?.defaultId;
  const formName = props.form?.form.formName;
  const pokemonType = props.form?.form.pokemonType;
  const pokemonClass = props.pokemon?.pokemonClass;
  const [currTier, setCurrTier] = useState(props.tier);
  const [raidLevel, setRaidLevel] = useState<string>();

  const statsPokemon = useMemo<StatsRankingPokemonGO | undefined>(() => {
    if (!pokemonId || !statsData) {
      return undefined;
    }

    return {
      atk: getFormFromForms(statsData.attack?.ranking, pokemonId, formName, pokemonType),
      def: getFormFromForms(statsData.defense?.ranking, pokemonId, formName, pokemonType),
      sta: getFormFromForms(statsData.stamina?.ranking, pokemonId, formName, pokemonType),
      prod:
        props.isRaid && props.tier && !props.isHide
          ? undefined
          : getFormFromForms(statsData.statProd?.ranking, pokemonId, formName, pokemonType),
    };
  }, [statsData, pokemonId, formName, pokemonType, props.isRaid, props.tier, props.isHide]);

  useEffect(() => {
    const enhancedRaidLevels = new Set(optionsData?.raid.entryCosts.map((entry) => entry.raidLevel) ?? []);
    const selection = normalizeRaidSelection(props.tier, raidLevel, pokemonType, pokemonClass, enhancedRaidLevels);
    if (!selection?.tier || !selection.value) {
      return;
    }
    setCurrTier(selection.tier);
    if (selection.value !== raidLevel) {
      setRaidLevel(selection.value);
    }
    if (selection.tier !== props.tier) {
      props.setTier?.(selection.tier);
    }
  }, [pokemonType, props.setTier, props.tier, raidLevel, optionsData?.raid.entryCosts, pokemonClass]);

  useEffect(() => {
    const { atk, def, sta } = statsPokemon ?? {};
    if (props.onSetStats && !isUndefined(atk) && !isUndefined(def) && !isUndefined(sta)) {
      const isRaid = props.isRaid && props.tier && !props.isHide;
      props.onSetStats(TypeAction.Atk, isRaid ? calculateRaidStat(atk.attack, props.tier) : toNumber(atk.attack));
      props.onSetStats(TypeAction.Def, isRaid ? calculateRaidStat(def.defense, props.tier) : toNumber(def.defense));
      props.onSetStats(TypeAction.Sta, isRaid ? RAID_BOSS_TIER[props.tier].sta : toNumber(sta.stamina));
    }
  }, [statsPokemon, props.isRaid, props.tier, props.isHide]);

  return (
    <Fragment>
      {props.isRaid ? (
        <div className="tw-mt-2 tw-mb-3">
          <SelectTierMui
            className="tw-text-left"
            tier={currTier}
            raidLevel={raidLevel}
            setTier={props.setTier}
            setCurrTier={setCurrTier}
            setRaidLevel={setRaidLevel}
            clearData={() => props.onClearStats?.(true)}
            pokemonType={pokemonType}
            pokemonClass={pokemonClass}
          />
          <StatsTable
            isLoadedForms={!!statsPokemon}
            tier={currTier}
            pokemonType={pokemonType}
            statATK={statsPokemon?.atk?.attack}
            statDEF={statsPokemon?.def?.defense}
            statSTA={statsPokemon?.sta?.stamina}
            isShowHp
          />
        </div>
      ) : (
        <Stats
          statATK={statsPokemon?.atk}
          statDEF={statsPokemon?.def}
          statSTA={statsPokemon?.sta}
          statProd={statsPokemon?.prod}
          stats={props.pokemon?.statsGO}
          id={pokemonId}
          form={props.pokemon?.form}
          isLoading={props.isLoading}
        />
      )}
    </Fragment>
  );
};

export default Tools;
