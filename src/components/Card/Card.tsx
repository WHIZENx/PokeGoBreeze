import React, { Fragment, useEffect, useState } from 'react';
import { ICardTypeComponent } from '../models/component.model';
import { CardType, MoveType } from '../../enums/type.enum';
import { combineClasses, getValueOrDefault } from '../../utils/extensions/extension';
import { getKeyWithData, getWeatherDisplayName, splitAndCapitalize } from '../../utils/helpers/utils';
import IconType from '../Sprites/Icon/Type/Type';
import APIService from '../../services/api/api.service';
import useCombats from '../../composables/useCombats';
import { ICombat } from '../../core/models/combat.model';

const Card = (props: ICardTypeComponent) => {
  const { findMoveByName } = useCombats();

  const [move, setMove] = useState<ICombat>();

  useEffect(() => {
    if (props.value && props.cardType === CardType.Move) {
      const move = findMoveByName(props.value);
      setMove(move);
    }
  }, [findMoveByName, props.value, props.cardType]);

  const renderWeather = () => (
    <img height={64} alt="Pokémon GO Weather Logo" className="tw-mr-2" src={APIService.getWeatherSprite(props.value)} />
  );

  return (
    <Fragment>
      {props.value ? (
        <div
          className={combineClasses(
            'tw-flex tw-items-center tw-w-full tw-h-full tw-overflow-x-hidden tw-text-nowrap',
            props.cardType === CardType.Move ? 'tw-p-1' : ''
          )}
        >
          {props.cardType === CardType.Weather ? (
            renderWeather()
          ) : (
            <IconType
              width={64}
              height={64}
              alt="Pokémon GO Type Logo"
              className="tw-mr-2"
              type={props.cardType === CardType.Move ? move?.type : props.value}
            />
          )}
          <span className={props.cardType === CardType.Move ? 'tw-mr-1' : ''}>
            <b>{`${splitAndCapitalize(
              getValueOrDefault(
                String,
                props.cardType === CardType.Move ? move?.name : props.name,
                props.cardType === CardType.Weather ? getWeatherDisplayName(props.value) : props.value
              ),
              '_',
              ' '
            )} `}</b>
          </span>
          <span className={props.cardType === CardType.Move ? 'tw-flex' : ''}>
            {move && props.moveType !== MoveType.None && (
              <span
                className={combineClasses(
                  'type-icon-small ic',
                  `${getKeyWithData(MoveType, props.moveType)?.toLowerCase()}-ic`
                )}
              >
                {getKeyWithData(MoveType, props.moveType)}
              </span>
            )}
          </span>
        </div>
      ) : (
        <div className="tw-flex tw-justify-center tw-items-center tw-w-full tw-h-16">
          {!props.isHideDefaultTitle && <b>- Select -</b>}
        </div>
      )}
    </Fragment>
  );
};

export default Card;
