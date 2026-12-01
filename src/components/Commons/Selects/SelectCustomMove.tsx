import React, { Fragment, useEffect, useState } from 'react';
import Card from '../../Card/Card';
import { addSelectMovesByType, splitAndCapitalize } from '../../../utils/helpers/utils';
import { MoveType, PokemonType, TypeMove } from '../../../enums/type.enum';
import { ISelectMoveModel } from '../Inputs/models/select-move.model';
import { ISelectCustomMoveComponent } from '../models/component.model';
import { combineClasses, isEqual, isIncludeList, isNotEmpty } from '../../../utils/extensions/extension';
import usePokemon from '../../../composables/usePokemon';
import useCombats from '../../../composables/useCombats';
import './SelectCustomMove.scss';
import { filterBattleModifierMoves } from './move-availability';

const SelectCustomMove = (props: ISelectCustomMoveComponent) => {
  const { findMoveByName } = useCombats();
  const { retrieveMoves } = usePokemon();

  const [countFM, setCountFM] = useState(0);
  const [countCM, setCountCM] = useState(0);
  const [resultMove, setResultMove] = useState<ISelectMoveModel[]>([]);
  const [showMove, setShowMove] = useState(false);

  const currentMove = resultMove.find((move) => isEqual(move.name, props.move?.name));

  const findMove = () => {
    const result = retrieveMoves(props.id, props.form, props.pokemonType);
    if (result) {
      let simpleMove: ISelectMoveModel[] = [];
      let fastMoveCount = 0;
      if (!props.type || props.type === TypeMove.Fast) {
        simpleMove = addSelectMovesByType(result, TypeMove.Fast, simpleMove);
        fastMoveCount = simpleMove.length;
      }
      setCountFM(fastMoveCount);
      if (!props.type || props.type === TypeMove.Charged) {
        simpleMove = addSelectMovesByType(result, TypeMove.Charged, simpleMove);
      }
      if ((!props.type && props.includeMaxMoves) || props.type === TypeMove.Max) {
        simpleMove = addSelectMovesByType(result, TypeMove.Max, simpleMove);
      }
      simpleMove = filterBattleModifierMoves(simpleMove, props.pokemonType ?? PokemonType.Normal);
      setCountCM(simpleMove.filter((item) => item.moveType !== MoveType.Max).length - fastMoveCount);
      if (props.maxMoveType) {
        simpleMove = simpleMove.filter(
          (item) =>
            item.moveType !== MoveType.Max ||
            findMoveByName(item.name, 0, TypeMove.Max)?.maxMoveType === props.maxMoveType
        );
      }
      if (
        props.move &&
        isNotEmpty(simpleMove) &&
        !isIncludeList(
          simpleMove.map((m) => m.name),
          props.move.name
        )
      ) {
        props.setMove(undefined);
      }
      return setResultMove(simpleMove);
    }
  };

  useEffect(() => {
    findMove();
  }, [props.id, props.form, props.pokemonType, props.move, props.type, props.includeMaxMoves, props.maxMoveType]);

  const findType = (move: string | undefined, moveType?: MoveType) => {
    if (!move) {
      return;
    }
    return findMoveByName(move, 0, moveType === MoveType.Max ? TypeMove.Max : undefined)?.type;
  };

  const changeMove = (value: ISelectMoveModel) => {
    setShowMove(false);
    props.setMove(findMoveByName(value.name, 0, value.moveType === MoveType.Max ? TypeMove.Max : undefined));

    if (props.clearData) {
      props.clearData();
    }
  };

  return (
    <Fragment>
      <h6 className="tw-text-center">
        <b>{props.text}</b>
      </h6>
      <div className="tw-flex tw-justify-center">
        <div className="card-input" tabIndex={0} onClick={() => setShowMove(true)} onBlur={() => setShowMove(false)}>
          <div className="card-select">
            <Card
              value={findType(currentMove?.name, currentMove?.moveType)}
              name={splitAndCapitalize(currentMove?.name, '_', ' ')}
              moveType={currentMove?.moveType}
            />
          </div>
          {showMove && (
            <div className="result-type result-move tw-w-selection-panel">
              <ul>
                {resultMove && (
                  <Fragment>
                    {resultMove
                      .filter((value) => props.isSelectDefault || !isEqual(value.name, currentMove?.name))
                      .map((value, index) => (
                        <Fragment key={index}>
                          {!props.type && index === 0 && (
                            <li className="card-header">
                              <b>Fast Moves</b>
                            </li>
                          )}
                          {!props.type && index === countFM && (
                            <li className="card-header">
                              <b>Charged Moves</b>
                            </li>
                          )}
                          {!props.type && props.includeMaxMoves && index === countFM + countCM && (
                            <li className="card-header">
                              <b>Max Moves</b>
                            </li>
                          )}
                          <li
                            className={combineClasses(
                              'tw-container card-pokemon tw-flex tw-items-center',
                              props.isHighlight && isEqual(currentMove?.name, value.name) ? 'bg-card-highlight' : ''
                            )}
                            onMouseDown={() => changeMove(value)}
                          >
                            <Card
                              value={findType(value.name, value.moveType)}
                              name={splitAndCapitalize(value.name, '_', ' ')}
                              moveType={value.moveType}
                            />
                          </li>
                        </Fragment>
                      ))}
                  </Fragment>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </Fragment>
  );
};

export default SelectCustomMove;
