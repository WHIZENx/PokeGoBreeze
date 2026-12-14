import { getApiErrorMessage } from '../../services/api/api-error';
import { formatPokemonDisplayName } from '../../utils/pokemon/pokemon-display-name';
import React, {
  Fragment,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import './FormSelect.scss';
import '../Info/PokemonDetailLayout.scss';
import APIService from '../../services/api/api.service';
import type { PokemonBundle, PokemonGoFormCatalogEntry } from '../../core/models/API/pokemon-bundle.model';
import Tools from './Tools';

import {
  convertSexName,
  getItemSpritePath,
  getPokemonType,
  isSpecialFormType,
  TypeRadioGroup,
} from '../../utils/helpers/utils';
import TypeInfo from '../Sprites/Type/Type';
import NavigateBeforeIcon from '@mui/icons-material/NavigateBefore';
import NavigateNextIcon from '@mui/icons-material/NavigateNext';
import { FormControlLabel, Radio, Skeleton } from '@mui/material';
import { useDispatch } from 'react-redux';
import { PokemonSpecie, type IPokemonName } from '../../core/models/pokemon.model';
import {
  Form,
  IPokemonFormModify,
  PokemonFormModify,
  PokemonFormModifyModel,
  PokemonFormDetail,
  IPokemonFormDetail,
  PokemonSprite,
} from '../../core/models/API/form.model';
import { PokemonDetail } from '../../core/models/API/info.model';
import { IFormSelectComponent } from '../models/component.model';
import { PokemonType, TypeRaid } from '../../enums/type.enum';
import { SearchingActions } from '../../store/actions';
import { combineClasses, getValueOrDefault, isInclude, isNotEmpty, toNumber } from '../../utils/extensions/extension';
import { ItemName } from '../../pages/News/enums/item-type.enum';
import useSearch from '../../composables/useSearch';
import usePokemon from '../../composables/usePokemon';
import ButtonGroupForm, { FormOptionSkeletonRow } from '../Commons/Buttons/ButtonGroupForm';
import { IButtonGroupFormComponent } from '../Commons/models/component.model';
import { useSnackbar } from '../../contexts/snackbar.context';
import {
  isImagePreloaded,
  markImageAsPreloaded,
  preloadFirstAvailableImage,
  usePreloadedImage,
} from '../../utils/hooks/usePreloadedImage';
import { deduplicatePokemonFormSelections, pokemonGoFormIdentityKey } from '../../utils/pokemon/pokemon-form-identity';
import { useImageSourceSequence } from '../../utils/hooks/useImageSourceSequence';
import { isCanonicalSpeciesDefaultForm } from '../../utils/pokemon/pokemon-detail-form';
import { buildPokemonDetailProfileImagePresentation } from '../../utils/pokemon/pokemon-detail-profile-images';

interface PokemonSelectorDetailsProps {
  previous?: ReactNode;
  next?: ReactNode;
  profile?: ReactNode;
  types?: ReactNode;
  typeSkeletonCount?: number;
  name?: ReactNode;
  profileModifier?: string;
  isProfileLoading?: boolean;
  profileSkeletonTestId?: string;
  forms?: Pick<IButtonGroupFormComponent, 'isLoaded' | 'forms' | 'id' | 'defaultId' | 'changeForm'>;
}

export const PokemonSelectorDetails = ({
  previous,
  next,
  profile,
  types,
  typeSkeletonCount = 2,
  name,
  profileModifier = '',
  isProfileLoading = true,
  profileSkeletonTestId = 'tool-pokemon-profile-skeleton',
  forms,
}: PokemonSelectorDetailsProps) => (
  <div className="tw-mx-auto tw-w-form tw-max-w-full">
    <div className="tw-flex tw-items-start tw-justify-center">
      <div className="tw-h-16 tw-w-16 tw-min-w-14">{previous}</div>
      <span
        aria-busy={isProfileLoading}
        className={combineClasses(
          'tw-inline-flex tw-h-pokemon-profile tw-w-pokemon-profile tw-min-w-0 tw-items-center tw-justify-center pokemon-profile-aura',
          profileModifier ? `pokemon-profile-aura--${profileModifier}` : ''
        )}
        data-profile-modifier={profileModifier}
      >
        {profile ?? (
          <Skeleton
            variant="rounded"
            animation="wave"
            className="!tw-h-form-preview !tw-w-form-preview tw-max-w-full"
            data-skeleton-surface="pokemon-image"
            data-testid={profileSkeletonTestId}
          />
        )}
      </span>
      <div className="tw-h-16 tw-w-16 tw-min-w-14">{next}</div>
    </div>
    <div className="tw-mt-2 tw-h-16">
      {types ?? (
        <div className="tw-mt-2" aria-hidden="true" data-testid="tool-pokemon-types-skeleton">
          <div className="type-list tw-inline-flex tw-flex-wrap tw-items-center">
            {Array.from({ length: typeSkeletonCount }, (_, index) => (
              <div key={index}>
                <Skeleton variant="circular" animation="wave" className="!tw-h-9 !tw-w-9" />
                <span className="caption">
                  <Skeleton variant="text" animation="wave" className="tw-mx-auto !tw-w-9" />
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
    <h4>
      <b>{name ?? <Skeleton variant="text" animation="wave" className="tw-mx-auto !tw-w-40" />}</b>
    </h4>
    <ButtonGroupForm
      className="tw-my-1 tw-w-full"
      height={180}
      isLoaded={forms?.isLoaded ?? false}
      forms={forms?.forms ?? []}
      id={forms?.id}
      defaultId={forms?.defaultId}
      changeForm={(form) => forms?.changeForm(form)}
      loading={<FormOptionSkeletonRow />}
    />
  </div>
);

function PokemonNeighborButton({
  pokemon: { id, name },
  direction,
  onClick,
}: {
  pokemon: IPokemonName;
  direction: 'previous' | 'next';
  onClick: () => void;
}) {
  const isPrevious = direction === 'previous';
  const DirectionIcon = isPrevious ? NavigateBeforeIcon : NavigateNextIcon;
  const { source, advanceSource } = useImageSourceSequence([
    APIService.getPokeOfficialArtwork(id),
    APIService.getPokeFullSprite(id),
  ]);

  return (
    <button
      type="button"
      aria-label={`${isPrevious ? 'Previous' : 'Next'} Pokémon · #${id} ${formatPokemonDisplayName(name)}`}
      className="tw-group tw-flex tw-w-full tw-flex-col tw-items-center tw-gap-1 tw-rounded-control tw-border-0 tw-bg-transparent tw-p-0 tw-text-foreground-primary focus-visible:tw-outline focus-visible:tw-outline-2 focus-visible:tw-outline-primary"
      onClick={onClick}
    >
      <img
        key={source}
        className="tw-aspect-square tw-w-full tw-object-contain"
        alt=""
        src={source}
        onLoad={(event) => markImageAsPreloaded(event.currentTarget.currentSrc || event.currentTarget.src)}
        onError={advanceSource}
      />
      <span
        className={combineClasses(
          'tw-inline-flex tw-h-6 tw-w-14 tw-items-center tw-justify-center tw-gap-0.5 tw-whitespace-nowrap tw-rounded-full tw-text-caption tw-font-medium tw-tabular-nums tw-ring-1 tw-ring-inset tw-ring-divider group-hover:tw-bg-surface-selected group-active:tw-bg-surface-selected',
          isPrevious ? '' : 'tw-flex-row-reverse'
        )}
      >
        <DirectionIcon fontSize="inherit" className="!tw-size-3.5 tw-shrink-0 sm:!tw-size-4" />
        <span>#{id}</span>
      </span>
    </button>
  );
}

const pokemonGoAssetSprites = (asset: PokemonGoFormCatalogEntry['asset']) => {
  const sprites = new PokemonSprite();
  if (!asset) {
    return sprites;
  }
  const defaultSprite = APIService.getPokemonModel(asset.default);
  const shinySprite = asset.shiny ? APIService.getPokemonModel(asset.shiny) : '';
  sprites.frontDefault = defaultSprite;
  sprites.frontHome = defaultSprite;
  sprites.frontArtwork = defaultSprite;
  sprites.frontShiny = shinySprite;
  return sprites;
};

// Reuse the selector data across Tools routes without retaining battle or evolution data.
type ToolPokemonBundle = Pick<PokemonBundle, 'species'> & {
  varietyForms: PokemonBundle['varieties'][number]['forms'][];
  pokemonGoForms?: PokemonGoFormCatalogEntry[];
};

const recentToolPokemonBundles = new Map<number, ToolPokemonBundle>();
const TOOL_POKEMON_CACHE_SIZE = 24;

const cacheToolPokemonBundle = (id: number, bundle: PokemonBundle) => {
  const selectorBundle = {
    species: bundle.species,
    varietyForms: bundle.varieties.map(({ forms }) => forms),
    pokemonGoForms: bundle.pokemonGo?.forms,
  };
  recentToolPokemonBundles.set(id, selectorBundle);
  if (recentToolPokemonBundles.size > TOOL_POKEMON_CACHE_SIZE) {
    const oldestId = recentToolPokemonBundles.keys().next().value;
    if (oldestId !== undefined) {
      recentToolPokemonBundles.delete(oldestId);
    }
  }
  return selectorBundle;
};

const toolFormIdentity = (selection: Partial<IPokemonFormModify>) =>
  pokemonGoFormIdentityKey({
    num: selection.defaultId ?? 0,
    form: selection.pokemonGoForm || selection.form?.formName || selection.form?.name,
    pokemonType: selection.form?.pokemonType,
  });

const FormSelect = (props: IFormSelectComponent) => {
  const dispatch = useDispatch();
  const { searchingToolCurrentData, searchingToolObjectData } = useSearch();
  const savedSelection = props.isObjective ? searchingToolObjectData : searchingToolCurrentData;
  const requestedPokemonId = toNumber(props.id);
  const { generatePokemonGoForms, getPokemonDetails, findPokemonById, retrieveMoves } = usePokemon();

  const [typePoke, setTypePoke] = useState(props.isRaid ? TypeRaid.Boss : TypeRaid.Pokemon);
  const [isRaid, setIsRaid] = useState(props.isRaid);
  const [tier, setTier] = useState(toNumber(props.tier, 1));

  const { showSnackbar } = useSnackbar();

  const mapBundle = useCallback(
    ({ species, varietyForms, pokemonGoForms = [] }: ToolPokemonBundle) => {
      const specie = PokemonSpecie.create(species);
      const dataFormList: IPokemonFormDetail[][] = varietyForms.map((forms) =>
        forms.map((form) => PokemonFormDetail.setDetails(form))
      );

      const pokemon = findPokemonById(specie.id);
      const isShadow = Boolean(
        pokemon?.hasShadowForm && toNumber(pokemon.purified?.candy) >= 0 && toNumber(pokemon.purified?.stardust) >= 0
      );
      const formListResult: IPokemonFormModify[][] = dataFormList
        .map((item) =>
          item
            .map((item) => {
              item.pokemonType = getPokemonType(item.formName, item.pokemonType === PokemonType.Mega, isShadow);
              return PokemonFormModify.setForm(
                specie.id,
                specie.name,
                specie.varieties.find((v) => isInclude(item.pokemon.name, v.name))?.name,
                Form.setValue(item, specie.name)
              );
            })
            .sort((a, b) => toNumber(a.form.id) - toNumber(b.form.id))
        )
        .sort((a, b) => toNumber(a[0]?.form.id) - toNumber(b[0]?.form.id));

      generatePokemonGoForms(dataFormList, formListResult, specie.id, specie.name);

      if (props.includePokemonGoBattleModifiers) {
        const selectedKeys = new Set(
          formListResult.flatMap((forms) =>
            forms.map((item) =>
              pokemonGoFormIdentityKey({
                num: specie.id,
                form: item.form.formName ?? item.form.name,
                pokemonType: item.form.pokemonType,
              })
            )
          )
        );
        pokemonGoForms
          .filter((pokemon) => isSpecialFormType(pokemon.pokemonType))
          .forEach((pokemon, index) => {
            const key = pokemonGoFormIdentityKey(pokemon);
            if (selectedKeys.has(key)) {
              return;
            }
            selectedKeys.add(key);
            formListResult.push([
              new PokemonFormModifyModel(
                specie.id,
                specie.name,
                pokemon.name?.replaceAll('_', '-').toLowerCase(),
                String(pokemon.form ?? '')
                  .replaceAll('_', '-')
                  .toLowerCase(),
                pokemon.fullName?.replaceAll('_', '-').toLowerCase(),
                'pokemon-go',
                pokemon.types ?? [],
                pokemonGoAssetSprites(pokemon.asset),
                -200_000 - index,
                pokemon.pokemonType ?? PokemonType.Normal,
                false
              ),
            ]);
          });
      }

      const selectableFormList = deduplicatePokemonFormSelections(formListResult)
        .map((forms) =>
          forms.filter((form) => {
            const pokemonType = form.form.pokemonType ?? PokemonType.None;
            if (props.excludedPokemonTypes?.includes(pokemonType)) {
              return false;
            }
            if (!props.pokemonFilter) {
              return true;
            }
            const pokemon = retrieveMoves(specie.id, form.form.formName ?? form.form.name ?? form.name, pokemonType);
            return !!pokemon && props.pokemonFilter(pokemon);
          })
        )
        .filter(isNotEmpty);

      const flatForms = selectableFormList.flat();
      const savedForm = savedSelection?.form;
      const savedIdentity = savedForm?.defaultId === specie.id ? toolFormIdentity(savedForm) : undefined;
      const currentForm =
        (savedIdentity && flatForms.find((item) => toolFormIdentity(item) === savedIdentity)) ||
        flatForms.find((item) => item.form.isDefault && item.form.id === specie.id) ||
        flatForms.find((item) => item.form.id === specie.id) ||
        flatForms.find((item) => item.form.isDefault);

      return {
        formList: selectableFormList,
        currentForm,
        profileBundle: {
          id: specie.id,
          canonicalForms: varietyForms.flat(),
          pokemonGoForms,
        },
      };
    },
    [
      savedSelection?.form,
      props.excludedPokemonTypes,
      props.includePokemonGoBattleModifiers,
      props.pokemonFilter,
      retrieveMoves,
    ]
  );

  const [selector, setSelector] = useState(() => {
    const cached = recentToolPokemonBundles.get(requestedPokemonId);
    return cached ? mapBundle(cached) : undefined;
  });
  const dataStorePokemon = props.navigation;
  const selected = selector?.profileBundle.id === requestedPokemonId ? selector : undefined;
  const { currentForm, profileBundle } = selected ?? {};
  const currentTypeCount = currentForm?.form.types?.length;
  const previousTypeCount = useRef<number>();

  useLayoutEffect(() => {
    if (currentTypeCount) {
      previousTypeCount.current = currentTypeCount;
    }
  }, [currentTypeCount]);

  const isBattleModifierForm = isSpecialFormType(currentForm?.form.pokemonType);
  const pokemonDetails = useMemo(() => {
    if (!currentForm) {
      return undefined;
    }
    const formName = getValueOrDefault(
      String,
      currentForm.form.name,
      currentForm.form.formName,
      currentForm.defaultName
    );
    const details = getPokemonDetails(
      requestedPokemonId,
      formName,
      currentForm.form.pokemonType,
      isCanonicalSpeciesDefaultForm(currentForm, requestedPokemonId)
    );
    details.pokemonType = currentForm.form.pokemonType ?? PokemonType.Normal;
    return PokemonDetail.setData(details);
  }, [currentForm, getPokemonDetails, requestedPokemonId]);

  useEffect(() => {
    if (requestedPokemonId <= 0 || selected) {
      return;
    }
    const cached = recentToolPokemonBundles.get(requestedPokemonId);
    if (cached) {
      setSelector(mapBundle(cached));
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    APIService.getPokemonBundle(requestedPokemonId, { signal })
      .then(({ data }) => {
        if (!signal.aborted && data.data) {
          setSelector(mapBundle(cacheToolPokemonBundle(requestedPokemonId, data.data)));
        }
      })
      .catch((error: unknown) => {
        if (!signal.aborted && !APIService.isCancel(error)) {
          showSnackbar(getApiErrorMessage(error, 'Unable to load this Pokémon.'), 'error');
        }
      });
    return () => controller.abort();
  }, [requestedPokemonId, selected, mapBundle, showSnackbar]);

  useEffect(() => {
    props.setName?.(formatPokemonDisplayName(currentForm?.form.name ?? props.name));
  }, [props.setName, props.name, currentForm]);

  useEffect(() => {
    props.setForm?.(currentForm);
  }, [currentForm, props.setForm]);

  useEffect(() => {
    if (!currentForm || !pokemonDetails) {
      return;
    }
    if (
      savedSelection?.pokemon?.id === requestedPokemonId &&
      savedSelection.form &&
      toolFormIdentity(savedSelection.form) === toolFormIdentity(currentForm)
    ) {
      return;
    }
    if (props.isObjective) {
      dispatch(SearchingActions.SetToolObjectPokemonDetails.create(pokemonDetails));
      dispatch(SearchingActions.SetToolObjectPokemonForm.create(currentForm));
    } else {
      dispatch(SearchingActions.SetToolPokemonDetails.create(pokemonDetails));
      dispatch(SearchingActions.SetToolPokemonForm.create(currentForm));
    }
  }, [currentForm, requestedPokemonId, props.isObjective, dispatch, pokemonDetails]);

  useEffect(() => {
    [dataStorePokemon?.prev?.id, dataStorePokemon?.next?.id].forEach((id) => {
      if (id) {
        void preloadFirstAvailableImage([APIService.getPokeOfficialArtwork(id)]);
      }
    });
  }, [dataStorePokemon?.next?.id, dataStorePokemon?.prev?.id]);

  const changeForm = (value: IPokemonFormModify) => {
    if (!selected || value.form.id === currentForm?.form.id) {
      return;
    }
    setSelector({ ...selected, currentForm: value });
    props.onClearStats?.();
  };

  const onSetTier = (tier: number) => {
    if (props.setTier) {
      props.setTier(tier);
    }
    setTier(tier);
  };

  const onHandleType = useCallback(
    (v: TypeRaid) => {
      setTypePoke(v);
      setIsRaid(v !== TypeRaid.Pokemon);
      if (props.setRaid) {
        props.setRaid(v !== TypeRaid.Pokemon);
      }
      if (props.onClearStats) {
        props.onClearStats(true);
      }
    },
    [props.setRaid, props.onClearStats]
  );

  useEffect(() => {
    if (!isBattleModifierForm || !isRaid) {
      return;
    }
    setTypePoke(TypeRaid.Pokemon);
    setIsRaid(false);
    props.setRaid?.(false);
    props.onClearStats?.(true);
  }, [isBattleModifierForm, isRaid, props.setRaid, props.onClearStats]);

  const requestedOfficialImage = requestedPokemonId ? APIService.getPokeOfficialArtwork(requestedPokemonId) : undefined;
  const currentPokemonId = dataStorePokemon?.current?.id;
  const isSelectedNavigationCurrent = Boolean(requestedPokemonId > 0 && currentPokemonId === requestedPokemonId);
  const isSelectedImageReady = Boolean(isSelectedNavigationCurrent && currentForm?.defaultId === currentPokemonId);
  const isSelectedProfileReady = Boolean(
    isSelectedImageReady && profileBundle && profileBundle.id === currentPokemonId
  );
  const selectedOfficialImage = currentPokemonId ? APIService.getPokeOfficialArtwork(currentPokemonId) : undefined;
  const selectedProfile = isSelectedProfileReady
    ? buildPokemonDetailProfileImagePresentation({
        canonicalForms:
          profileBundle && profileBundle.id === currentPokemonId ? profileBundle.canonicalForms : undefined,
        pokemonGoForms:
          profileBundle && profileBundle.id === currentPokemonId ? profileBundle.pokemonGoForms : undefined,
        selection: {
          num: currentPokemonId ?? 0,
          form: currentForm?.pokemonGoForm || currentForm?.form.formName || 'NORMAL',
          fullName: currentForm?.form.name,
          pokemonType: currentForm?.form.pokemonType,
        },
      })
    : undefined;
  const selectedPreferredImage = selectedProfile?.preferredImage;
  const cacheableSelectedOfficialImage =
    !isSelectedImageReady || currentForm?.form.id === currentPokemonId ? selectedOfficialImage : undefined;
  const selectedImageCandidates = currentPokemonId ? (selectedProfile?.imageCandidates ?? []) : [];
  const { displayedUrl: selectedImage, isLoading: isSelectedImageLoading } = usePreloadedImage(
    selectedImageCandidates,
    APIService.getPokeSprite(),
    [selectedPreferredImage, cacheableSelectedOfficialImage, selectedProfile?.hybridImage],
    true
  );
  const savedForm = savedSelection?.form;
  const canUseNavigationArtwork =
    savedForm?.defaultId !== requestedPokemonId ||
    (isCanonicalSpeciesDefaultForm(savedForm, requestedPokemonId) && !isSpecialFormType(savedForm.form?.pokemonType));
  const cachedNavigationImage =
    !isSelectedProfileReady && canUseNavigationArtwork && isImagePreloaded(requestedOfficialImage)
      ? requestedOfficialImage
      : undefined;
  const displayedSelectedImage = cachedNavigationImage ?? selectedImage;
  const showSelectedImageSkeleton = cachedNavigationImage
    ? false
    : !isSelectedNavigationCurrent || !isSelectedProfileReady || isSelectedImageLoading;
  const profileModifier =
    isSelectedProfileReady && currentForm?.form.pokemonType === PokemonType.Shadow
      ? 'shadow'
      : isSelectedProfileReady && currentForm?.form.pokemonType === PokemonType.Purified
        ? 'purified'
        : '';

  return (
    <Fragment>
      <PokemonSelectorDetails
        previous={
          dataStorePokemon.prev && (
            <PokemonNeighborButton pokemon={dataStorePokemon.prev} direction="previous" onClick={props.onSetPrev} />
          )
        }
        next={
          dataStorePokemon.next && (
            <PokemonNeighborButton pokemon={dataStorePokemon.next} direction="next" onClick={props.onSetNext} />
          )
        }
        profile={
          showSelectedImageSkeleton ? undefined : (
            <img
              className="tw-h-form-preview tw-w-form-preview tw-max-w-full tw-object-contain tw-p-2"
              alt="Image Pokemon"
              src={displayedSelectedImage}
            />
          )
        }
        profileModifier={profileModifier}
        isProfileLoading={showSelectedImageSkeleton}
        profileSkeletonTestId="selected-pokemon-image-skeleton"
        types={currentForm?.defaultId ? <TypeInfo arr={currentForm.form.types} /> : undefined}
        typeSkeletonCount={previousTypeCount.current}
        name={
          currentForm || props.name || dataStorePokemon?.current?.id ? (
            <>
              {dataStorePokemon?.current?.id && <>{`#${dataStorePokemon.current.id} `}</>}
              {formatPokemonDisplayName(currentForm ? convertSexName(currentForm.form.name) : props.name)}
            </>
          ) : undefined
        }
        forms={{
          isLoaded: Boolean(currentForm && isNotEmpty(selected?.formList)),
          forms: selected?.formList ?? [],
          id: currentForm?.form.id,
          defaultId: currentForm?.defaultId,
          changeForm,
        }}
      />
      {!props.isHide && (
        <div className="tw-flex tw-justify-center tw-text-center">
          <TypeRadioGroup
            row
            aria-labelledby="row-types-group-label"
            name="row-types-group"
            value={typePoke}
            onChange={(e) => onHandleType(toNumber(e.target.value))}
          >
            <FormControlLabel
              value={TypeRaid.Pokemon}
              control={<Radio />}
              label={
                <div className="tw-flex tw-items-center tw-gap-2">
                  <img height={32} alt="Pokémon Image" src={getItemSpritePath(ItemName.PokeBall)} />
                  <span>Pokémon Stats</span>
                </div>
              }
            />
            <FormControlLabel
              value={TypeRaid.Boss}
              disabled={isBattleModifierForm}
              control={<Radio />}
              label={
                <div className="tw-flex tw-items-center tw-gap-2">
                  <img
                    className="img-type-icon"
                    height={32}
                    alt="img-boss"
                    src={APIService.getRaidSprite('ic_raid_small')}
                  />{' '}
                  <span>Boss Stats</span>
                </div>
              }
            />
          </TypeRadioGroup>
        </div>
      )}
      <div className="row">
        <div className="sm:tw-w-1/2" />
        <div className="sm:tw-w-1/2" />
      </div>
      <Tools
        isHide={props.isHide}
        isRaid={isRaid}
        tier={tier}
        setTier={onSetTier}
        form={currentForm}
        pokemon={pokemonDetails}
        isLoading={!selected}
        onSetStats={props.onHandleSetStats}
        onClearStats={props.onClearStats}
      />
    </Fragment>
  );
};

export default FormSelect;
