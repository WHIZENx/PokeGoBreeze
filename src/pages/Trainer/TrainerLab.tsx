import useLatestRequest from '../../utils/hooks/useLatestRequest';
import { getApiError, getApiErrorMessage } from '../../services/api/api-error';
import React, { useEffect, useMemo, useState } from 'react';
import { Alert, Box, Card, CardContent, Chip, LinearProgress, Tab, Tabs, Typography } from '@mui/material';
import SportsMmaIcon from '@mui/icons-material/SportsMma';
import SchoolIcon from '@mui/icons-material/School';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import useDataStore from '../../composables/useDataStore';
import { useTitle } from '../../utils/hooks/useTitle';
import { capitalize, getMoveType } from '../../utils/helpers/utils';
import { IPokemonData } from '../../core/models/pokemon.model';
import { ITrainerBattlePreset } from '../../core/models/trainer.model';
import APIService from '../../services/api/api.service';
import type { TrainerBattleSimulatorApiResponse } from '../../services/models/tools-api.model';
import TypeBadge from '../../components/Sprites/TypeBadge/TypeBadge';
import SelectMui from '../../components/Commons/Selects/SelectMui';
import SelectCardPokemon from '../../components/Commons/Selects/SelectCardPokemon';
import ButtonMui from '../../components/Commons/Buttons/ButtonMui';
import IconType from '../../components/Sprites/Icon/Type/Type';
import TrainerLevelRewards from './Trainer';
import TrainerBattleTimeline from './TrainerBattleTimeline';
import TrainerMoveSelect, { createDefaultTrainerMoveSelection, type TrainerMoveSelection } from './TrainerMoveSelect';
import './TrainerLab.scss';
import { formatPokemonDisplayName } from '../../utils/pokemon/pokemon-display-name';
import DismissibleAlert from '../../components/Commons/Alerts/DismissibleAlert';
import PokemonTableIcon from '../../components/Sprites/PokemonTableIcon/PokemonTableIcon';
import TrainerPokemonSettings, {
  createDefaultTrainerPokemonBuild,
  type TrainerPokemonBuild,
} from './TrainerPokemonSettings';

type TrainerTab = 'battle' | 'rewards';
type League = ITrainerBattlePreset['league'];
type Simulation = TrainerBattleSimulatorApiResponse['data'];

const leagueLabels: Record<League, string> = {
  great: 'Great League · 1,500 CP',
  ultra: 'Ultra League · 2,500 CP',
  master: 'Master League · No CP limit',
};

const displayPokemonName = (value: string) => formatPokemonDisplayName(value.replace(/_NORMAL$/, ''));
const normalizeMoveName = (value: string) => value.toUpperCase().replaceAll('-', '_');
const normalizeTrainerForm = (pokemonId: string, form?: string) => {
  const normalizedId = normalizeMoveName(pokemonId);
  const normalizedForm = normalizeMoveName(form ?? '');
  const prefix = `${normalizedId}_`;
  return normalizedForm.startsWith(prefix) ? normalizedForm.slice(prefix.length) : normalizedForm;
};

const emptyTrainerMoves = (): TrainerMoveSelection => ({ chargedMoves: [undefined, undefined, undefined] });

const TrainerLab = () => {
  const { pokemonsData, combatsData, trainerBattlePresetsData, cpmData, optionsData } = useDataStore();
  const [tab, setTab] = useState<TrainerTab>('battle');
  const [league, setLeague] = useState<League>('great');
  const [presetId, setPresetId] = useState('');
  const [team, setTeam] = useState<Array<IPokemonData | undefined>>([undefined, undefined, undefined]);
  const [teamMoves, setTeamMoves] = useState<TrainerMoveSelection[]>(() =>
    Array.from({ length: 3 }, emptyTrainerMoves)
  );
  const [teamBuilds, setTeamBuilds] = useState<TrainerPokemonBuild[]>(() =>
    Array.from({ length: 3 }, createDefaultTrainerPokemonBuild)
  );
  const [shields, setShields] = useState(2);
  const [seed, setSeed] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<Simulation>();

  useTitle({
    title: 'Trainer Lab - Pokémon GO Battle Simulator | PokéGO Breeze',
    description:
      'Build a three-Pokémon team, train against Blanche, Candela, or Spark, and inspect a reproducible Pokémon GO battle simulation.',
    keywords: ['Pokémon GO trainer', 'trainer battle simulator', 'team builder', 'Blanche', 'Candela', 'Spark'],
  });

  const presets = useMemo(
    () => trainerBattlePresetsData.filter((preset) => preset.league === league),
    [league, trainerBattlePresetsData]
  );
  const preset = presets.find((item) => item.id === presetId) ?? presets[0];
  const selectablePokemon = useMemo(
    () =>
      pokemonsData.filter(
        (pokemon) => pokemon.releasedGO && pokemon.quickMoves?.length && pokemon.cinematicMoves?.length
      ),
    [pokemonsData]
  );
  const selectedTeam = useMemo(() => team.filter((pokemon): pokemon is IPokemonData => pokemon !== undefined), [team]);
  const hasCompleteTeam = selectedTeam.length === 3;
  const hasUniqueTeam =
    new Set(selectedTeam.map((pokemon) => String(pokemon.pokemonId).toUpperCase())).size === selectedTeam.length;
  const hasCompleteMoves = team.every((pokemon, index) => {
    const moves = teamMoves[index];
    return Boolean(pokemon && moves.fastMove && moves.chargedMoves.some(Boolean));
  });
  const maxPokemonLevel = optionsData.playerSetting.maxNormalUpgradeLevel || 50;
  const selectableLevels = useMemo(
    () =>
      cpmData
        .filter(({ level }) => level >= 1 && level <= maxPokemonLevel)
        .map(({ level }) => level)
        .sort((left, right) => left - right),
    [cpmData, maxPokemonLevel]
  );
  const hasValidBuilds = teamBuilds.every(
    ({ level, iv }) =>
      (level === undefined || selectableLevels.includes(level)) &&
      Object.values(iv).every((value) => Number.isInteger(value) && value >= 0 && value <= 15)
  );
  const isBattleReady = hasCompleteTeam && hasUniqueTeam && hasCompleteMoves && hasValidBuilds;

  useEffect(() => {
    if (presets.length && !presets.some((item) => item.id === presetId)) {
      setPresetId(presets[0].id);
      setResult(undefined);
    }
  }, [presetId, presets]);

  const findPokemon = (pokemonId: string, form?: string) => {
    const matches = pokemonsData.filter(
      (pokemon) =>
        String(pokemon.pokemonId).toUpperCase() === pokemonId.toUpperCase() ||
        pokemon.fullName?.toUpperCase() === pokemonId.toUpperCase()
    );
    const requestedForm = normalizeTrainerForm(pokemonId, form);
    if (requestedForm) {
      return matches.find(
        (pokemon) =>
          normalizeMoveName(pokemon.form ?? '') === requestedForm ||
          normalizeMoveName(pokemon.fullName ?? '') === requestedForm
      );
    }
    return matches.find((pokemon) => pokemon.form?.toUpperCase() === 'NORMAL') ?? matches[0];
  };

  const setTeamSlot = (index: number, pokemon?: IPokemonData) => {
    setTeam((current) => current.map((item, slot) => (slot === index ? pokemon : item)));
    setTeamMoves((current) =>
      current.map((moves, slot) =>
        slot === index ? (pokemon ? createDefaultTrainerMoveSelection(pokemon) : emptyTrainerMoves()) : moves
      )
    );
    setTeamBuilds((current) =>
      current.map((build, slot) => (slot === index ? createDefaultTrainerPokemonBuild() : build))
    );
    setResult(undefined);
    setError('');
  };
  const setTeamMoveSelection = (index: number, selection: TrainerMoveSelection) => {
    setTeamMoves((current) => current.map((moves, slot) => (slot === index ? selection : moves)));
    setResult(undefined);
    setError('');
  };
  const setTeamBuild = (index: number, build: TrainerPokemonBuild) => {
    setTeamBuilds((current) => current.map((value, slot) => (slot === index ? build : value)));
    setResult(undefined);
    setError('');
  };

  const simulationRequest = useLatestRequest();

  useEffect(() => {
    if (simulationRequest.cancel()) {
      setLoading(false);
    }
  }, [simulationRequest, preset?.id, team, teamBuilds, teamMoves, shields]);

  const simulate = async (simulationSeed = seed) => {
    if (!hasCompleteTeam) {
      setError(`Select ${3 - selectedTeam.length} more Pokemon to complete your team.`);
      return;
    }
    if (!hasUniqueTeam) {
      setError('A Trainer Battle team cannot contain duplicate Pokemon species.');
      return;
    }
    if (!hasCompleteMoves) {
      setError('Select a Fast Move and at least one Charged Move for every Pokémon.');
      return;
    }
    if (!hasValidBuilds) {
      setError('Use a valid Pokémon level and whole-number IVs from 0 to 15 for every team member.');
      return;
    }
    if (!preset) {
      setError('The selected Team Leader preset is not available. Try another league or reload the battle data.');
      return;
    }
    const signal = simulationRequest.start();
    setLoading(true);
    setError('');
    try {
      const response = await APIService.postTrainerBattleSimulator(
        {
          presetId: preset.id,
          team: selectedTeam.map((pokemon, index) => {
            const moves = teamMoves[index];
            return {
              pokemonId: String(pokemon.pokemonId ?? pokemon.fullName ?? ''),
              form: pokemon.form,
              level: teamBuilds[index].level,
              iv: teamBuilds[index].iv,
              fastMove: moves.fastMove,
              chargedMoves: moves.chargedMoves.filter((move): move is string => !!move),
            };
          }),
          shields,
          seed: simulationSeed,
        },
        signal
      );
      if (signal.aborted) {
        return;
      }
      setResult(response.data.data);
    } catch (requestError) {
      if (signal.aborted) {
        return;
      }
      const { code, pokemon } = getApiError(requestError);
      const pokemonName = pokemon ? displayPokemonName(pokemon) : 'The selected Pokémon';
      setError(
        code === 'duplicate_team_species'
          ? 'A Trainer Battle team cannot contain duplicate Pokémon species.'
          : code === 'pokemon_not_eligible'
            ? `${pokemonName} cannot enter this league at the selected level and IVs.`
            : code === 'invalid_pokemon_level'
              ? `${pokemonName} has an unsupported level.`
              : code === 'moves_not_eligible'
                ? `${pokemonName} cannot use the selected moves in this form.`
                : getApiErrorMessage(requestError, 'Unable to simulate this Trainer Battle.')
      );
    } finally {
      if (simulationRequest.finish(signal)) {
        setLoading(false);
      }
    }
  };

  const renderPokemon = (pokemon: IPokemonData) => (
    <Box className="trainer-picker-row">
      <PokemonTableIcon {...pokemon} size={44} />
      <Box>
        <Typography variant="body2" fontWeight={700}>
          {formatPokemonDisplayName(pokemon.name)}
        </Typography>
        <Box className="trainer-picker-meta">
          <Typography variant="caption" color="text.secondary">
            #{pokemon.num}
          </Typography>
          {pokemon.types.map((type) => (
            <IconType
              key={type}
              type={type}
              width={22}
              height={22}
              alt={`${capitalize(type)} type`}
              title={capitalize(type)}
            />
          ))}
        </Box>
      </Box>
    </Box>
  );

  const renderMoveBadge = (title: string, moveName: string, pokemon: IPokemonData | undefined) => (
    <TypeBadge
      key={`${title}-${moveName}`}
      title={title}
      move={combatsData.find((move) => normalizeMoveName(move.name) === normalizeMoveName(moveName))}
      moveType={getMoveType(pokemon, moveName)}
    />
  );

  const resultTitle = result?.winner === 'player' ? 'Victory' : result?.winner === 'opponent' ? 'Defeat' : 'Draw';

  return (
    <main className="tw-container tw-p-3 trainer-lab">
      <section className="trainer-hero">
        <Box>
          <Typography variant="overline">PokéGO Breeze</Typography>
          <Typography variant="h3" component="h1">
            Trainer Lab
          </Typography>
          <Typography color="text.secondary">
            Build a team, train against the official Team Leader presets, and learn what happens turn by turn.
          </Typography>
        </Box>
        <SportsMmaIcon className="trainer-hero-icon" aria-hidden="true" />
      </section>

      <Tabs
        value={tab}
        onChange={(_, value: TrainerTab) => setTab(value)}
        className="trainer-tabs max-sm:[&_.MuiTab-root]:!tw-w-1/2 max-sm:[&_.MuiTab-root]:!tw-min-w-0 max-sm:[&_.MuiTab-root]:!tw-px-2"
      >
        <Tab icon={<SchoolIcon />} iconPosition="start" label="Battle Lab" value="battle" />
        <Tab icon={<EmojiEventsIcon />} iconPosition="start" label="Level Rewards" value="rewards" />
      </Tabs>

      {tab === 'rewards' ? (
        <TrainerLevelRewards />
      ) : (
        <>
          <DismissibleAlert severity="info" className="tw-mb-3">
            Team Leader lineups and battle values use the same current game data. This version uses automatic moves and
            switches only after a Pokémon faints.
          </DismissibleAlert>

          <section className="trainer-setup-grid">
            <Card className="trainer-panel">
              <CardContent>
                <Typography variant="h5" component="h2" gutterBottom>
                  Match setup
                </Typography>
                <Box className="trainer-controls">
                  <SelectMui
                    fullWidth
                    inputLabel="League"
                    value={league}
                    onChangeSelect={(value) => {
                      setLeague(value);
                      setResult(undefined);
                    }}
                    menuItems={(Object.keys(leagueLabels) as League[]).map((value) => ({
                      value,
                      label: leagueLabels[value],
                    }))}
                  />
                  <SelectMui
                    fullWidth
                    inputLabel="Team Leader"
                    value={preset?.id ?? ''}
                    onChangeSelect={(value) => {
                      setPresetId(value);
                      setResult(undefined);
                    }}
                    menuItems={presets.map((item) => ({
                      value: item.id,
                      label: capitalize(item.trainer),
                    }))}
                  />
                  <SelectMui
                    fullWidth
                    inputLabel="Protect Shields"
                    value={shields}
                    onChangeSelect={(value) => {
                      setShields(value);
                      setResult(undefined);
                    }}
                    menuItems={[0, 1, 2].map((value) => ({ value, label: `${value} shield${value === 1 ? '' : 's'}` }))}
                  />
                </Box>

                {preset && (
                  <Box className={`trainer-opponent trainer-${preset.trainer}`}>
                    {preset.iconUrl && <img src={preset.iconUrl} alt={capitalize(preset.trainer)} />}
                    <Box className="tw-flex-1">
                      <Box className="tw-flex tw-gap-2 tw-items-center tw-flex-wrap">
                        <Typography variant="h5">{capitalize(preset.trainer)}</Typography>
                        <Chip size="small" label={capitalize(preset.league)} />
                        <Chip size="small" color="success" variant="outlined" label="Game Master preset" />
                      </Box>
                      <Box className="trainer-opponent-team">
                        {preset.pokemon.map((member) => {
                          const pokemon = findPokemon(member.pokemonId, member.form);
                          return (
                            <Box key={`${member.pokemonId}-${member.form ?? ''}`} className="trainer-opponent-pokemon">
                              {pokemon && <PokemonTableIcon {...pokemon} size={38} />}
                              <span>{displayPokemonName(member.form ?? member.pokemonId)}</span>
                            </Box>
                          );
                        })}
                      </Box>
                    </Box>
                  </Box>
                )}
              </CardContent>
            </Card>

            <Card className="trainer-panel">
              <CardContent>
                <Typography variant="h5" component="h2">
                  Your team
                </Typography>
                <Typography variant="body2" color="text.secondary" className="tw-mb-3">
                  Pick three different Pokémon, then set each member&apos;s Level, IVs, Fast Move, and up to two Charged
                  Moves. Auto Level chooses the highest eligible level for the selected league.
                </Typography>
                <Chip
                  className="tw-mb-3"
                  color={isBattleReady ? 'success' : 'default'}
                  label={`Team ${selectedTeam.length}/3`}
                  variant={isBattleReady ? 'filled' : 'outlined'}
                />
                <Box className="trainer-team-pickers">
                  {team.map((selected, index) => (
                    <Box key={index}>
                      <Typography variant="caption" fontWeight={700}>
                        Slot {index + 1}
                      </Typography>
                      <SelectCardPokemon
                        pokemonList={selectablePokemon.filter(
                          (pokemon) =>
                            !team.some((member, slot) => slot !== index && member?.pokemonId === pokemon.pokemonId)
                        )}
                        value={formatPokemonDisplayName(selected?.name)}
                        selectedPokemonIcon={selected && <PokemonTableIcon {...selected} size={40} />}
                        placeholder="Search Pokémon"
                        isShowPokemonIcon
                        isFit
                        onFilter={(pokemon) => ({ name: pokemon.name, id: pokemon.num })}
                        onSelect={(pokemon) => formatPokemonDisplayName(pokemon.name)}
                        renderSelectedPokemonIcon={(pokemon) => <PokemonTableIcon {...pokemon} size={40} />}
                        onSetPokemon={(pokemon) => setTeamSlot(index, pokemon)}
                        onRemove={() => setTeamSlot(index)}
                        onIsSelectedPokemon={(pokemon) => pokemon.fullName === selected?.fullName}
                        cardElement={renderPokemon}
                      />
                      {selected && (
                        <>
                          <TrainerPokemonSettings
                            levels={selectableLevels}
                            build={teamBuilds[index]}
                            onChange={(build) => setTeamBuild(index, build)}
                          />
                          <TrainerMoveSelect
                            key={`moves-${selected.fullName}`}
                            pokemon={selected}
                            combats={combatsData}
                            selection={teamMoves[index]}
                            onChange={(selection) => setTeamMoveSelection(index, selection)}
                          />
                        </>
                      )}
                    </Box>
                  ))}
                </Box>
                <Box className="trainer-actions">
                  <ButtonMui
                    label={
                      <>
                        <SportsMmaIcon fontSize="small" /> Simulate battle
                      </>
                    }
                    onClick={() => void simulate()}
                    disabled={loading || !isBattleReady}
                  />
                  <ButtonMui
                    variant="outlined"
                    label={
                      <>
                        <RestartAltIcon fontSize="small" /> Randomize &amp; simulate
                      </>
                    }
                    onClick={() => {
                      const randomValues = new Uint32Array(1);
                      crypto.getRandomValues(randomValues);
                      const nextSeed = randomValues[0] === seed ? (seed + 1) >>> 0 : randomValues[0];
                      setSeed(nextSeed);
                      void simulate(nextSeed);
                    }}
                    disabled={loading || !isBattleReady}
                  />
                  <Chip label={`Seed ${seed}`} variant="outlined" />
                </Box>
              </CardContent>
            </Card>
          </section>

          {loading && <LinearProgress className="tw-mt-3" />}
          {error && (
            <Alert severity="error" className="tw-mt-3">
              {error}
            </Alert>
          )}

          {result && (
            <section className={`trainer-result trainer-result-${result.winner}`}>
              <Box className="trainer-result-heading">
                <Box>
                  <Typography variant="overline">Simulation result</Typography>
                  <Typography variant="h3" component="h2">
                    {resultTitle}
                  </Typography>
                </Box>
                <Box className="trainer-result-stats">
                  <Chip label={`${result.durationSeconds.toFixed(1)} seconds`} />
                  <Chip label={`${result.player.remaining}–${result.opponent.remaining} remaining`} />
                  <Chip label={`${result.player.shields}–${result.opponent.shields} shields`} />
                </Box>
              </Box>
              <Box className="trainer-result-teams">
                {(['player', 'opponent'] as const).map((side) => (
                  <Card key={side} variant="outlined">
                    <CardContent>
                      <Typography variant="h6">
                        {side === 'player' ? 'Your team' : capitalize(preset?.trainer ?? 'Opponent')}
                      </Typography>
                      {result[side].team.map((pokemon) => {
                        const resolvedPokemon = findPokemon(pokemon.pokemonId, pokemon.form);
                        return (
                          <Box
                            key={`${side}-${pokemon.pokemonId}-${pokemon.form ?? ''}`}
                            className="trainer-result-pokemon"
                          >
                            <PokemonTableIcon
                              {...resolvedPokemon}
                              num={resolvedPokemon?.num ?? 0}
                              name={resolvedPokemon?.name ?? pokemon.name}
                              fullName={resolvedPokemon?.fullName ?? pokemon.form ?? pokemon.pokemonId}
                              sprite={resolvedPokemon?.sprite ?? pokemon.sprite}
                              form={resolvedPokemon?.form ?? pokemon.form}
                              size={54}
                            />
                            <Box className="tw-flex-1">
                              <Box className="tw-flex tw-justify-between tw-gap-2">
                                <strong>{formatPokemonDisplayName(resolvedPokemon?.name ?? pokemon.name)}</strong>
                                <span>CP {pokemon.cp}</span>
                              </Box>
                              <LinearProgress
                                variant="determinate"
                                value={(pokemon.remainingHp / pokemon.maxHp) * 100}
                              />
                              <Typography variant="caption" color="text.secondary">
                                Lv. {pokemon.level} · IV {pokemon.iv.atk}/{pokemon.iv.def}/{pokemon.iv.sta}
                              </Typography>
                              <Box className="trainer-result-moves">
                                {renderMoveBadge('Fast Move', pokemon.fastMove, resolvedPokemon)}
                                {pokemon.chargedMoves.map((move, index) =>
                                  renderMoveBadge(`Charged Move ${index + 1}`, move, resolvedPokemon)
                                )}
                              </Box>
                            </Box>
                          </Box>
                        );
                      })}
                    </CardContent>
                  </Card>
                ))}
              </Box>
              <Typography variant="h6" className="trainer-key-events-title">
                Key events
              </Typography>
              <TrainerBattleTimeline
                events={result.events}
                combats={combatsData}
                durationSeconds={result.durationSeconds}
                opponentLabel={capitalize(preset?.trainer ?? 'Opponent')}
              />
              <DismissibleAlert
                severity="warning"
                className="tw-mt-3"
                resetKey={`${presetId}-${seed}-${result.durationSeconds}`}
              >
                {result.assumptions.join(' ')}
              </DismissibleAlert>
            </section>
          )}
        </>
      )}
    </main>
  );
};

export default TrainerLab;
