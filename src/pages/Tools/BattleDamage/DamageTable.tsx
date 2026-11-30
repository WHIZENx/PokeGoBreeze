import LabelBadge from '../../../components/Commons/Badges/LabelBadge';
import React, { Fragment } from 'react';
import DoneIcon from '@mui/icons-material/Done';
import CloseIcon from '@mui/icons-material/Close';

import ATK_LOGO from '../../../assets/attack.png';
import HP_LOGO from '../../../assets/hp.png';
import APIService from '../../../services/api.service';

import { capitalize, getKeyWithData, splitAndCapitalize } from '../../../utils/utils';
import { formatPokemonDisplayName } from '../../../utils/pokemon-display-name';
import { IDamageTableComponent } from '../../models/page.model';
import { LabelDamage } from '../../../core/models/damage.model';
import { combineClasses, getValueOrDefault, toFloat, toFloatWithPadding, toNumber } from '../../../utils/extension';
import { PokemonType, TypeMove } from '../../../enums/type.enum';
import { EffectiveType } from '../../../components/Effective/enums/type-effective.enum';
import { getThrowCharge } from '../../../utils/helpers/options-context.helpers';

const DamageTable = (props: IDamageTableComponent) => {
  const movePower =
    props.result.movePower ??
    (props.result.battleState?.isTrainer ? props.result.move?.pvpPower : props.result.move?.pvePower);

  const setLabelDamage = (amount: EffectiveType) =>
    LabelDamage.create({
      label: toFloat(amount, 3),
      style: getValueOrDefault(
        String,
        splitAndCapitalize(getKeyWithData(EffectiveType, amount), /(?=[A-Z])/, '-').toLowerCase()
      ),
    });

  const getLabelDamage = (valueEffective: number) => {
    if (valueEffective >= EffectiveType.VeryWeakness) {
      return setLabelDamage(EffectiveType.VeryWeakness);
    } else if (valueEffective >= EffectiveType.Weakness) {
      return setLabelDamage(EffectiveType.Weakness);
    } else if (valueEffective >= EffectiveType.Neutral) {
      return setLabelDamage(EffectiveType.Neutral);
    } else if (valueEffective >= EffectiveType.Resistance) {
      return setLabelDamage(EffectiveType.Resistance);
    } else if (valueEffective >= EffectiveType.VeryResistance) {
      return setLabelDamage(EffectiveType.VeryResistance);
    } else if (valueEffective >= EffectiveType.SuperResistance) {
      return setLabelDamage(EffectiveType.SuperResistance);
    }
    return new LabelDamage();
  };

  return (
    <div className="tw-container">
      <div className="tw-flex tw-justify-center">
        <table className="table-info table-result tw-w-full">
          <thead />
          <tbody>
            <tr className="tw-text-center">
              <td className="table-sub-header" colSpan={2}>
                Battle Result
              </td>
            </tr>
            <tr>
              <td>Attacker</td>
              <td>
                {props.result.objPoke ? (
                  <Fragment>
                    {props.result.type === PokemonType.Buddy && (
                      <img height={20} className="tw-mr-2" alt="Image Buddy" src={APIService.getPokeBuddy()} />
                    )}
                    {`${formatPokemonDisplayName(props.result.currPoke?.form?.name)} `}
                    {props.result.type === PokemonType.Shadow && (
                      <img
                        height={20}
                        className="tw-ml-1 tw-mr-2"
                        alt="Image Shadow"
                        src={APIService.getPokeShadow()}
                      />
                    )}
                    {props.result.type === PokemonType.Purified && (
                      <img
                        height={20}
                        className="tw-ml-1 tw-mr-2"
                        alt="Image Purified"
                        src={APIService.getPokePurified()}
                      />
                    )}
                    <span className="tw-inline-block caption">(LV. {props.result.currLevel})</span>
                  </Fragment>
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr>
              <td>Target</td>
              <td>
                {props.result.objPoke ? (
                  <Fragment>
                    {props.result.typeObj === PokemonType.Buddy && (
                      <img height={20} className="tw-mr-2" alt="Image Buddy" src={APIService.getPokeBuddy()} />
                    )}
                    {`${formatPokemonDisplayName(props.result.objPoke.form?.name)} `}
                    {props.result.typeObj === PokemonType.Shadow && (
                      <img
                        height={20}
                        className="tw-ml-1 tw-mr-2"
                        alt="Image Shadow"
                        src={APIService.getPokeShadow()}
                      />
                    )}
                    {props.result.typeObj === PokemonType.Purified && (
                      <img
                        height={20}
                        className="tw-ml-1 tw-mr-2"
                        alt="Image Purified"
                        src={APIService.getPokePurified()}
                      />
                    )}
                    <span className="tw-inline-block caption">(LV. {props.result.objLevel})</span>
                  </Fragment>
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr>
              <td>Move name</td>
              <td>{splitAndCapitalize(props.result.move?.name, '_', ' ', '-')}</td>
            </tr>
            <tr>
              <td>Move damage</td>
              <td>{props.result.move ? movePower : '-'}</td>
            </tr>
            {props.result.maxMoveLevel && (
              <tr>
                <td>Max Move Level</td>
                <td>{props.result.maxMoveLevel}</td>
              </tr>
            )}
            <tr>
              <td>Stab</td>
              <td>
                {props.result.battleState ? (
                  props.result.battleState.isStab ? (
                    <DoneIcon color="success" />
                  ) : (
                    <CloseIcon color="error" />
                  )
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr>
              <td>Weather Boosts</td>
              <td>
                {props.result.battleState ? (
                  props.result.battleState.isWb ? (
                    <DoneIcon color="success" />
                  ) : (
                    <CloseIcon color="error" />
                  )
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr>
              <td>Dodge</td>
              <td>
                {props.result.battleState ? (
                  props.result.battleState.isDodge ? (
                    <DoneIcon color="success" />
                  ) : (
                    <CloseIcon color="error" />
                  )
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr>
              <td>Battle with Trainer</td>
              <td>
                {props.result.battleState ? (
                  props.result.battleState.isTrainer ? (
                    <DoneIcon color="success" />
                  ) : (
                    <CloseIcon color="error" />
                  )
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr>
              <td>Pokémon Friendship level</td>
              <td>{props.result.battleState ? props.result.battleState.friendshipLevel : '-'}</td>
            </tr>
            <tr>
              <td>Charge ability</td>
              <td>
                {props.result.battleState?.isTrainer && props.result.move?.typeMove === TypeMove.Charged
                  ? capitalize(Object.keys(getThrowCharge()).at(toNumber(props.result.battleState.throwLevel)))
                  : '-'}
              </td>
            </tr>
            <tr>
              <td>Damage Effective</td>
              <td>
                {props.result.battleState ? (
                  <span className={combineClasses(`eff-${getLabelDamage(props.result.battleState.effective).style}`)}>
                    {`x${getLabelDamage(props.result.battleState.effective).label}`}
                  </span>
                ) : (
                  '-'
                )}
              </td>
            </tr>
            <tr>
              <td>
                <div className="tw-flex tw-items-center tw-gap-2">
                  <img className="tw-mr-2" alt="Image League" width={20} height={20} src={ATK_LOGO} />
                  <span>Damage Taken</span>
                </div>
              </td>
              <td>{props.result.damage ? <b>{props.result.damage}</b> : '-'}</td>
            </tr>
            <tr>
              <td>Target HP Damage</td>
              <td>
                {props.result.damage && props.result.hp
                  ? `${toFloatWithPadding((props.result.damage * 100) / props.result.hp, 2)}%`
                  : '-'}
              </td>
            </tr>
            <tr>
              <td>
                <div className="tw-flex tw-items-center tw-gap-2">
                  <img className="tw-mr-2" alt="Image League" width={20} height={20} src={HP_LOGO} />
                  <span>HP Object remaining</span>
                </div>
              </td>
              <td>
                {props.result.hp ? (
                  <b>
                    {Math.max(0, props.result.hp - toNumber(props.result.damage))}
                    {props.result.hp - toNumber(props.result.damage) > 0 ? (
                      <LabelBadge tone="success" className="tw-ml-1">
                        Alive
                      </LabelBadge>
                    ) : (
                      <LabelBadge tone="error" className="tw-ml-1">
                        Dead
                      </LabelBadge>
                    )}
                  </b>
                ) : (
                  '-'
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DamageTable;
