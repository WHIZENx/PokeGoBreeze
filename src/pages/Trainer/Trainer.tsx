import LabelBadge from '../../components/Commons/Badges/LabelBadge';
import React, { useEffect, useState } from 'react';
import { getValueOrDefault, isNotEmpty } from '../../utils/extensions/extension';
import { getItemSpritePath, splitAndCapitalize } from '../../utils/helpers/utils';

import './Trainer.scss';
import { AwardItem } from '../../core/models/trainer.model';
import useDataStore from '../../composables/useDataStore';
import SelectMui from '../../components/Commons/Selects/SelectMui';
import { useTitle } from '../../utils/hooks/useTitle';

interface TrainerLevelUp {
  levelUps: AwardItem[];
  itemUnlocks?: string[];
  available: boolean;
}

const Trainer = () => {
  const { trainersData } = useDataStore();

  useTitle({
    title: 'Trainer Level Rewards - PokéGO Breeze',
    description:
      'Browse all Pokémon GO trainer level-up rewards and item unlocks. See exactly which items and features are unlocked at every trainer level.',
    keywords: [
      'trainer level',
      'level rewards',
      'Pokémon GO trainer',
      'level up items',
      'item unlocks',
      'PokéGO Breeze',
    ],
  });

  const [level, setLevel] = useState(2);
  const [data, setData] = useState<TrainerLevelUp>();

  useEffect(() => {
    if (isNotEmpty(trainersData)) {
      const result = trainersData.find((trainer) => trainer.level === level);
      setData({
        levelUps: getValueOrDefault(Array, result?.items),
        itemUnlocks: result?.itemsUnlock,
        available: result?.available ?? false,
      });
    }
  }, [trainersData, level]);

  return (
    <section className="tw-py-3">
      <h2 className="title-leagues tw-mb-3">Trainer Level Rewards</h2>
      <hr />
      <div>
        <SelectMui
          formSx={{ width: 200 }}
          value={level}
          onChangeSelect={(value) => setLevel(value)}
          menuItems={trainersData.map((value) => ({
            value: value.level,
            label: (
              <>
                Level {value.level}
                {!value.available && (
                  <LabelBadge tone="warning" className="tw-ml-1">
                    Upcoming
                  </LabelBadge>
                )}
              </>
            ),
          }))}
        />
      </div>
      {data && (
        <>
          {!data.available && (
            <p className="tw-mx-auto tw-mt-3 tw-w-fit tw-max-w-full tw-rounded tw-bg-amber-100 tw-p-3 tw-text-center tw-text-amber-900">
              This level is listed in the current game data but is not available to Trainers yet.
            </p>
          )}
          <p className="title-leagues tw-mt-2">Receive Items</p>
          <div className="tw-flex tw-justify-center tw-mt-2">
            <div className="trainer-levelup">
              <div className="levelup-container">
                <>
                  {data.levelUps.map((value, index) => (
                    <div className="tw-flex tw-justify-center tw-flex-col tw-items-center" key={index}>
                      <img
                        className="pokemon-sprite-medium tw-w-16"
                        alt="Pokémon Image"
                        title={splitAndCapitalize(value.name.replace('ITEM_', ''), '_', ' ')}
                        src={getItemSpritePath(value.name)}
                      />
                      <span className="caption tw-text-black">
                        {splitAndCapitalize(value.name.replace('ITEM_', ''), '_', ' ')} <b>x{value.amount}</b>
                      </span>
                    </div>
                  ))}
                </>
              </div>
            </div>
          </div>
          {isNotEmpty(data.itemUnlocks) && (
            <>
              <p className="title-leagues tw-mt-2">Newly Unlocked Items</p>
              <div className="tw-flex tw-justify-center tw-mt-2">
                <div className="trainer-levelup">
                  <div className="levelup-container tw-justify-center">
                    <>
                      {data.itemUnlocks?.map((value, index) => (
                        <div className="tw-flex tw-justify-center tw-flex-col tw-items-center" key={index}>
                          <img
                            className="pokemon-sprite-medium tw-w-16"
                            alt="Pokémon Image"
                            title={splitAndCapitalize(value.replace('ITEM_', ''), '_', ' ')}
                            src={getItemSpritePath(value)}
                          />
                          <span className="caption tw-text-black">
                            {splitAndCapitalize(value.replace('ITEM_', ''), '_', ' ')}
                          </span>
                        </div>
                      ))}
                    </>
                  </div>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </section>
  );
};

export default Trainer;
