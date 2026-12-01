import React from 'react';
import APIService from '../../../services/api/api.service';
import { splitAndCapitalize } from '../../../utils/helpers/utils';
import './TypeBar.scss';
import { ITypeBarComponent } from '../../models/component.model';
import { combineClasses } from '../../../utils/extensions/extension';

const TypeBar = (props: ITypeBarComponent) => {
  return (
    <div className={combineClasses('tw-flex tw-items-center border-type', props.type?.toLowerCase())}>
      <span className="tw-w-9">
        <img
          className="sprite-type tw-p-1 tw-bg-black"
          alt="Pokémon GO Type Logo"
          src={APIService.getTypeHqSprite(props.type)}
        />
      </span>
      <h3 className="!tw-text-white">{splitAndCapitalize(props.type?.toLowerCase(), '_', ' ')}</h3>
    </div>
  );
};

export default TypeBar;
