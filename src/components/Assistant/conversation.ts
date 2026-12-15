import { appRoutes } from '../../app-routes';

export interface AssistantLink {
  path: string;
  label: string;
}

export type AssistantMessage =
  | { role: 'user'; text: string }
  | { role: 'assistant'; text: string; links: AssistantLink[] };

export const promptLimit = 1500;
export const historyLimit = 120;
export const importLimit = 3 * 1024 * 1024;

const staticPaths = new Set(appRoutes.map(({ path }) => path).filter((path) => !path.includes(':') && path !== '*'));
const detailPaths = [
  /^\/pokemon\/[1-9]\d{0,5}$/,
  /^\/move\/\d{1,7}(?:\?moveType=[a-z]{3,10})?$/,
  /^\/pvp\/(?:(?:rankings|teams)\/[a-z0-9-]+\/\d{1,5}|battle\/\d{1,5}(?:\/replay)?|\d{1,5}\/[a-z0-9-]+\/[a-z0-9-]+)$/,
  /^\/game-master-updates\/[a-z0-9-]+$/i,
];

const isDestination = (path: string) =>
  path.length <= 128 && (staticPaths.has(path) || detailPaths.some((rule) => rule.test(path)));

export function assistantPageContext(pathname: string, search: string) {
  return !search && isDestination(pathname) ? pathname : undefined;
}

export const turnId = (index: number) => 'assistant-turn-' + index;

const validText = (value: unknown, max: number): value is string =>
  typeof value === 'string' && Boolean(value.trim()) && value.length <= max;

export function parseAnswer(value: unknown): Extract<AssistantMessage, { role: 'assistant' }> {
  const answer = value as { text?: unknown; links?: unknown };
  if (!validText(answer?.text, 4000) || !Array.isArray(answer.links) || answer.links.length > 3) {
    throw new Error('Invalid assistant response.');
  }
  const unique = new Set<string>();
  const links = answer.links.flatMap((link: Partial<AssistantLink> | null) => {
    if (
      typeof link?.path === 'string' &&
      isDestination(link.path) &&
      validText(link.label, 100) &&
      !unique.has(link.path)
    ) {
      unique.add(link.path);
      return [{ path: link.path, label: link.label }];
    }
    return [];
  });
  return { role: 'assistant', text: answer.text, links };
}

export function parseHistory(raw: string): AssistantMessage[] {
  const file = JSON.parse(raw) as { version?: unknown; messages?: unknown } | null;
  if (
    file?.version !== 1 ||
    !Array.isArray(file.messages) ||
    file.messages.length > historyLimit ||
    file.messages.length % 2 !== 0
  ) {
    throw new Error('Invalid conversation file.');
  }
  return file.messages.map((message, index) => {
    if (index % 2 === 0 && message?.role === 'user' && validText(message.text, promptLimit)) {
      return { role: 'user', text: message.text };
    }
    if (index % 2 === 1 && message?.role === 'assistant') {
      return parseAnswer(message);
    }
    throw new Error('Invalid message in conversation file.');
  });
}
