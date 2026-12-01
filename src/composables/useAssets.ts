import useDataStore from './useDataStore';
import { FormType } from '../utils/enums/compute.enum';
import { IncludeMode } from '../utils/enums/string.enum';
import { formNormal, formMega } from '../utils/helpers/options-context.helpers';
import { isInclude, isNotEmpty } from '../utils/extensions/extension';
import { useCallback } from 'react';
import { convertPokemonAPIDataFormName } from '../utils/helpers/utils';
import { PokemonType } from '../enums/type.enum';
import { selectAnimationForm } from '../utils/assets/pokemon-animation-assets';
import { selectAssetForm } from '../utils/assets/pokemon-go-asset-form';

export const useAssets = () => {
  const { assetsData } = useDataStore();

  const findAssetsById = useCallback(
    (id: number | undefined) => {
      return assetsData.find((asset) => asset.id === id);
    },
    [assetsData]
  );

  const queryAssetForm = useCallback(
    (id: number | undefined, formName = formNormal()) => {
      const pokemonAssets = findAssetsById(id);
      if (!pokemonAssets) {
        return;
      }
      formName = formName.replaceAll('-', '_');
      const asset = selectAssetForm(pokemonAssets.image, formName, pokemonAssets.name);
      if (asset) {
        return asset;
      } else if (
        isNotEmpty(pokemonAssets.image) &&
        !isInclude(formName, formMega(), IncludeMode.IncludeIgnoreCaseSensitive)
      ) {
        const formOrigin = selectAssetForm(pokemonAssets.image, formNormal(), pokemonAssets.name);
        if (!formOrigin) {
          return;
        }
        return formOrigin;
      }
      return;
    },
    [findAssetsById]
  );

  const queryExactAssetForm = useCallback(
    (id: number | undefined, formName = formNormal()) => {
      const pokemonAssets = findAssetsById(id);
      if (!pokemonAssets) {
        return;
      }
      return selectAssetForm(pokemonAssets.image, formName, pokemonAssets.name, id);
    },
    [findAssetsById]
  );

  const findAssetForm = useCallback(
    (id: number | undefined, formName = formNormal(), formType = FormType.Default) => {
      const form = queryAssetForm(id, formName);
      if (form) {
        switch (formType) {
          case FormType.Shiny:
            return form.shiny;
          case FormType.Default:
          default:
            return form.default;
        }
      }
      return;
    },
    [queryAssetForm]
  );

  const findExactAssetForm = useCallback(
    (id: number | undefined, formName = formNormal(), formType = FormType.Default) => {
      const form = queryExactAssetForm(id, formName);
      if (!form) {
        return;
      }
      return formType === FormType.Shiny ? form.shiny : form.default;
    },
    [queryExactAssetForm]
  );

  const findAnimationForm = useCallback(
    (id: number | undefined, formName = formNormal(), pokemonType = PokemonType.Normal) => {
      const pokemonAssets = findAssetsById(id);
      if (!pokemonAssets?.animation) {
        return;
      }
      return selectAnimationForm(pokemonAssets.animation, formName, pokemonType);
    },
    [findAssetsById]
  );

  const getAssetNameById = useCallback(
    (
      id: number | undefined,
      name: string | undefined | null,
      formName: string | undefined | null,
      formType = FormType.Default
    ) => {
      const formAsset = convertPokemonAPIDataFormName(formName, name);
      return findAssetForm(id, formAsset, formType);
    },
    [findAssetForm]
  );

  return {
    findAssetsById,
    findAssetForm,
    findExactAssetForm,
    findAnimationForm,
    queryAssetForm,
    getAssetNameById,
  };
};

export default useAssets;
