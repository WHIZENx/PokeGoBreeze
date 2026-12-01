import { getApiErrorMessage } from '../../services/api/api-error';
import React, { useEffect, useRef, useState } from 'react';

import { formatPokemonDisplayName, formatPokemonDisplayNameWithForm } from '../../utils/pokemon/pokemon-display-name';

import './News.scss';
import {
  generateParamForm,
  getItemSpritePath,
  getKeyWithData,
  getTime,
  getValidPokemonImgPath,
  splitAndCapitalize,
} from '../../utils/helpers/utils';
import {
  combineClasses,
  getValueOrDefault,
  isEqual,
  isNotEmpty,
  isNumber,
  toNumber,
  UniqValueInArray,
} from '../../utils/extensions/extension';
import APIService from '../../services/api/api.service';
import { DateEvent, TitleName } from './enums/item-type.enum';
import { IInformation, ITicketReward, RewardPokemon } from '../../core/models/information';
import { TicketRewardType } from '../../core/enums/information.enum';
import { PokemonModelComponent } from '../../components/Info/Assets/models/pokemon-model.model';
import { useTitle } from '../../utils/hooks/useTitle';
import { INewsModel, IRewardNews, NewsModel, RewardNews } from './models/news.model';
import { LinkToTop } from '../../components/Link/LinkToTop';
import Candy from '../../components/Sprites/Candy/Candy';
import { formNormal } from '../../utils/helpers/options-context.helpers';
import useAssets from '../../composables/useAssets';
import AccordionMui from '../../components/Commons/Accordions/AccordionMui';
import { Divider, Skeleton } from '@mui/material';
import DOMPurify from 'dompurify';
import DismissibleAlert from '../../components/Commons/Alerts/DismissibleAlert';

const NEWS_BATCH_SIZE = 12;

const News = () => {
  useTitle({
    title: 'PokéGO Breeze - Game Master Event Tickets',
    description: 'Browse event ticket and reward metadata currently published in the Pokémon GO Game Master.',
    keywords: ['Pokémon GO Game Master', 'event tickets', 'event rewards', 'Pokémon GO tickets'],
  });
  const { findAssetsById } = useAssets();

  const [information, setInformation] = useState<IInformation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string>();
  const [visibleNewsCount, setVisibleNewsCount] = useState(NEWS_BATCH_SIZE);
  const loadMoreNewsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setIsLoading(true);
    setLoadError(undefined);
    APIService.getFetchUrl<{ data: IInformation[] }>(APIService.getNews(), { signal: controller.signal })
      .then(({ data }) => {
        if (active) {
          setInformation(data.data);
        }
      })
      .catch((error) => {
        if (active && !APIService.isCancel(error)) {
          setLoadError(getApiErrorMessage(error, 'Unable to load News.'));
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const mapDataInformation = (information: IInformation[]): INewsModel[] =>
    information.map((info) =>
      NewsModel.create({
        ...info,
        startTime: getTime(info.startTime),
        endTime: getTime(info.endTime),
        eventType: getDateEvent(info.startTime, info.endTime),
        rewardNews: info.rewards?.map((reward) =>
          RewardNews.create({
            ...reward,
            imageSrc: getItemSprite(reward),
            title: getItemTitle(reward),
            count: getItemCount(reward),
          })
        ),
      })
    );

  const getItemTitle = (reward: ITicketReward | undefined) => {
    let result: string | undefined;
    if (reward?.type === TicketRewardType.Item && reward.item?.item) {
      result = reward?.item?.item.replace('ITEM_', '').replace('FREE_', '');
    } else if (reward?.type === TicketRewardType.Pokemon) {
      return reward.pokemon
        ? `#${reward.pokemon.id} ${formatPokemonDisplayNameWithForm(reward.pokemon.pokemonId, reward.pokemon.form)}`
        : '';
    } else if (reward?.type === TicketRewardType.PokeCoin) {
      result = splitAndCapitalize(getKeyWithData(TicketRewardType, TicketRewardType.PokeCoin), /(?=[A-Z])/, '_');
    } else if (reward?.type === TicketRewardType.Stardust) {
      result = splitAndCapitalize(getKeyWithData(TicketRewardType, TicketRewardType.Stardust), /(?=[A-Z])/, '_');
    } else if (reward?.type === TicketRewardType.Exp) {
      result = TitleName.Exp;
    } else if (reward?.type === TicketRewardType.Avatar) {
      result = reward.avatarTemplateId;
      if (!result && reward.neutralAvatarItemTemplate) {
        result = getValueOrDefault(
          String,
          reward.neutralAvatarItemTemplate.neutralAvatarItemTemplateString1,
          reward.neutralAvatarItemTemplate.neutralAvatarItemTemplateString2
        )
          .replaceAll('-', '_')
          .replace('N_AVATAR_n_', '')
          .replace('N_DISPLAY_n_', '')
          .replace(/_\d{1}$/, '');
      }
    } else if (reward?.type === TicketRewardType.Candy) {
      return reward.candy ? `#${reward.candy.id} ${formatPokemonDisplayName(reward.candy.pokemonId)}` : '';
    }
    return splitAndCapitalize(result, '_', ' ');
  };

  const getImageList = (pokemon: RewardPokemon | undefined) => {
    const model = findAssetsById(pokemon?.id);
    const result = UniqValueInArray(model?.image.map((item) => item.form)).map(
      (value) => new PokemonModelComponent(value, model?.image)
    );
    if (pokemon?.costume && toNumber(pokemon.costume) === 0) {
      const form = pokemon?.costume;
      const imageList = result.find((poke) => isEqual(poke.form, form));
      const image = imageList?.image.find((img) => isEqual(img.form, form))?.default;
      if (image) {
        return image;
      }
    }
    const imageList = result.find((poke) =>
      pokemon?.form ? isEqual(poke.form, pokemon.form) : isEqual(poke.form, formNormal())
    );
    const image = imageList?.image.find((img) =>
      pokemon?.form ? isEqual(img.form, pokemon.form) : isEqual(img.form, formNormal())
    )?.default;
    if (image) {
      return image;
    }
    return;
  };

  const getDateEvent = (dateStartString: string | undefined, dateEndString: string | undefined) => {
    const currentDate = new Date();
    const parseDate = (value: string | undefined) => {
      if (!value) {
        return undefined;
      }
      if (isNumber(value)) {
        const timestamp = toNumber(value);
        return new Date(timestamp < 1_000_000_000_000 ? timestamp * 1000 : timestamp);
      }
      return new Date(value);
    };
    const startDate = parseDate(dateStartString);
    const endDate = parseDate(dateEndString);
    if (startDate && !Number.isNaN(startDate.getTime()) && currentDate < startDate) {
      return DateEvent.Future;
    }
    if (endDate && !Number.isNaN(endDate.getTime()) && currentDate > endDate) {
      return DateEvent.End;
    }
    if (startDate || endDate) {
      return DateEvent.Progressing;
    }
    return DateEvent.None;
  };

  const getItemSprite = (value: ITicketReward) => {
    if (value.type === TicketRewardType.Pokemon) {
      return getImageList(value.pokemon);
    } else if (value.type === TicketRewardType.Stardust) {
      return APIService.getItemSprite('stardust_painted');
    } else if (value.type === TicketRewardType.PokeCoin) {
      return APIService.getItemSprite('Item_COIN_01');
    } else if (value.type === TicketRewardType.Exp) {
      return APIService.getItemSprite('experience');
    } else if (value.type === TicketRewardType.Item && value.item?.item) {
      return getItemSpritePath(value.item.item);
    }
    return APIService.getPokeSprite();
  };

  const getItemCount = (value: ITicketReward) => {
    switch (value.type) {
      case TicketRewardType.Item:
        return toNumber(value.item?.amount, 1);
      case TicketRewardType.Stardust:
        return toNumber(value.stardust);
      case TicketRewardType.Exp:
        return toNumber(value.exp);
      case TicketRewardType.PokeCoin:
        return toNumber(value.pokeCoin);
      case TicketRewardType.Candy:
        return toNumber(value.candy?.amount, 1);
      default:
        return 0;
    }
  };

  const data = mapDataInformation(information);
  const visibleData = data.slice(0, visibleNewsCount);
  const hasMoreNews = visibleNewsCount < data.length;

  useEffect(() => {
    const sentinel = loadMoreNewsRef.current;
    if (!sentinel || !hasMoreNews) {
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisibleNewsCount((count) => Math.min(count + NEWS_BATCH_SIZE, data.length));
        }
      },
      { rootMargin: '400px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [data.length, hasMoreNews]);

  const renderReward = (value: IRewardNews) => (
    <div>
      <div className="tw-w-full tw-h-full">
        {value.type === TicketRewardType.Candy ? (
          <div className="tw-flex tw-w-full tw-justify-center">
            <Candy id={value.candy?.id} size={48} />
          </div>
        ) : value.type === TicketRewardType.Exp ? (
          <div className="tw-mx-auto tw-flex tw-h-16 tw-w-16 tw-items-center tw-justify-center tw-overflow-hidden tw-rounded-full tw-border-2 tw-border-blue-900 tw-bg-blue-700 tw-shadow-md">
            <img
              className="tw-h-12 tw-w-12 tw-object-contain"
              alt={value.title || 'Experience'}
              src={value.imageSrc}
              loading="lazy"
              decoding="async"
            />
          </div>
        ) : (
          <img
            className="pokemon-sprite-medium tw-w-16"
            alt={value.title || 'Reward'}
            src={
              value.type === TicketRewardType.Pokemon
                ? APIService.getPokemonModel(value.imageSrc, value.pokemon?.id)
                : value.imageSrc
            }
            loading="lazy"
            decoding="async"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = getValidPokemonImgPath(e.currentTarget.src, value.pokemon?.id, value.imageSrc);
            }}
          />
        )}
      </div>
      <p className="tw-mt-2 tw-font-bold">
        <span className={value.type === TicketRewardType.Pokemon ? 'select-evo' : ''}>{value.title}</span>
        {value.count > 0 && ` x${value.count}`}
      </p>
    </div>
  );

  const reload = (element: JSX.Element) => {
    if (!isLoading) {
      if (loadError) {
        return <div className="tw-p-3 tw-text-center tw-text-error">{loadError}</div>;
      }
      return element;
    }
    return (
      <div className="tw-w-full tw-h-[550px] tw-align-top">
        <div className="text-origin tw-text-center">
          <div className="slide-container">
            <div className="slide-col !tw-flex tw-w-full tw-h-full tw-flex-col !tw-m-0 !tw-p-0 tw-gap-3">
              {[...Array(3).keys()].map((index) => (
                <Skeleton key={index} variant="rectangular" animation="wave" height={256} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="tw-container tw-mb-3">
      <div className="info-main-container tw-pb-3 tw-mt-2">
        <h1 className="tw-text-center">Game Master Event Tickets</h1>
        <DismissibleAlert severity="info" className="!tw-m-3">
          This page shows ticket, schedule, and reward metadata from the latest published game data. It is not an
          official or real-time Pokémon GO news feed, and published metadata does not guarantee availability.
        </DismissibleAlert>
        {reload(
          <div
            className={combineClasses(
              'tw-w-full tw-h-full',
              isNotEmpty(data) ? 'tw-overflow-auto' : 'tw-overflow-hidden'
            )}
          >
            {!isNotEmpty(data) && <div className="tw-p-4 tw-text-center tw-text-secondary">No ticket data found.</div>}
            {visibleData.map((value) => (
              <div className="info-news" key={value.id}>
                <div className="tw-relative info-container">
                  <img
                    alt=""
                    aria-hidden="true"
                    className="info-background"
                    src={value.backgroundImgUrl || value.bannerUrl}
                    loading="lazy"
                    decoding="async"
                  />
                  <img
                    alt="Info Banner"
                    className="info-banner-img"
                    src={value.bannerUrl}
                    loading="lazy"
                    decoding="async"
                  />
                </div>
                <AccordionMui
                  items={[
                    {
                      label: (
                        <div className="tw-w-full tw-flex tw-flex-wrap tw-items-center tw-justify-between tw-mr-3 tw-gap-3">
                          <div className="tw-flex tw-min-w-0 tw-items-center tw-justify-start tw-gap-x-2">
                            {value.titleImgUrl && (
                              <img
                                alt="Image League"
                                height={50}
                                src={value.titleImgUrl}
                                loading="lazy"
                                decoding="async"
                              />
                            )}
                            <b className="tw-break-words">{value.title || value.id}</b>
                          </div>
                          <div className="tw-flex tw-items-center tw-justify-end">
                            <div
                              className={combineClasses(
                                'tw-p-1 tw-rounded-sm tw-text-sm',
                                value.eventType === DateEvent.End
                                  ? 'info-event-ending'
                                  : value.eventType === DateEvent.Progressing
                                    ? 'info-event-progress'
                                    : 'info-event-future'
                              )}
                            >
                              <b>{getKeyWithData(DateEvent, value.eventType)}</b>
                            </div>
                          </div>
                        </div>
                      ),
                      value: value.id,
                      children: (
                        <div>
                          {value.desc && <p>{value.desc}</p>}
                          <div className="tw-flex tw-justify-center">
                            <h5>
                              Start time: {value.startTime} | End time: {value.endTime}
                            </h5>
                          </div>
                          {isNotEmpty(value.rewardNews) && (
                            <>
                              <h6 className="tw-underline">Rewards</h6>
                              <div className="tw-w-full tw-text-center tw-inline-block tw-align-middle">
                                {value.rewardNews.map((value, i) => (
                                  <div
                                    key={`${value.type}-${value.title}-${value.pokemon?.form ?? ''}-${i}`}
                                    className="tw-inline-block tw-mx-2"
                                  >
                                    {value.type === TicketRewardType.Pokemon && value.pokemon ? (
                                      <LinkToTop
                                        className="select-evo"
                                        to={`/pokemon/${value.pokemon.id}${generateParamForm(value.pokemon.detailForm)}`}
                                      >
                                        {renderReward(value)}
                                      </LinkToTop>
                                    ) : (
                                      renderReward(value)
                                    )}
                                  </div>
                                ))}
                              </div>
                            </>
                          )}
                          {value.detailsLink && (
                            <>
                              <Divider className="!tw-my-2" />
                              <p
                                className="tw-mt-3"
                                dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(value.detailsLink) }}
                              />
                            </>
                          )}
                        </div>
                      ),
                    },
                  ]}
                />
              </div>
            ))}
            {hasMoreNews && (
              <div
                ref={loadMoreNewsRef}
                aria-hidden="true"
                className="tw-h-px tw-w-full"
                data-testid="news-load-more-sentinel"
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default News;
