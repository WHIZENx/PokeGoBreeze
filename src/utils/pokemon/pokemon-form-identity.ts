export interface PokemonGoFormIdentity {
  num: number;
  name?: string;
  form?: string | number;
  fullName?: string;
  pokemonType?: number;
  types?: string[];
  hasShadowForm?: boolean;
  releasedGO?: boolean;
  quickMoves?: unknown[];
  cinematicMoves?: unknown[];
}

export const hasPokemonGoBattleModifierCatalog = (pokemons: PokemonGoFormIdentity[]) =>
  pokemons.some((pokemon) => pokemon.pokemonType === 2 || pokemon.pokemonType === 3);

interface PokemonFormSelectionIdentity {
  defaultId?: number;
  form?: {
    name?: string;
    formName?: string;
    pokemonType?: number;
  };
}

const normalizeSelectionIdentity = (value: string | undefined) =>
  (value ?? '').trim().replaceAll('-', '_').replaceAll(' ', '_').toUpperCase();

export const deduplicatePokemonFormSelections = <T extends PokemonFormSelectionIdentity>(groups: T[][]) => {
  const seen = new Set<string>();
  return groups
    .map((group) =>
      group.filter((selection) => {
        const form = selection.form;
        const identity = normalizePokemonFormIdentity(
          selection.defaultId ?? 0,
          normalizeSelectionIdentity(form?.name) || normalizeSelectionIdentity(form?.formName)
        );
        const key = `${form?.pokemonType ?? 0}:${identity}`;
        if (!identity || !seen.has(key)) {
          seen.add(key);
          return true;
        }
        return false;
      })
    )
    .filter((group) => group.length > 0);
};

const canonicalDefaultFormById: Readonly<Record<number, string>> = {
  414: 'PLANT',
  664: 'ICY_SNOW',
  665: 'ICY_SNOW',
  875: 'ICE',
  877: 'FULL_BELLY',
  888: 'HERO',
  889: 'HERO',
  925: 'FAMILY_OF_FOUR',
  931: 'GREEN',
  964: 'ZERO',
  978: 'CURLY',
  982: 'TWO',
  1007: 'APEX_BUILD',
  1008: 'ULTIMATE_MODE',
  1012: 'COUNTERFEIT',
  1013: 'UNREMARKABLE',
};

const maleDefaultFormIds = new Set([592, 593, 668, 678, 902, 916]);

export const normalizePokemonFormIdentity = (id: number, value: string | number | undefined) => {
  let identity = String(value ?? '')
    .trim()
    .replaceAll('-', '_')
    .replaceAll(' ', '_')
    .toUpperCase()
    .replace(/(^|_)GALAR(?=_|$)/g, '$1GALARIAN')
    .replace(/(^|_)HISUI(?=_|$)/g, '$1HISUIAN')
    .replace(/(^|_)POKE_BALL(?=_|$)/g, '$1POKEBALL');

  if (id === 25) {
    identity = identity.replace(/_CAP$/, '').replace(/^CAP$/, 'NORMAL');
  } else if (id === 128) {
    identity = identity.replace(/_BREED$/, '');
  } else if (id === 422 || id === 423) {
    identity = identity
      .replace(/_WEST$/, '_WEST_SEA')
      .replace(/^WEST$/, 'WEST_SEA')
      .replace(/_EAST$/, '_EAST_SEA')
      .replace(/^EAST$/, 'EAST_SEA');
  } else if (id === 555) {
    identity = identity.replace(/_GALARIAN_STANDARD$/, '_GALARIAN').replace(/^GALARIAN_STANDARD$/, 'GALARIAN');
  } else if (id === 999) {
    identity = identity.replace(/_ROAMING$/, '').replace(/^ROAMING$/, 'NORMAL');
  } else if (maleDefaultFormIds.has(id)) {
    identity = identity.replace(/_MALE$/, '').replace(/^MALE$/, 'NORMAL');
  }

  if (id === 718) {
    identity = identity
      .replace(/_10_POWER_CONSTRUCT$/, '_TEN_PERCENT')
      .replace(/_50_POWER_CONSTRUCT$/, '_FIFTY_PERCENT')
      .replace(/^10_POWER_CONSTRUCT$/, 'TEN_PERCENT')
      .replace(/^50_POWER_CONSTRUCT$/, 'FIFTY_PERCENT')
      .replace(/_10$/, '_TEN_PERCENT')
      .replace(/_50$/, '_FIFTY_PERCENT');
    identity = identity.replace(/^10$/, 'TEN_PERCENT').replace(/^50$/, 'FIFTY_PERCENT');
  } else if (id === 741) {
    identity = identity.replace(/POM_POM$/, 'POMPOM');
  } else if (id === 744) {
    identity = identity.replace(/_OWN_TEMPO$/, '_DUSK').replace(/^OWN_TEMPO$/, 'DUSK');
  } else if (id === 774) {
    identity = identity
      .replace(/_(?:BLUE|GREEN|INDIGO|ORANGE|RED|VIOLET|YELLOW)_METEOR$/, '_METEOR')
      .replace(/^(?:BLUE|GREEN|INDIGO|ORANGE|RED|VIOLET|YELLOW)_METEOR$/, 'METEOR');
  } else if (id === 800) {
    identity = identity
      .replace(/_DAWN$/, '_DAWN_WINGS')
      .replace(/^DAWN$/, 'DAWN_WINGS')
      .replace(/_DUSK$/, '_DUSK_MANE')
      .replace(/^DUSK$/, 'DUSK_MANE');
  } else if (id === 201) {
    identity = identity
      .replace(/_EXCLAMATION$/, '_EXCLAMATION_POINT')
      .replace(/^EXCLAMATION$/, 'EXCLAMATION_POINT')
      .replace(/_QUESTION$/, '_QUESTION_MARK')
      .replace(/^QUESTION$/, 'QUESTION_MARK');
  } else if (id === 801) {
    identity = identity.replace(/_ORIGINAL$/, '_ORIGINAL_COLOR').replace(/^ORIGINAL$/, 'ORIGINAL_COLOR');
  } else if (id === 888) {
    identity = identity.replace(/_CROWNED$/, '_CROWNED_SWORD').replace(/^CROWNED$/, 'CROWNED_SWORD');
  } else if (id === 889) {
    identity = identity.replace(/_CROWNED$/, '_CROWNED_SHIELD').replace(/^CROWNED$/, 'CROWNED_SHIELD');
  } else if (id === 898) {
    identity = identity.replace(/_ICE$/, '_ICE_RIDER').replace(/^ICE$/, 'ICE_RIDER');
    identity = identity.replace(/_SHADOW$/, '_SHADOW_RIDER').replace(/^SHADOW$/, 'SHADOW_RIDER');
  } else if (id === 20) {
    identity = identity.replace(/_TOTEM_ALOLA$/, '_ALOLA_TOTEM').replace(/^TOTEM_ALOLA$/, 'ALOLA_TOTEM');
  } else if (id === 105) {
    identity = identity.replace(/^MAROWAK_TOTEM$/, 'MAROWAK_ALOLA_TOTEM').replace(/^TOTEM$/, 'ALOLA_TOTEM');
  } else if (id === 778) {
    identity = identity.replace(/_TOTEM_DISGUISED$/, '_TOTEM').replace(/^TOTEM_DISGUISED$/, 'TOTEM');
    identity = identity.replace(/_TOTEM_BUSTED$/, '_BUSTED_TOTEM').replace(/^TOTEM_BUSTED$/, 'BUSTED_TOTEM');
  } else if (id === 716) {
    identity = identity.replace(/_ACTIVE$/, '').replace(/^ACTIVE$/, 'NORMAL');
  } else if (id === 931) {
    identity = identity.replace(/_PLUMAGE$/, '');
  } else if (id === 982) {
    identity = identity.replace(/_SEGMENT$/, '');
  } else if (id === 1007) {
    identity = identity.replace(/_APEX$/, '_APEX_BUILD').replace(/^APEX$/, 'APEX_BUILD');
  } else if (id === 1008) {
    identity = identity.replace(/_ULTIMATE$/, '_ULTIMATE_MODE').replace(/^ULTIMATE$/, 'ULTIMATE_MODE');
  }
  if (identity === 'NORMAL' && canonicalDefaultFormById[id]) {
    identity = canonicalDefaultFormById[id];
  }

  return identity;
};

export const findPokemonDetailBodyByForm = <T extends { name: string }>(
  bodies: readonly T[],
  speciesId: number,
  speciesName: string | undefined,
  formName: string | undefined
) => {
  const normalizedSpeciesName = (speciesName ?? '').trim().replaceAll('_', '-').toLowerCase();
  const selectedIdentity = normalizePokemonFormIdentity(speciesId, formName);
  if (!normalizedSpeciesName || !selectedIdentity) {
    return undefined;
  }
  return bodies.find((body) => {
    const normalizedBodyName = body.name.trim().replaceAll('_', '-').toLowerCase();
    const bodyFormName = normalizedBodyName.startsWith(`${normalizedSpeciesName}-`)
      ? normalizedBodyName.slice(normalizedSpeciesName.length + 1)
      : normalizedBodyName;
    return normalizePokemonFormIdentity(speciesId, bodyFormName) === selectedIdentity;
  });
};

export const findPokemonStatsForm = <T extends { id?: number; form?: string | number }>(
  forms: readonly T[] | undefined,
  id: number | undefined,
  form: string | number | undefined
) => {
  const pokemonId = id ?? 0;
  const requestedIdentity = normalizePokemonFormIdentity(pokemonId, form ?? 'NORMAL');
  const exact = forms?.find(
    (item) => item.id === pokemonId && normalizePokemonFormIdentity(pokemonId, item.form) === requestedIdentity
  );
  if (exact || requestedIdentity !== 'GMAX') {
    return exact;
  }

  // PokéAPI exposes one generic Gmax form for species whose Pokémon GO
  // templates are split by their base form (for example Toxtricity and
  // Urshifu). Gigantamax does not alter base stats, so either matching GO
  // Gmax ranking is a valid fallback for the generic display form.
  return forms?.find((item) => {
    if (item.id !== pokemonId) {
      return false;
    }
    const identity = normalizePokemonFormIdentity(pokemonId, item.form);
    return identity === 'GMAX' || identity.endsWith('_GMAX');
  });
};

export const pokemonGoFormIdentityKey = (pokemon: PokemonGoFormIdentity) => {
  const rawForm = normalizeSelectionIdentity(String(pokemon.form ?? ''));
  const battleModifier = pokemon.pokemonType === 2 ? 'SHADOW' : pokemon.pokemonType === 3 ? 'PURIFIED' : undefined;
  const baseForm = battleModifier
    ? rawForm.replace(new RegExp(`_${battleModifier}$|^${battleModifier}$`), '') || 'NORMAL'
    : rawForm;
  const baseIdentity = normalizePokemonFormIdentity(pokemon.num, baseForm);
  const identity = battleModifier ? `${baseIdentity}_${battleModifier}` : baseIdentity;
  const canonicalDefaultForm = canonicalDefaultFormById[pokemon.num];
  const pokemonType =
    canonicalDefaultForm === identity && (pokemon.pokemonType === 0 || pokemon.pokemonType === 1)
      ? 0
      : (pokemon.pokemonType ?? 0);
  return `${pokemon.num}:${pokemonType}:${identity}`;
};

export const findPokemonRouteForm = <T>(
  forms: T[],
  speciesId: number,
  requestedForm: string,
  getRouteForm: (form: T) => string | undefined,
  modifier?: string
) => {
  const exact = requestedForm.toUpperCase();
  const suffix = modifier ? `-${modifier.toUpperCase()}` : '';
  const normalizeRouteForm = (form: string) => {
    const normalized = form.toUpperCase().replaceAll('_', '-');
    const hasModifier = suffix && normalized.endsWith(suffix);
    const base = hasModifier ? normalized.slice(0, -suffix.length) : normalized;
    return normalizePokemonFormIdentity(speciesId, base) + (hasModifier ? suffix : '');
  };
  const identity = normalizeRouteForm(requestedForm);
  return (
    forms.find((form) => getRouteForm(form)?.toUpperCase() === exact) ??
    (identity && requestedForm
      ? forms.find((form) => {
          const routeForm = getRouteForm(form);
          return routeForm && normalizeRouteForm(routeForm) === identity;
        })
      : undefined)
  );
};

export const findPokemonGoFormIdentityMatch = <T extends PokemonGoFormIdentity>(
  pokemons: readonly T[] | undefined,
  selection: PokemonGoFormIdentity
) => {
  if (!pokemons?.length) {
    return undefined;
  }
  const selectedType = selection.pokemonType ?? 0;
  const candidateTypes = selectedType === 0 ? [0, 1] : selectedType === 1 ? [1, 0] : [selectedType];
  const form = selection.form || 'NORMAL';
  for (const pokemonType of candidateTypes) {
    const selectedKey = pokemonGoFormIdentityKey({ ...selection, form, pokemonType });
    const match = pokemons.find((pokemon) => pokemonGoFormIdentityKey(pokemon) === selectedKey);
    if (match) {
      return match;
    }
  }
  return undefined;
};

export const pokemonGoFormIdentityPriority = (pokemon: PokemonGoFormIdentity) =>
  Number(
    String(pokemon.form ?? '')
      .trim()
      .replaceAll('-', '_')
      .replaceAll(' ', '_')
      .toUpperCase() !== 'NORMAL'
  ) *
    8 +
  Number(Boolean(pokemon.releasedGO)) * 4 +
  Number(Boolean(pokemon.quickMoves?.length || pokemon.cinematicMoves?.length)) * 2;

export const selectPreferredPokemonGoFormIdentity = <T extends PokemonGoFormIdentity>(pokemons: T[]) => {
  const preferred = pokemons.reduce<T | undefined>((current, pokemon) => {
    if (!current || pokemonGoFormIdentityPriority(pokemon) > pokemonGoFormIdentityPriority(current)) {
      return pokemon;
    }
    return current;
  }, undefined);
  return preferred
    ? ({
        ...preferred,
        ...(pokemons.some((pokemon) => pokemon.releasedGO) ? { releasedGO: true } : {}),
        ...(pokemons.some((pokemon) => pokemon.hasShadowForm) ? { hasShadowForm: true } : {}),
      } as T)
    : preferred;
};
