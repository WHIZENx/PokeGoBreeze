import LabelBadge from '../../Badges/LabelBadge';
import React, { type CSSProperties } from 'react';
import { splitAndCapitalize } from '../../../../utils/helpers/utils';
import { genRoman } from '../../../../utils/helpers/compute';
import { IPokemonTableComponent } from '../../models/component.model';
import { combineClasses, isNumber, isUndefined, toNumber } from '../../../../utils/extensions/extension';
import { Skeleton } from '@mui/material';
import './PokemonTable.scss';
import { formatPokemonDisplayName } from '../../../../utils/pokemon/pokemon-display-name';

const bodyMeasurementFormatter = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 2,
});

const formatBodyMeasurement = (value: number, unit: 'kg' | 'm') => `${bodyMeasurementFormatter.format(value)} ${unit}`;
const bodyMeasurementClass =
  'tw-flex tw-h-full tw-items-center tw-gap-1.5 tw-whitespace-nowrap tw-px-1.5 tw-py-1.25 sm:tw-gap-2 sm:tw-px-3';

export interface PokemonTableLayout {
  width: number;
  labelWidth: number;
}

const PokemonTable = ({ loadingLayout, ...props }: IPokemonTableComponent & { loadingLayout?: PokemonTableLayout }) => {
  const loadingStyle: (CSSProperties & { '--pokemon-table-loading-label-width': string }) | undefined = loadingLayout
    ? {
        width: loadingLayout.width,
        '--pokemon-table-loading-label-width': `${loadingLayout.labelWidth}px`,
      }
    : undefined;

  const reload = (element: JSX.Element, hasValue = false, widthClass = '!tw-w-24') => {
    if (props.isLoadedForms || hasValue) {
      return element;
    }
    return (
      <Skeleton variant="rounded" animation="wave" className={combineClasses('!tw-h-4 tw-max-w-full', widthClass)} />
    );
  };

  const renderPokemonId = () => (
    <h5 className="tw-flex">
      <b>#{props.id}</b>
    </h5>
  );

  return (
    <table
      data-testid="pokemon-info-table"
      aria-busy={!props.isLoadedForms}
      data-body-weight-kg={props.weightKg ?? ''}
      data-body-height-m={props.heightM ?? ''}
      style={loadingStyle}
      className={combineClasses('table-info table-desc tw-w-full', props.className)}
    >
      <thead />
      <tbody>
        <tr>
          <td>
            <h5 className="tw-flex">ID</h5>
          </td>
          <td colSpan={2}>{reload(renderPokemonId(), toNumber(props.id) > 0)}</td>
        </tr>
        <tr>
          <td>
            <h5 className="tw-flex">Name</h5>
          </td>
          <td colSpan={2}>
            {reload(
              <h5 className="tw-flex">
                <b>{formatPokemonDisplayName(props.formName)}</b>
              </h5>,
              Boolean(props.formName)
            )}
          </td>
        </tr>
        <tr>
          <td>
            <h5 className="tw-flex">Generation</h5>
          </td>
          <td colSpan={2}>
            {reload(
              <h5 className="tw-flex tw-items-center tw-gap-1">
                {isUndefined(props.gen) || !isNumber(props.gen) ? (
                  <></>
                ) : props.gen === 0 ? (
                  <b>Unknown</b>
                ) : (
                  <>
                    <b>{genRoman(props.gen)}</b> <LabelBadge>Gen {toNumber(props.gen)}</LabelBadge>
                  </>
                )}
              </h5>,
              !isUndefined(props.gen) && isNumber(props.gen)
            )}
          </td>
        </tr>
        <tr>
          <td>
            <h5 className="tw-flex">Region</h5>
          </td>
          <td colSpan={2}>
            {reload(<h5 className="tw-flex">{splitAndCapitalize(props.region, '-', ' ')}</h5>, Boolean(props.region))}
          </td>
        </tr>
        <tr>
          <td>
            <h5 className="tw-flex">Version</h5>
          </td>
          <td colSpan={2}>
            {reload(
              <h5 className="tw-flex">
                {splitAndCapitalize(props.version, '-', ' ').replace(/GO$/i, 'GO').replace(/X y$/i, 'X-Y')}
              </h5>,
              Boolean(props.version)
            )}
          </td>
        </tr>
        <tr>
          <td>
            <h5 className="tw-flex">Body</h5>
          </td>
          <td colSpan={2} className="!tw-p-0">
            <div className="tw-grid tw-grid-cols-[max-content_max-content]">
              <div
                className={combineClasses(
                  bodyMeasurementClass,
                  'first-extra-col tw-w-pokemon-weight-compact sm:tw-w-pokemon-weight'
                )}
              >
                <h6 className="max-sm:tw-text-body2">Weight:</h6>
                <div className="tw-min-w-0 tw-tabular-nums">
                  {reload(
                    <h6
                      className="max-sm:tw-text-body2"
                      title={props.weightFromPokeApi ? 'Weight from PokéAPI' : undefined}
                    >
                      {props.weightKg === null
                        ? 'Unknown'
                        : !isUndefined(props.weightKg) && formatBodyMeasurement(props.weightKg, 'kg')}
                    </h6>,
                    !isUndefined(props.weightKg),
                    '!tw-w-12 max-xs:!tw-w-10 sm:!tw-w-14'
                  )}
                </div>
              </div>
              <div
                className={combineClasses(bodyMeasurementClass, 'tw-w-pokemon-height-compact sm:tw-w-pokemon-height')}
              >
                <h6 className="max-sm:tw-text-body2">Height:</h6>
                <div className="tw-min-w-0 tw-tabular-nums">
                  {reload(
                    <h6
                      className="max-sm:tw-text-body2"
                      title={props.heightFromPokeApi ? 'Height from PokéAPI' : undefined}
                    >
                      {props.heightM === null
                        ? 'Unknown'
                        : !isUndefined(props.heightM) && formatBodyMeasurement(props.heightM, 'm')}
                    </h6>,
                    !isUndefined(props.heightM),
                    '!tw-w-9 max-xs:!tw-w-8 sm:!tw-w-10'
                  )}
                </div>
              </div>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  );
};

export default PokemonTable;
