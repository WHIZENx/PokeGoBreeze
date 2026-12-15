import React, { useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { assistantUrl } from './config';
import {
  assistantPageContext,
  historyLimit,
  importLimit,
  parseAnswer,
  parseHistory,
  promptLimit,
  type AssistantMessage,
} from './conversation';
import { AssistantContext } from './useAssistant';

const promptInterval = 800;

export default function AssistantProvider({ children }: { children: ReactNode }) {
  const { pathname, search } = useLocation();
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [prompt, setPrompt] = useState('');
  const [pending, setPending] = useState(false);
  const [sendingPrompt, setSendingPrompt] = useState('');
  const [error, setError] = useState('');
  const [launcherHidden, setLauncherHidden] = useState(false);
  const [retryUntil, setRetryUntil] = useState(0);
  const coolingDown = retryUntil > Date.now();
  const request = useRef<AbortController | undefined>();
  const readingHistory = useRef(false);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    if (retryUntil) {
      const timer = window.setTimeout(() => setRetryUntil(0), Math.max(0, retryUntil - Date.now()));
      return () => window.clearTimeout(timer);
    }
  }, [retryUntil]);

  const send = async () => {
    const text = prompt.trim();
    if (
      !assistantUrl ||
      !text ||
      text.length > promptLimit ||
      coolingDown ||
      request.current ||
      readingHistory.current
    ) {
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setPending(true);
    setRetryUntil(Date.now() + promptInterval);
    setSendingPrompt(text);
    setError('');
    const timeout = window.setTimeout(() => controller.abort(), 33000);
    const user = { role: 'user', text } as const;
    try {
      const response = await fetch(assistantUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...messages.slice(-8), user].map(({ role, text }) => ({ role, text })),
          currentPath: assistantPageContext(pathname, search),
        }),
        signal: controller.signal,
      });
      if (response.status === 429) {
        const retryAfter = Number(response.headers.get('Retry-After'));
        const seconds = retryAfter > 0 ? Math.min(86400, Math.ceil(retryAfter)) : 30;
        setRetryUntil(Date.now() + seconds * 1000);
        const wait = seconds < 60 ? `${seconds} seconds` : `${Math.ceil(seconds / 60)} minutes`;
        setError(`Too many requests. Try again in ${wait}.`);
        return;
      }
      if (!response.ok) {
        throw new Error('Assistant request failed.');
      }
      const answer = parseAnswer(await response.json());
      setMessages([...messages, user, answer].slice(-historyLimit));
      setPrompt('');
    } catch {
      setError('AI Assistance is temporarily unavailable. Your question is ready to retry.');
    } finally {
      window.clearTimeout(timeout);
      request.current = undefined;
      setSendingPrompt('');
      setPending(false);
    }
  };

  const reset = () => {
    if (request.current || readingHistory.current) {
      return;
    }
    setMessages([]);
    setPrompt('');
    setError('');
  };

  const importHistory = async (file: File) => {
    if (request.current || readingHistory.current) {
      return;
    }
    readingHistory.current = true;
    setPending(true);
    try {
      if (file.size > importLimit) {
        throw new Error('Conversation file exceeds the size limit.');
      }
      setMessages(parseHistory(await file.text()));
      setPrompt('');
      setError('');
    } catch {
      setError('Unable to import this AI Assistance conversation file.');
    } finally {
      readingHistory.current = false;
      setPending(false);
    }
  };

  const exportHistory = () => {
    const blob = new Blob([JSON.stringify({ version: 1, messages })], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'pokegobreeze-conversation.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <AssistantContext.Provider
      value={{
        messages,
        prompt,
        setPrompt,
        pending,
        coolingDown,
        sendingPrompt,
        error,
        send,
        reset,
        importHistory,
        exportHistory,
        launcherHidden,
        setLauncherHidden,
      }}
    >
      {children}
    </AssistantContext.Provider>
  );
}
