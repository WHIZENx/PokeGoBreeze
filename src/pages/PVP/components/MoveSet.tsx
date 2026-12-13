import React, { Fragment, useEffect, useState } from 'react';
import { MoveSetComponent } from '../models/component.model';

import RadioButtonUncheckedIcon from '@mui/icons-material/RadioButtonUnchecked';
import RocketLaunchIcon from '@mui/icons-material/RocketLaunch';
import RepeatIcon from '@mui/icons-material/Repeat';
import BatteryFullOutlinedIcon from '@mui/icons-material/BatteryFullOutlined';
import ThumbDownAltOutlinedIcon from '@mui/icons-material/ThumbDownAltOutlined';
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import BoltIcon from '@mui/icons-material/Bolt';
import SportsMmaIcon from '@mui/icons-material/SportsMma';
import SpokeIcon from '@mui/icons-material/Spoke';
import KeyboardDoubleArrowDownIcon from '@mui/icons-material/KeyboardDoubleArrowDown';
import PersonIcon from '@mui/icons-material/Person';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import type { SvgIconComponent } from '@mui/icons-material';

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

type IconArchetype = Exclude<ArcheType, ArcheType.DebuffSpamBait>;

const archetypeIcons: Record<IconArchetype, { Icon: SvgIconComponent; className?: string } | null> = {
  [ArcheType.General]: { Icon: RadioButtonUncheckedIcon },
  [ArcheType.Nuke]: { Icon: RocketLaunchIcon },
  [ArcheType.SpamBait]: { Icon: RepeatIcon, className: 'tw-text-archetype-spam-bait' },
  [ArcheType.HighEnergy]: { Icon: BatteryFullOutlinedIcon, className: 'tw-text-archetype-high-energy' },
  [ArcheType.LowQuality]: { Icon: ThumbDownAltOutlinedIcon },
  [ArcheType.Debuff]: { Icon: ArrowDownwardIcon, className: 'tw-text-archetype-debuff' },
  [ArcheType.Boost]: { Icon: ArrowUpwardIcon, className: 'tw-text-archetype-boost' },
  [ArcheType.FastCharge]: { Icon: BoltIcon, className: 'tw-text-archetype-fast-charge' },
  [ArcheType.HeavyDamage]: { Icon: SportsMmaIcon, className: 'tw-text-archetype-heavy-damage' },
  [ArcheType.Multipurpose]: { Icon: SpokeIcon, className: 'tw-text-archetype-multipurpose' },
  [ArcheType.SelfDebuff]: null,
};

const legendArchetypes = Object.keys(archetypeIcons) as IconArchetype[];

function MoveArchetypeIcon({ archetype }: { archetype: IconArchetype }) {
  const icon = archetypeIcons[archetype];
  return (
    <span className="filter-shadow tw-inline-flex tw-shrink-0 tw-items-center tw-align-middle">
      {icon ? (
        <icon.Icon className={icon.className} />
      ) : (
        <>
          <PersonIcon fontSize="small" />
          <KeyboardDoubleArrowDownIcon fontSize="small" className="-tw-ml-1 tw-text-archetype-debuff" />
        </>
      )}
    </span>
  );
}

const MoveSet = (props: MoveSetComponent) => {
  const { findMoveByName } = useCombats();
  const [fastMoves, setFastMoves] = useState<IMoveSet[]>();
  const [chargedMoves, setChargedMoves] = useState<IMoveSet[]>();

  const findArchetype = (archetype: ArcheType) =>
    Object.values(ArcheType).map((value) => {
      if (
        value === ArcheType.DebuffSpamBait ||
        !isInclude(archetype, value) ||
        (value === ArcheType.Debuff && isInclude(archetype, ArcheType.SelfDebuff))
      ) {
        return null;
      }
      return (
        <span key={value} title={value}>
          <MoveArchetypeIcon archetype={value} />
        </span>
      );
    });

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
            {
              name: 'preventOverflow',
              options: { altAxis: true },
            },
          ],
        },
      }}
      title={
        <div className="popover-info tw-max-h-overlay tw-overflow-y-auto">
          <span className="info-evo">
            {legendArchetypes.map((archetype) => (
              <span className="caption tw-flex tw-items-center tw-gap-1.5" key={archetype}>
                - <MoveArchetypeIcon archetype={archetype} /> {archetype}
              </span>
            ))}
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
