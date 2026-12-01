import React, { Fragment, useCallback, useMemo } from 'react';
import { formatPokemonDisplayName } from '../../../utils/pokemon/pokemon-display-name';
import { BodyComponent } from '../models/component.model';
import { BackgroundType } from '../enums/model-type.enum';
import TypeInfo from '../../../components/Sprites/Type/Type';
import { PokemonVersus } from '../../../core/models/pvp.model';
import { PokemonType } from '../../../enums/type.enum';
import APIService from '../../../services/api/api.service';
import { computeBgType } from '../../../utils/helpers/compute';
import { getValueOrDefault, isNotEmpty } from '../../../utils/extensions/extension';
import {
  convertNameRankingToOri,
  convertNameRankingToForm,
  getValidPokemonImgPath,
  getKeyWithData,
} from '../../../utils/helpers/utils';
import { BodyModel, IBody } from '../models/body.model';
import { Params } from '../../../utils/configs/constants';
import { LinkToTop } from '../../../components/Link/LinkToTop';
import PokemonIconType from '../../../components/Sprites/PokemonIconType/PokemonIconType';
import { ScoreType } from '../../../utils/enums/constants.enum';
import useAssets from '../../../composables/useAssets';
import useDataStore from '../../../composables/useDataStore';
import usePokemon from '../../../composables/usePokemon';

const BodyPVP = (props: BodyComponent) => {
  const { findPokemonByPvpokeSpeciesId, findPokemonBySlug, isPvpokeShadowPokemon } = usePokemon();
  const { getAssetNameById } = useAssets();
  const { pokemonsData, assetsData } = useDataStore();

  const mapPokemonBody = useCallback(
    (data: PokemonVersus[] | undefined) => {
      if (!isNotEmpty(pokemonsData) || !isNotEmpty(assetsData) || !data) {
        return;
      }
      return [...data]
        .sort((a, b) => a.rating - b.rating)
        .map((versus) => {
          const speciesId = versus.opponent;
          const speciesName = convertNameRankingToForm(speciesId);
          const name = convertNameRankingToOri(speciesId, speciesName);
          const pokemon = findPokemonByPvpokeSpeciesId(speciesId) ?? findPokemonBySlug(name);
          const id = pokemon?.num;
          const form = getAssetNameById(id, name, pokemon?.form);
          const pokemonType = isPvpokeShadowPokemon(versus.opponent) ? PokemonType.Shadow : PokemonType.Normal;

          return BodyModel.create({
            name,
            pokemon,
            id,
            form,
            opponent: versus.opponent,
            rating: versus.rating,
            pokemonType,
          });
        });
    },
    [pokemonsData, assetsData, findPokemonByPvpokeSpeciesId, findPokemonBySlug, getAssetNameById, isPvpokeShadowPokemon]
  );

  const matchups = useMemo(() => mapPokemonBody(props.data?.matchups), [props.data?.matchups, mapPokemonBody]);
  const counters = useMemo(() => mapPokemonBody(props.data?.counters), [props.data?.counters, mapPokemonBody]);

  const renderItemList = (data: IBody, bgType: BackgroundType) => (
    <LinkToTop
      to={`/pvp/${props.cp}/${props.serie}/${data.opponent.replaceAll('_', '-')}?${
        Params.LeagueType
      }=${getValueOrDefault(String, props.type, getKeyWithData(ScoreType, ScoreType.Overall)).toLowerCase()}`}
      className="list-item-ranking"
      style={{
        backgroundImage: computeBgType(data.pokemon?.types, data.pokemonType, props.styleList, 0.3),
      }}
    >
      <div className="tw-container tw-flex tw-items-center tw-gap-x-2">
        <div className="tw-flex tw-justify-center">
          <span className="tw-inline-block tw-relative filter-shadow tw-w-12.5">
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
        <div>
          <b className="tw-text-white text-shadow-black">
            #{data.id} {formatPokemonDisplayName(data.name)}
          </b>
          <TypeInfo isShowShadow isHideText height={20} arr={data.pokemon?.types} />
        </div>
      </div>
      <div className="tw-ml-3">
        <span
          className={`ranking-score tw-text-white text-shadow-black filter-shadow ${
            bgType === BackgroundType.Matchup ? 'tw-bg-combat-matchup' : 'tw-bg-combat-counter'
          }`}
        >
          {data.rating}
        </span>
      </div>
    </LinkToTop>
  );

  return (
    <div className="row !tw-m-0 tw-gap-y-4">
      <div className="lg:tw-w-1/2 tw-mt-2 !tw-p-0">
        <div className="title-item-ranking">
          <h4 className="tw-text-white text-shadow-black">Best Matchups</h4>
          <div className="tw-ml-3">
            <span className="ranking-score score-ic tw-text-black">Rating</span>
          </div>
        </div>
        {matchups?.map((matchup, index) => (
          <Fragment key={index}>{renderItemList(matchup, BackgroundType.Matchup)}</Fragment>
        ))}
      </div>
      <div className="lg:tw-w-1/2 tw-mt-2 !tw-p-0">
        <div className="title-item-ranking">
          <h4 className="tw-text-white text-shadow-black">Best Counters</h4>
          <div className="tw-ml-3">
            <span className="ranking-score score-ic tw-text-black">Rating</span>
          </div>
        </div>
        {counters?.map((counter, index) => (
          <Fragment key={index}>{renderItemList(counter, BackgroundType.Counter)}</Fragment>
        ))}
      </div>
    </div>
  );
};

export default BodyPVP;
