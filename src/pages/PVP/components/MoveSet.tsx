import React, { Fragment, useEffect, useState } from 'react';
import { MoveSetComponent } from '../models/component.model';

import CircleIcon from '@mui/icons-material/Circle';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import BakeryDiningIcon from '@mui/icons-material/BakeryDining';
import EnergySavingsLeafIcon from '@mui/icons-material/EnergySavingsLeaf';
import StairsIcon from '@mui/icons-material/Stairs';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import BoltIcon from '@mui/icons-material/Bolt';
import BrokenImageIcon from '@mui/icons-material/BrokenImage';
import SpokeIcon from '@mui/icons-material/Spoke';
import KeyboardDoubleArrowDownIcon from '@mui/icons-material/KeyboardDoubleArrowDown';
import PersonIcon from '@mui/icons-material/Person';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';

import { combineClasses, isInclude, isNotEmpty, toNumber } from '../../../utils/extensions/extension';
import { getMoveType, replaceTempMovePvpName, splitAndCapitalize } from '../../../utils/helpers/utils';
import { ArcheType } from '../enums/arche-type.enum';
import { MoveType } from '../../../enums/type.enum';
import { PokemonRankingMove } from '../../../core/models/pvp.model';
import { IMoveSet, MoveSetModel } from '../models/move-set.model';
import { LinkToTop } from '../../../components/Link/LinkToTop';
import IconType from '../../../components/Sprites/Icon/Type/Type';
import useCombats from '../../../composables/useCombats';
import Tooltips from '../../../components/Commons/Tooltips/Tooltips';

const MoveSet = (props: MoveSetComponent) => {
  const { findMoveByName } = useCombats();
  const [fastMoves, setFastMoves] = useState<IMoveSet[]>();
  const [chargedMoves, setChargedMoves] = useState<IMoveSet[]>();

  const findArchetype = (archetype: ArcheType) => {
    return Object.values(ArcheType).map((value, index) => (
      <Fragment key={index}>
        {isInclude(archetype, value) && !(isInclude(archetype, ArcheType.SelfDebuff) && value === ArcheType.Debuff) && (
          <div className="filter-shadow" title={value} key={index}>
            {value === ArcheType.General && <CircleIcon />}
            {value === ArcheType.Nuke && <RocketLaunchIcon className="tw-text-archetype-nuke" />}
            {value === ArcheType.SpamBait && <BakeryDiningIcon className="tw-text-archetype-spam-bait" />}
            {value === ArcheType.HighEnergy && <EnergySavingsLeafIcon className="tw-text-archetype-high-energy" />}
            {value === ArcheType.LowQuality && <StairsIcon className="tw-text-lightgray" />}
            {value === ArcheType.Debuff && <ArrowDownwardIcon className="tw-text-archetype-debuff" />}
            {value === ArcheType.Boost && <ArrowUpwardIcon className="tw-text-archetype-boost" />}
            {value === ArcheType.FastCharge && <BoltIcon className="tw-text-archetype-fast-charge" />}
            {value === ArcheType.HeavyDamage && <BrokenImageIcon className="tw-text-archetype-heavy-damage" />}
            {value === ArcheType.Multipurpose && <SpokeIcon className="tw-text-archetype-multipurpose" />}
            {value === ArcheType.SelfDebuff && (
              <div className="tw-relative">
                <PersonIcon className="tw-text-black" />
                <KeyboardDoubleArrowDownIcon
                  fontSize="small"
                  className="tw-absolute tw-bottom-0 tw-left-1/2 tw-text-accent-red"
                />
              </div>
            )}
          </div>
        )}
      </Fragment>
    ));
  };

  const moveOverlay = () => (
    <Tooltips
      hideBackground
      arrow
      colorArrow="var(--custom-pop-over)"
      slotProps={{
        popper: {
          modifiers: [
            {
              name: 'offset',
              options: {
                offset: [0, -8],
              },
            },
          ],
        },
      }}
      title={
        <div className="popover-info">
          <span className="info-evo">
            <span className="tw-block caption">
              - <CircleIcon className="filter-shadow tw-text-white" /> {ArcheType.General}
            </span>
            <span className="tw-block caption">
              - <RocketLaunchIcon className="filter-shadow tw-text-archetype-nuke" /> {ArcheType.Nuke}
            </span>
            <span className="tw-block caption">
              - <BakeryDiningIcon className="filter-shadow tw-text-archetype-spam-bait" /> {ArcheType.SpamBait}
            </span>
            <span className="tw-block caption">
              - <EnergySavingsLeafIcon className="filter-shadow tw-text-archetype-high-energy" /> {ArcheType.HighEnergy}
            </span>
            <span className="tw-block caption">
              - <StairsIcon className="filter-shadow tw-text-lightgray" /> {ArcheType.LowQuality}
            </span>
            <span className="tw-block caption">
              - <ArrowDownwardIcon className="filter-shadow tw-text-archetype-debuff" /> {ArcheType.Debuff}
            </span>
            <span className="tw-block caption">
              - <ArrowUpwardIcon className="filter-shadow tw-text-archetype-boost" /> {ArcheType.Boost}
            </span>
            <span className="tw-block caption">
              - <BoltIcon className="filter-shadow tw-text-archetype-fast-charge" /> {ArcheType.FastCharge}
            </span>
            <span className="tw-block caption">
              - <BrokenImageIcon className="filter-shadow tw-text-archetype-heavy-damage" /> {ArcheType.HeavyDamage}
            </span>
            <span className="tw-block caption">
              - <SpokeIcon className="filter-shadow tw-text-archetype-multipurpose" /> {ArcheType.Multipurpose}
            </span>
            <span className="tw-block caption">
              {'- '}
              <span className="tw-relative filter-shadow tw-mr-1">
                <PersonIcon className="tw-text-black" />
                <KeyboardDoubleArrowDownIcon
                  fontSize="small"
                  className="tw-absolute tw-bottom-0 tw-left-1/2 tw-text-accent-red"
                />
              </span>
              {` ${ArcheType.SelfDebuff}`}
            </span>
          </span>
        </div>
      }
    >
      <span className="tooltips-info">
        <InfoOutlinedIcon color="primary" />
      </span>
    </Tooltips>
  );

  const renderMove = (move: IMoveSet) => (
    <LinkToTop
      to={`/move/${move?.id}`}
      className={combineClasses(
        move?.type?.toLowerCase(),
        'filter-shadow-hover tw-text-white type-rank-item tw-flex tw-items-center tw-justify-between'
      )}
    >
      <div className="tw-flex tw-gap-x-2">
        <IconType width={24} height={24} alt="Pokémon GO Type Logo" type={move?.type} isBorder />
        <span className="filter-shadow">
          {splitAndCapitalize(move.name, '_', ' ')}{' '}
          {move.moveType !== MoveType.None && <b className="filter-shadow">*</b>}
        </span>
      </div>
      <div className="tw-flex tw-items-center tw-gap-x-2">
        {move?.archetype && findArchetype(move.archetype)}
        <span className="ranking-score score-ic tw-text-black filter-shadow">{move.uses}</span>
      </div>
    </LinkToTop>
  );

  const setMoves = (moves: PokemonRankingMove[] | undefined) => {
    return moves
      ?.map((move) => ({ ...move, moveId: replaceTempMovePvpName(move.moveId), uses: move.uses ?? 0 }))
      .sort((a, b) => toNumber(b.uses) - toNumber(a.uses))
      .map((move) => {
        const combat = findMoveByName(move.moveId);
        if (combat) {
          return MoveSetModel.create({
            ...combat,
            moveType: getMoveType(props.pokemon, move.moveId),
            uses: toNumber(move.uses),
          });
        }
        return new MoveSetModel();
      })
      .filter((move) => move.id > 0);
  };

  useEffect(() => {
    setFastMoves(undefined);
    setChargedMoves(undefined);
  }, [props.pokemon?.num]);

  useEffect(() => {
    if (!isNotEmpty(fastMoves) && isNotEmpty(props.moves?.fastMoves)) {
      setFastMoves(setMoves(props.moves?.fastMoves));
    }
    if (!isNotEmpty(chargedMoves) && isNotEmpty(props.moves?.chargedMoves)) {
      setChargedMoves(setMoves(props.moves?.chargedMoves));
    }
  }, [fastMoves, chargedMoves, props.moves?.fastMoves, props.moves?.chargedMoves]);

  return (
    <div className="row !tw-m-0">
      <div className="xl:tw-w-1/2 moves-title-container !tw-p-0">
        <div className="moves-title tw-flex tw-items-center tw-justify-center tw-gap-2">
          <span>Fast Moves</span>
          {moveOverlay()}
        </div>
        <div className="type-rank-list">
          {fastMoves?.map((value, index) => (
            <Fragment key={index}>{renderMove(value)}</Fragment>
          ))}
        </div>
      </div>
      <div className="xl:tw-w-1/2 moves-title-container !tw-p-0">
        <div className="moves-title tw-flex tw-items-center tw-justify-center tw-gap-2">
          <span>Charged Moves</span>
          {moveOverlay()}
        </div>
        <div className="type-rank-list">
          {chargedMoves?.map((value, index) => (
            <Fragment key={index}>{renderMove(value)}</Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MoveSet;
