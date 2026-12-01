import CardPokemon from '../../Card/CardPokemon';

import React from 'react';

import './Select.scss';
import { addSelectMovesByType, isSpecialMegaFormType } from '../../../utils/helpers/utils';
import { formatPokemonDisplayName } from '../../../utils/pokemon/pokemon-display-name';
import { TypeMove } from '../../../enums/type.enum';
import { IPokemonData } from '../../../core/models/pokemon.model';
import { ISelectPokemonComponent } from '../models/component.model';
import usePokemon from '../../../composables/usePokemon';
import SelectCardPokemon from './SelectCardPokemon';
import PokemonTableIcon from '../../Sprites/PokemonTableIcon/PokemonTableIcon';
import PokemonIconType from '../../Sprites/PokemonIconType/PokemonIconType';

const SelectPokemon = (props: ISelectPokemonComponent) => {
  const { retrieveMoves, getFilteredPokemons } = usePokemon();

  const changePokemon = (value: IPokemonData) => {
    const pokemonToPass = props.defaultSetting
      ? {
          ...value,
          stats: {
            ...props.defaultSetting,
            pokemonType: isSpecialMegaFormType(value.pokemonType)
              ? value.pokemonType
              : props.defaultSetting.pokemonType,
          },
        }
      : value;
    if (props.setCurrentPokemon) {
      props.setCurrentPokemon(pokemonToPass);
    }
    if (props.isSelected && props.setFMovePokemon) {
      props.setFMovePokemon(findMove(value, TypeMove.Fast));
    }
    if (props.isSelected && props.setCMovePokemon) {
      props.setCMovePokemon(findMove(value, TypeMove.Charged));
    }
    if (props.clearData) {
      props.clearData();
    }
  };

  const removePokemon = () => {
    if (props.setCurrentPokemon) {
      props.setCurrentPokemon(undefined);
    }
    if (props.setFMovePokemon) {
      props.setFMovePokemon(undefined);
    }
    if (props.setCMovePokemon) {
      props.setCMovePokemon(undefined);
    }
    if (props.clearData) {
      props.clearData();
    }
  };

  const findMove = (value: IPokemonData, type: TypeMove) => {
    const result = retrieveMoves(value.num, value.form, value.pokemonType);
    if (result) {
      const simpleMove = addSelectMovesByType(result, type);
      return simpleMove[0];
    }
  };

  return (
    <SelectCardPokemon
      pokemonList={getFilteredPokemons(
        (pokemon) =>
          !props.excludedPokemonTypes?.includes(pokemon.pokemonType) &&
          (!props.pokemonFilter || props.pokemonFilter(pokemon))
      )}
      value={formatPokemonDisplayName(props.pokemon?.name)}
      onSetPokemon={(pokemon) => changePokemon(pokemon)}
      isFit
      onSelect={(pokemon) => formatPokemonDisplayName(pokemon.name)}
      onFilter={(pokemon) => ({ name: pokemon.name, id: pokemon.num })}
      onIsSelectedPokemon={(pokemon) => pokemon === props.pokemon}
      label={props.labelPrepend}
      onRemove={() => removePokemon()}
      cardElement={(pokemon) => <CardPokemon value={pokemon} />}
      maxHeight={props.maxHeight}
      isShowPokemonIcon
      selectedPokemonIcon={
        props.pokemon && (
          <PokemonIconType pokemonType={props.pokemon.pokemonType} size={20}>
            <PokemonTableIcon {...props.pokemon} size={40} />
          </PokemonIconType>
        )
      }
      renderSelectedPokemonIcon={(pokemon) => (
        <PokemonIconType pokemonType={pokemon.pokemonType} size={20}>
          <PokemonTableIcon {...pokemon} size={40} />
        </PokemonIconType>
      )}
      isDisable={props.isDisable}
    />
  );
};

export default SelectPokemon;
