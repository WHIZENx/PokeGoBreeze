import { Combat, ICombat } from '../../../../../core/models/combat.model';
import { MoveType, PokemonType } from '../../../../../enums/type.enum';
import { getPokemonType } from '../../../../../utils/helpers/utils';

export interface ICounterModel {
  tableKey?: string;
  cMove: ICombat;
  dps: number;
  fMove: ICombat;
  pokemonForm: string | undefined;
  pokemonId: number;
  pokemonName: string;
  pokemonType?: PokemonType;
  ratio: number;
  releasedGO: boolean;
}

export class CounterModel implements ICounterModel {
  tableKey = '';
  cMove = new Combat();
  dps = 0;
  fMove = new Combat();
  pokemonForm: string | undefined;
  pokemonId = 0;
  pokemonName = '';
  pokemonType = PokemonType.Normal;
  ratio = 0;
  releasedGO = false;

  constructor({ ...props }: ICounterModel) {
    if (props.cMove.moveType === MoveType.Shadow) {
      props.pokemonType = PokemonType.Shadow;
    } else if (props.cMove.moveType === MoveType.Purified) {
      props.pokemonType = PokemonType.Purified;
    } else if (props.pokemonType === undefined || props.pokemonType === PokemonType.None) {
      props.pokemonType = getPokemonType(props.pokemonForm, false, false);
    }
    Object.assign(this, props);
    this.tableKey = [this.pokemonId, this.pokemonForm ?? '', this.pokemonType, this.fMove.id, this.cMove.id].join(':');
  }
}

interface IOptionFiltersCounter {
  showMegaPrimal: boolean;
  releasedGO: boolean;
  enableBest: boolean;
  isMatch: boolean;
  isSearchId: boolean;
}

export class OptionFiltersCounter implements IOptionFiltersCounter {
  showMegaPrimal = false;
  releasedGO = true;
  enableBest = false;
  isMatch = false;
  isSearchId = true;
}
