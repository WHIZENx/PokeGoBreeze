import { createContext, useContext } from 'react';
import type { AssistantMessage } from './conversation';

export interface AssistantState {
  messages: AssistantMessage[];
  prompt: string;
  setPrompt: (value: string) => void;
  pending: boolean;
  coolingDown: boolean;
  sendingPrompt: string;
  error: string;
  send: () => Promise<void>;
  reset: () => void;
  importHistory: (file: File) => Promise<void>;
  exportHistory: () => void;
  launcherHidden: boolean;
  setLauncherHidden: (hidden: boolean) => void;
}

export const AssistantContext = createContext<AssistantState | null>(null);

export function useAssistant() {
  const state = useContext(AssistantContext);
  if (!state) {
    throw new Error('AssistantProvider is missing.');
  }
  return state;
}
