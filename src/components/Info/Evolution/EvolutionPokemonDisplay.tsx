import { Badge, Skeleton } from '@mui/material';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { PokemonType } from '../../../enums/type.enum';
import APIService from '../../../services/api/api.service';
import useAssets from '../../../composables/useAssets';
import PokemonIconType from '../../Sprites/PokemonIconType/PokemonIconType';
import PokemonTableIcon, { resolveExactPokemonIconIndex } from '../../Sprites/PokemonTableIcon/PokemonTableIcon';
import { sortAnimationSources } from '../../../utils/assets/pokemon-animation-assets';
import { useImageSourceSequence } from '../../../utils/hooks/useImageSourceSequence';

interface EvolutionPokemonDisplayProps {
  id: number;
  name: string;
  form: string;
  sprite: string;
  pokemonType?: PokemonType;
  stage?: number;
  formLabel?: string;
  formVaries?: boolean;
}

const EvolutionPokemonDisplay = ({
  id,
  name,
  form,
  sprite,
  pokemonType = PokemonType.Normal,
  stage,
  formLabel,
  formVaries = false,
}: EvolutionPokemonDisplayProps) => {
  const { findAnimationForm, findExactAssetForm } = useAssets();
  const animation = findAnimationForm(id, form, pokemonType);
  const staticAsset = findExactAssetForm(id, form);
  const imageSources = useMemo(() => {
    if (formVaries) {
      return [];
    }
    const sources = sortAnimationSources(animation?.sources ?? []).map((source) => source.url);
    if (staticAsset) {
      sources.push(APIService.getPokemonSqModel(staticAsset));
    }
    const normalizedForm = form.replaceAll('-', '_').toUpperCase();
    const isOrdinaryDefaultForm =
      (normalizedForm === '' || normalizedForm === 'NORMAL') &&
      (pokemonType === PokemonType.None || pokemonType === PokemonType.Normal);
    if (isOrdinaryDefaultForm) {
      sources.push(APIService.getPokeSprite(id));
    }
    return [...new Set(sources)];
  }, [animation, form, formVaries, id, pokemonType, staticAsset]);
  const exactMiniIcon = resolveExactPokemonIconIndex({ num: id, name, sprite, form, pokemonType });
  const { source: activeSource, advanceSource } = useImageSourceSequence(imageSources);
  const activeImageRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const image = activeImageRef.current;
    if (!activeSource || !image?.complete) {
      return;
    }
    if (image.naturalWidth === 0) {
      advanceSource();
    }
  }, [activeSource, advanceSource]);

  const imageContent = activeSource ? (
    <img
      key={`${id}-${form}-${sprite}-${activeSource}`}
      className="pokemon-sprite"
      data-testid="evolution-pokemon-image"
      data-evolution-sprite={sprite}
      alt={name}
      src={activeSource}
      ref={activeImageRef}
      loading="eager"
      decoding="async"
      referrerPolicy="no-referrer"
      onError={advanceSource}
    />
  ) : exactMiniIcon !== undefined ? (
    <PokemonTableIcon
      num={id}
      name={name}
      sprite={sprite}
      form={form}
      pokemonType={pokemonType}
      size={96}
      className="evolution-pokemon-mini-icon"
    />
  ) : (
    <img
      key={`${id}-${form}-${sprite}-unknown`}
      className="pokemon-sprite"
      data-testid="evolution-pokemon-image"
      data-evolution-sprite={sprite}
      alt={name}
      src={APIService.getPokeSprite()}
      loading="eager"
      decoding="async"
    />
  );
  const image = (
    <PokemonIconType pokemonType={pokemonType} size={30}>
      {imageContent}
    </PokemonIconType>
  );
  return (
    <EvolutionPokemonFrame
      id={id}
      name={name}
      image={image}
      stage={stage}
      formLabel={formLabel}
      pokemonType={pokemonType}
    />
  );
};

interface EvolutionPokemonFrameProps {
  id?: number;
  name: string;
  image?: ReactNode;
  stage?: number;
  formLabel?: string;
  pokemonType?: PokemonType;
}

export const EvolutionPokemonFrame = ({
  id,
  name,
  image,
  stage,
  formLabel,
  pokemonType,
}: EvolutionPokemonFrameProps) => {
  const isLoading = !image;
  const skeletonLabel = (label: ReactNode) => (
    <span className="tw-relative">
      <span className="tw-invisible">{label}</span>
      <Skeleton
        component="span"
        variant="rounded"
        data-skeleton-surface="page"
        className="!tw-absolute !tw-inset-x-0 !tw-top-1/2 !tw-h-3 -tw-translate-y-1/2"
        animation="wave"
      />
    </span>
  );
  const portrait = image ?? (
    <Skeleton variant="rounded" animation="wave" data-skeleton-surface="page" className="!tw-h-24 !tw-w-24" />
  );
  const stageImage = stage ? (
    <Badge
      color="primary"
      overlap="circular"
      badgeContent={
        isLoading ? (
          <Skeleton variant="circular" animation="wave" data-skeleton-surface="page" className="!tw-h-5 !tw-w-5" />
        ) : (
          stage
        )
      }
      className="tw-w-24"
      slotProps={isLoading ? { badge: { className: '!tw-bg-transparent' } } : undefined}
    >
      {portrait}
    </Badge>
  ) : (
    <span className="img-evo-container">{portrait}</span>
  );

  return (
    <>
      {formLabel ? (
        <Badge
          color={pokemonType === PokemonType.Purified ? 'info' : 'secondary'}
          overlap="circular"
          badgeContent={isLoading ? skeletonLabel(formLabel) : formLabel}
          anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
          className="evolution-form-badge"
          title={isLoading ? undefined : formLabel}
          slotProps={isLoading ? { badge: { className: '!tw-bg-transparent' } } : undefined}
        >
          {stageImage}
        </Badge>
      ) : (
        stageImage
      )}
      <span className="tw-block">
        {isLoading ? skeletonLabel(<b>#{id ?? '000'}</b>) : <b className="tw-text-default">#{id}</b>}
      </span>
      <span className="tw-block tw-whitespace-nowrap" data-testid={isLoading ? undefined : 'evolution-pokemon-name'}>
        {isLoading ? skeletonLabel(<b>{name}</b>) : <b className="link-title">{name}</b>}
      </span>
    </>
  );
};

export default EvolutionPokemonDisplay;
