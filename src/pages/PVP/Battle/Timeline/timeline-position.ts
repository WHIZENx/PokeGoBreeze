import type { ITimeline } from '../../models/battle.model';

export const getTimelineColumnWidths = (player: ITimeline[], opponent: ITimeline[]) =>
  Array.from({ length: Math.max(player.length, opponent.length) }, (_, index) =>
    Math.max(Number(player[index]?.size) || 0, Number(opponent[index]?.size) || 0)
  );

export const getTimelineTurnOffsets = (track: HTMLElement | null | undefined) => {
  if (!track) {
    return [];
  }
  const { left } = track.getBoundingClientRect();
  return Array.from(track.querySelectorAll('[data-timeline-turn-anchor]'), (anchor) => {
    const bounds = anchor.getBoundingClientRect();
    return bounds.left - left + bounds.width / 2;
  });
};
