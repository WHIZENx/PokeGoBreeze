import { maxPokemonLevel } from '../../utils/helpers/options-context.helpers';
import LabelBadge from '../Commons/Badges/LabelBadge';

const PokemonLevel = ({ level }: { level: number }) =>
  level > maxPokemonLevel() ? (
    <span className="tw-inline-flex tw-min-w-0 tw-flex-wrap tw-items-center tw-gap-x-1 tw-gap-y-0.5">
      <span>{level}</span>
      <LabelBadge tone="info">Best Buddy</LabelBadge>
    </span>
  ) : (
    <>{level}</>
  );

export default PokemonLevel;
