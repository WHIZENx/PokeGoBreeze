import type { IImage } from '../../core/models/asset.model';
import { GenderType } from '../../core/enums/asset.enum';
import { normalizePokemonFormIdentity } from '../pokemon/pokemon-form-identity';

const genderRank = (gender: GenderType | undefined) =>
  gender === GenderType.Male ? 0 : gender === GenderType.GenderLess ? 1 : 2;

const costumeRank = (path: string) => (path.includes('.c') ? 1 : 0);

export const getPokemonGoAssetPath = (path: string, configuredDirectory: string) => {
  if (!path.startsWith('/')) {
    return path;
  }
  const directory = configuredDirectory || (/^\/pm\d+(?:\.[^/.]+)*\.icon$/.test(path) ? 'Addressable Assets' : '');
  return `${directory}${path}`;
};

export const selectAssetForm = (images: IImage[], formName: string, assetName?: string, pokemonId?: number) => {
  const normalizedForm = formName.replaceAll('-', '_').toUpperCase();
  const acceptedForms = new Set([normalizedForm]);
  if (assetName?.toUpperCase() === 'UNOWN' && !normalizedForm.startsWith('UNOWN_')) {
    acceptedForms.add(`UNOWN_${normalizedForm}`);
  }
  if (assetName?.toUpperCase() === 'SPINDA' && normalizedForm === 'NORMAL') {
    acceptedForms.add('00');
  }
  const matchingImages = (matchesForm: (form: string) => boolean) =>
    images.filter(
      (image) =>
        matchesForm(String(image.form ?? '').toUpperCase()) &&
        ((image.default.endsWith('.icon') && !image.default.endsWith('.s.icon')) ||
          (image.default.startsWith('pokemon_icon_') && !image.default.endsWith('_shiny')))
    );
  const exact = matchingImages((form) => acceptedForms.has(form));
  const identity = pokemonId === undefined ? undefined : normalizePokemonFormIdentity(pokemonId, normalizedForm);
  const candidates =
    exact.length || pokemonId === undefined
      ? exact
      : matchingImages((form) => normalizePokemonFormIdentity(pokemonId, form) === identity);
  const selected = candidates.sort(
    (left, right) =>
      costumeRank(left.default) - costumeRank(right.default) || genderRank(left.gender) - genderRank(right.gender)
  )[0];
  if (!selected) {
    return;
  }
  const shiny =
    selected.shiny && (selected.shiny.endsWith('.s.icon') || selected.shiny.endsWith('_shiny'))
      ? selected.shiny
      : (images.find(
          (image) =>
            image.form === selected.form && image.gender === selected.gender && image.default.endsWith('.s.icon')
        )?.default ??
        images.find((image) => image.form === selected.form && image.default.endsWith('.s.icon'))?.default);
  return { ...selected, shiny };
};
