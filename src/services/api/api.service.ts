import axios, { AxiosRequestConfig, AxiosResponse, AxiosStatic, CancelTokenSource } from 'axios';
import { APIUrl } from './constants';
import { getPokemonGoAssetPath } from '../../utils/assets/pokemon-go-asset-form';
import type { PokemonBundle } from '../../core/models/API/pokemon-bundle.model';
import { isPokedexApiResponse, type PokedexApiResponse } from '../../core/models/API/pokedex.model';
import { getValueOrDefault, isEqual, isInclude } from '../../utils/extensions/extension';
import { EqualMode, IncludeMode } from '../../utils/enums/string.enum';
import { ItemEvolutionRequireType, ItemLureRequireType } from '../../core/enums/option.enum';
import { getKeyWithData, splitAndCapitalize } from '../../utils/helpers/utils';
import {
  getLocalGenderIcon,
  getLocalHqTypeIcon,
  getLocalItemIcon,
  getLocalTypeMaskIcon,
  getLocalTypeIcon,
  LocalPokemonGoUi,
} from '../../assets/ui/local-ui-assets';
import { ScoreType } from '../../utils/enums/constants.enum';
import {
  defaultSpriteName,
  formGalar,
  formGalarian,
  formGmax,
  formHisui,
  formHisuian,
  formMega,
  formNormal,
  formPrimal,
  formStandard,
  pathAssetPokeGo,
  unownId,
} from '../../utils/helpers/options-context.helpers';
import type {
  CalculateStatsApiResponse,
  CalculateStatsRequest,
  BattleLeagueSearchApiResponse,
  BattleLeagueSearchRequest,
  DamageSimulatorApiResponse,
  DamageSimulatorRequest,
  PvpBattleSimulatorApiResponse,
  PvpBattleSimulatorRequest,
  RaidBattleApiResponse,
  RaidBattleRequest,
  TrainerBattleSimulatorApiResponse,
  TrainerBattleSimulatorRequest,
} from '../models/tools-api.model';

class APIService {
  date: Date;
  axios: AxiosStatic;
  private readonly dataAxios = axios.create({ timeout: 32_000 });
  cancelToken: CancelTokenSource;
  damageStatsCache = new Map<string, Promise<AxiosResponse<DamageSimulatorApiResponse>>>();
  publicGitHubRepos = ['pokeminers/pogo_assets', 'pvpoke/pvpoke'];

  constructor() {
    this.date = new Date();
    this.axios = axios;
    this.cancelToken = axios.CancelToken.source();
  }

  getCancelToken() {
    return this.cancelToken;
  }

  reNewCancelToken() {
    return this.axios.CancelToken.source();
  }

  cancel(cancelToken?: CancelTokenSource) {
    if (cancelToken) {
      return cancelToken.cancel();
    }
    return this.cancelToken.cancel();
  }

  isCancel(throwErr: unknown) {
    return this.axios.isCancel(throwErr);
  }

  getAxios() {
    return this.axios;
  }

  isPublicGitHubRepoUrl(url: string) {
    const apiUrl = url.toLowerCase();
    return this.publicGitHubRepos.some((repo) => apiUrl.startsWith(`https://api.github.com/repos/${repo}`));
  }

  withoutPublicGitHubAuthorization(url: string, options?: AxiosRequestConfig<unknown>) {
    if (!options?.headers || !this.isPublicGitHubRepoUrl(url)) {
      return options;
    }

    const headers = { ...(options.headers as Record<string, string>) };
    delete headers.Authorization;
    delete headers.authorization;

    return {
      ...options,
      headers,
    };
  }

  async getFetchUrl<T>(url: string | null | undefined, options?: AxiosRequestConfig<unknown>) {
    const fetchUrl = getValueOrDefault(String, url);
    const client = fetchUrl.startsWith(`${APIUrl.POKEGO_BREEZE_API_URL}/api/`) ? this.dataAxios : this.axios;
    return await client.get<T>(fetchUrl, this.withoutPublicGitHubAuthorization(fetchUrl, options));
  }

  async getPokemonBundle(value: number, options?: AxiosRequestConfig<unknown>) {
    const query = new URLSearchParams({ id: String(value) });
    return await this.getFetchUrl<{ data: PokemonBundle }>(
      `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/pokemon?${query}`,
      options
    );
  }

  setPokemonModel(item: string) {
    if (isInclude(item, 'necrozma-dawn')) {
      item += '-wings';
    } else if (isInclude(item, 'necrozma-dusk')) {
      item += '-mane';
    }
    return getPokemonGoAssetPath(item, pathAssetPokeGo());
  }

  getPokemonModel(item: string | null | undefined, id?: number) {
    if (!item) {
      return this.getPokeSprite(id);
    }
    item = this.setPokemonModel(item);
    return `${APIUrl.POGO_ASSET_API_URL}Pokemon/${item}.png`;
  }

  getPokemonSqModel(item: string | null | undefined, id?: number) {
    if (!item) {
      return this.getPokeSprite(id);
    }
    if (!isEqual(item[0], '/')) {
      item = `/${item}`;
    }
    item = this.setPokemonModel(item);
    return `${APIUrl.POGO_ASSET_API_URL}Pokemon - 256x256/${item}.png`;
  }

  getTrainerModel(id: number | string) {
    id = id.toString().padStart(3, '0');
    return `${APIUrl.POKE_TRAINER_SPRITES_API_URL}${id}.png`;
  }

  getPokemonGoIcon(icon: string | undefined) {
    return `${APIUrl.POGO_ASSET_API_URL}App Icons/${getValueOrDefault(String, icon, 'Standard')}.png`;
  }

  getBadgeSprite(name: string) {
    return `${APIUrl.POGO_ASSET_API_URL}Badges/${name}.png`;
  }

  getIconSprite(icon: string) {
    return `${APIUrl.POGO_ASSET_API_URL}Menu Icons/${icon}.png`;
  }

  getIconMegaPrimalSprite(icon: string) {
    return `${APIUrl.POGO_ASSET_API_URL}Megas and Primals/${icon}.png`;
  }

  getItemSprite(item: string) {
    return getLocalItemIcon(item) ?? `${APIUrl.POGO_ASSET_API_URL}Items/${item}.png`;
  }

  getRaidSprite(name: string) {
    return `${APIUrl.POGO_ASSET_API_URL}Raids/${name}.png`;
  }

  getGenderSprite(sex: string | undefined) {
    return getLocalGenderIcon(sex) ?? `${APIUrl.POGO_ASSET_API_URL}Pokedex/${sex?.toLowerCase()}_l.png`;
  }

  getShinyIcon() {
    return LocalPokemonGoUi.shiny;
  }

  getTypeSprite(type: string | undefined) {
    if (!type || isEqual(type, 'unknown', EqualMode.IgnoreCaseSensitive)) {
      return this.getPokeSprite();
    }
    return getLocalTypeIcon(type) ?? this.getPokeSprite();
  }

  getTypeHqSprite(type: string | undefined) {
    return getLocalHqTypeIcon(type) ?? this.getPokeSprite();
  }

  getWeatherSprite(weather: string | undefined) {
    weather = weather
      ?.toLowerCase()
      .replaceAll(' ', '')
      .replaceAll('_', '')
      .replaceAll('rainy', 'rain')
      .replace('partlycloudy', 'partlyCloudy');
    const timeOfSun = this.date.getHours() > 6 && this.date.getHours() < 18 ? 'Day' : 'Night';
    return `${APIUrl.POGO_ASSET_API_URL}Weather/weatherIcon_large_${weather}${timeOfSun}.png`;
  }

  getWeatherIconSprite(weather: string | undefined) {
    if (!weather) {
      return this.getPokeSprite();
    }
    weather = weather.toLowerCase().replaceAll('_', '').replaceAll('rainy', 'rain');

    if (isEqual(weather, 'overcast', EqualMode.IgnoreCaseSensitive)) {
      weather = 'cloudy';
    }
    if (isEqual(weather, 'partlycloudy', EqualMode.IgnoreCaseSensitive)) {
      return `${APIUrl.POGO_ASSET_API_URL}Weather/weatherIcon_small_${weather}_${
        this.date.getHours() > 6 && this.date.getHours() < 18 ? 'day' : 'night'
      }.png`;
    }
    return `${APIUrl.POGO_ASSET_API_URL}Weather/weatherIcon_small_${weather}.png`;
  }

  getPokeSprite(id = 0) {
    if (!id) {
      return LocalPokemonGoUi.placeholder;
    }
    return `${APIUrl.POKE_SPRITES_API_URL}${id}.png`;
  }

  getPokeFullAsset(id = 0) {
    if (!id) {
      return LocalPokemonGoUi.placeholder;
    }
    return `${APIUrl.POKE_ASSETS}${id}.png`;
  }

  getPokeOfficialArtwork(id = 0) {
    if (!id) {
      return '';
    }
    return `${APIUrl.POKE_OFFICIAL_ARTWORK_ASSETS}${id}.png`;
  }

  getPokeFullSprite(id?: number | string, form?: string) {
    if (id) {
      if (form) {
        form = splitAndCapitalize(
          form.toUpperCase().replace(formGalarian(), formGalar()).replace(formHisuian(), formHisui()),
          '-',
          '-'
        );
        const numericId = Number(id);
        if (numericId === 25 && /^(Original|Hoenn|Sinnoh|Unova|Kalos|Alola|Partner|World)$/.test(form)) {
          form += '-Cap';
        } else if (numericId === 718) {
          form = form
            .replace(/^Ten-Percent$/, '10')
            .replace(/^Fifty-Percent$/, '')
            .replace(/^Complete-(Ten|Fifty)-Percent$/, 'Complete');
        } else if (numericId === 801 && form === 'Original-Color') {
          form = 'Original';
        }
      }
      return `${APIUrl.POKE_SPRITES_FULL_API_URL}${id.toString().padStart(4, '0')}${
        form && Number(id) !== unownId() ? `-${form}` : ''
      }.png`;
    }
    return this.getPokeFullAsset();
  }

  getPokeIconSprite(name?: string | null, isFix = true) {
    if (name && isFix) {
      if (isInclude(name, 'necrozma-dawn')) {
        name += '-wings';
      } else if (isInclude(name, 'necrozma-dusk')) {
        name += '-mane';
      } else if (isInclude(name, 'alcremie') && !isInclude(name, formGmax(), IncludeMode.IncludeIgnoreCaseSensitive)) {
        if (isInclude(name, '-vanilla-cream')) {
          name = 'alcremie';
        } else {
          name = defaultSpriteName();
        }
      } else if (isInclude(name, '-antique')) {
        name = defaultSpriteName();
      }
      name = getValueOrDefault(String, name)
        .replace('-incarnate', '')
        .replace(`-${formNormal().toLowerCase()}`, '')
        .replace('-plant', '')
        .replace('-overcast', '')
        .replace('-west', '')
        .replace('-altered', '')
        .replace('-land', '')
        .replace('-red-striped', '')
        .replace(`-${formStandard().toLowerCase()}`, '')
        .replace('-ordinary', '')
        .replace('-aria', '')
        .replace('-spring', '')
        .replace('-red', '')
        .replace('meowstic-male', 'meowstic')
        .replace('meowstic-female', 'meowstic-f')
        .replace('aegislash-shield', 'aegislash')
        .replace('unown-a', 'unown')
        .replace('-average', '')
        .replace('-50', '')
        .replace('-baile', '')
        .replace('-midday', '')
        .replace('-solo', '')
        .replace('-disguised', '')
        .replace('-amped', '')
        .replace('eiscue-ice', 'eiscue')
        .replace('indeedee-male', 'indeedee')
        .replace('indeedee-female', 'indeedee-f')
        .replace('-full-belly', '')
        .replace('-single-strike', '')
        .replace('-natural', '')
        .replaceAll('-phony', '')
        .replace('-matcha-cream', '')
        .replace('-neutral', '');
    }
    if (
      !name ||
      isEqual(name, defaultSpriteName(), EqualMode.IgnoreCaseSensitive) ||
      isEqual(name, 'unknown-pokemon', EqualMode.IgnoreCaseSensitive)
    ) {
      return LocalPokemonGoUi.placeholder;
    }
    return `${APIUrl.POKE_ASSETS_URL}/icon/${name}.png`;
  }

  getPokeGifSprite(name: string) {
    name = name
      .replace(`${formMega()}-X`.toLowerCase(), `${formMega()}X`.toLowerCase())
      .replace(`${formMega()}-Y`.toLowerCase(), `${formMega()}Y`.toLowerCase());
    if (!isInclude(name, formMega(), IncludeMode.IncludeIgnoreCaseSensitive) && isInclude(name, '-m')) {
      name = name.replace('-m', '');
    }
    if (isInclude(name, 'gengar')) {
      name += '_2';
    }
    if (!isInclude(name, `-${formMega()}`.toLowerCase()) && !isInclude(name, `-${formPrimal()}`.toLowerCase())) {
      name = name.replaceAll('-', '');
    }
    return `${APIUrl.POKE_GIF_SPRITES_API_URL}${name}.gif`;
  }

  getPokeOtherLeague(league: string) {
    return `${APIUrl.POGO_ASSET_API_URL}Combat/${league}.png`;
  }

  getPokeLeague(league: string) {
    return `${APIUrl.POGO_ASSET_API_URL}Combat/pogo_${league}.png`;
  }

  getPokeShadow() {
    return LocalPokemonGoUi.shadow;
  }

  getPokePurified() {
    return LocalPokemonGoUi.purified;
  }

  getPokeLucky() {
    return `${APIUrl.POGO_ASSET_API_URL}Friends/ui_bg_lucky_pokemon.png`;
  }

  getPokeBuddy() {
    return LocalPokemonGoUi.buddyCrown;
  }

  getItemEvo(item: ItemEvolutionRequireType) {
    if (item === ItemEvolutionRequireType.Beans) {
      return this.getPokeSprite();
    }
    return `${APIUrl.POGO_ASSET_API_URL}Items/Bag_${item}_Sprite.png`;
  }

  getItemTroy(item?: ItemLureRequireType) {
    const troy = `TroyKey${item ? `_${item}` : ''}`;
    return `${APIUrl.POGO_ASSET_API_URL}Items/${troy}.png`;
  }

  getSoundCryPokemon(name: string) {
    name = name.toLowerCase().replaceAll('_', '').replaceAll('-', '');
    return `${APIUrl.POKE_SOUND_CRY_API_URL}/${name}/cry.aif`;
  }

  getSoundPokemonGO(path: string) {
    if (isEqual(path[0], '/')) {
      path = `${pathAssetPokeGo()}${path}`;
    }
    return `${APIUrl.POGO_SOUND_API_URL}Pokemon Cries/${path}.wav`;
  }

  getSoundMove(sound: string | undefined) {
    return `${APIUrl.POGO_SOUND_API_URL}Pokemon Moves/${getValueOrDefault(String, sound)}.wav`;
  }

  getAssetPokeGo(image?: string) {
    if (!image) {
      return '';
    }
    if (/^https?:\/\//i.test(image)) {
      return image;
    }
    return isInclude(image, 'gofestCatch2022')
      ? `${APIUrl.POGO_PRODHOLOHOLO_ASSET_URL}LeagueIcons/${image}`
      : `${APIUrl.POGO_PROD_ASSET_URL}${image}`;
  }

  getSticker(sticker: string) {
    return `${APIUrl.POGO_ASSET_API_URL}Stickers/sticker_${sticker}.png`;
  }

  getStickerPokeGo(sticker: string) {
    return `${APIUrl.POGO_PRODHOLOHOLO_ASSET_URL}Stickers/${sticker}`;
  }

  getRankingFile(serie: string | undefined, cp: number, type: string | undefined, enriched = false) {
    const query = new URLSearchParams({
      kind: 'ranking',
      series: getValueOrDefault(String, serie),
      cp: String(cp),
      type: getValueOrDefault(String, type, getKeyWithData(ScoreType, ScoreType.Overall)).toLowerCase(),
      enriched: String(enriched),
    });
    return `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/pvp?${query}`;
  }

  getTeamFile(type: string, serie: string | undefined, cp: number) {
    const query = new URLSearchParams({
      kind: 'team',
      series: getValueOrDefault(String, serie),
      cp: String(cp),
      type,
    });
    return `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/pvp?${query}`;
  }

  getPvpPokemon(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('pvp-pokemon', params);
  }

  getIvRank(params: Record<string, string | number>) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => query.set(key, String(value)));
    return `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/iv-rank?${query}`;
  }

  getTopRank(query: URLSearchParams) {
    return `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/top-rank?${query}`;
  }

  getCounters(params: Record<string, string | number | boolean>) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => query.set(key, String(value)));
    return `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/counters?${query}`;
  }

  getDpsTdo(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('dps-tdo', params);
  }

  postRaidBattle(payload: RaidBattleRequest, signal?: AbortSignal) {
    return this.dataAxios.post<RaidBattleApiResponse>(`${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/raid-battle`, payload, {
      signal,
    });
  }

  postCalculateStats(payload: CalculateStatsRequest, signal?: AbortSignal) {
    return this.dataAxios.post<CalculateStatsApiResponse>(
      `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/calculate-stats`,
      payload,
      { signal }
    );
  }

  postBattleLeagueSearch(payload: BattleLeagueSearchRequest, signal?: AbortSignal) {
    return this.dataAxios.post<BattleLeagueSearchApiResponse>(
      `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/battle-league-search`,
      payload,
      { signal }
    );
  }

  postDamageSimulator(payload: DamageSimulatorRequest, signal?: AbortSignal) {
    const request = () =>
      this.dataAxios.post<DamageSimulatorApiResponse>(
        `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/damage-simulator`,
        payload,
        { signal }
      );
    if (payload.mode !== 'stats') {
      return request();
    }
    const cacheKey = JSON.stringify(payload);
    const cached = this.damageStatsCache.get(cacheKey);
    if (cached) {
      return cached;
    }
    if (signal) {
      return request().then((response) => {
        this.damageStatsCache.set(cacheKey, Promise.resolve(response));
        return response;
      });
    }
    const pending = request().catch((error) => {
      this.damageStatsCache.delete(cacheKey);
      throw error;
    });
    this.damageStatsCache.set(cacheKey, pending);
    return pending;
  }

  postPvpBattleSimulator(payload: PvpBattleSimulatorRequest, signal?: AbortSignal) {
    return this.dataAxios.post<PvpBattleSimulatorApiResponse>(
      `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/pvp-battle-simulator`,
      payload,
      { signal }
    );
  }

  createReplayLink(seed: string) {
    return this.dataAxios.post<{ data: { id: string } }>(
      `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/replay-links`,
      { seed },
      { timeout: 4_000 }
    );
  }

  getReplayLink(id: string, signal: AbortSignal) {
    return this.dataAxios.get<{ data: { seed: string; league: number } }>(
      `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/replay-link`,
      { params: { id }, signal }
    );
  }

  postTrainerBattleSimulator(payload: TrainerBattleSimulatorRequest, signal?: AbortSignal) {
    return this.dataAxios.post<TrainerBattleSimulatorApiResponse>(
      `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/trainer-battle-simulator`,
      payload,
      { signal }
    );
  }

  getPokedex(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('pokedex', params);
  }

  async fetchPokedexPage(url: string, signal: AbortSignal) {
    const { data } = await this.getFetchUrl<PokedexApiResponse>(url, { signal });
    if (!isPokedexApiResponse(data)) {
      throw new Error('The Pokédex service returned an invalid response. Please try again.');
    }
    return data;
  }

  getTypesData(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('types', params);
  }

  getFindCalculation(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('find', params);
  }

  getCatchChance(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('catch-chance', params);
  }

  getBattleLeagueStats(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('battle-league-stats', params);
  }

  getBattleLeagues() {
    return this.getInternalQueryUrl('battle-leagues', {});
  }

  getNews() {
    return this.getInternalQueryUrl('news', {});
  }

  getGameMasterUpdates(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('game-master-updates', params);
  }

  getBreakpoints(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('breakpoints', params);
  }

  getMoveDetails(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('move', params);
  }

  getStickers(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('stickers', params);
  }

  getStatsRanking(params: Record<string, string | number | boolean | undefined>) {
    return this.getInternalQueryUrl('stats-ranking', params);
  }

  private getInternalQueryUrl(path: string, params: Record<string, string | number | boolean | undefined>) {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== '') {
        query.set(key, String(value));
      }
    });
    return `${APIUrl.POKEGO_BREEZE_API_URL}/api/v1/${path}?${query}`;
  }

  getTypeIcon(type: string | null | undefined) {
    return getLocalTypeMaskIcon(type) ?? this.getPokeSprite();
  }

  getPokemonAsset(type: string, gen: number | string, name: string | undefined, file: string) {
    return `${APIUrl.POKE_ASSETS_URL}${type}/${gen}/${name}.${file}`;
  }
}

export default new APIService();
