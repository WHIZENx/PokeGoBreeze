import React, { useRef } from 'react';
import { Button, Container, Paper, Typography } from '@mui/material';
import AssistantChat from './AssistantChat';
import { useTitle } from '../../utils/hooks/useTitle';
import { turnId } from './conversation';
import { useAssistant } from './useAssistant';

export default function AssistantPage() {
  useTitle({
    title: 'PokéGO Breeze - AI Assistance',
    description: 'Ask about Pokémon GO data and find the right PokeGoBreeze tool.',
  });
  const input = useRef<HTMLInputElement>(null);
  const { messages, pending, reset, exportHistory, importHistory, launcherHidden, setLauncherHidden } = useAssistant();

  return (
    <Container component="main" maxWidth="lg" className="tw-py-4 sm1:tw-py-8">
      <Typography component="h1" variant="h4" className="!tw-mb-3">
        AI Assistance
      </Typography>
      <Paper variant="outlined" className="tw-flex tw-flex-col tw-gap-4 tw-p-3 sm1:tw-p-5">
        <div className="tw-flex tw-flex-wrap tw-gap-2">
          <Button
            disabled={pending}
            onClick={() => {
              if (
                !messages.length ||
                window.confirm('Start a new conversation? Export your history first if you want to keep it.')
              ) {
                reset();
              }
            }}
          >
            New chat
          </Button>
          <Button onClick={() => input.current?.click()} disabled={pending}>
            Import history
          </Button>
          <input
            ref={input}
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file && (!messages.length || window.confirm('Replace the current conversation with this file?'))) {
                void importHistory(file);
              }
            }}
          />
          <Button onClick={exportHistory} disabled={!messages.length}>
            Export history
          </Button>
          {launcherHidden && <Button onClick={() => setLauncherHidden(false)}>Show launcher</Button>}
        </div>
        <div className="tw-flex tw-flex-col tw-gap-3 md:tw-flex-row">
          <Paper
            component="aside"
            variant="outlined"
            aria-labelledby="assistant-session-heading"
            className="tw-flex tw-min-w-0 tw-flex-col tw-gap-2 tw-p-3 md:tw-w-sidebar md:tw-shrink-0"
          >
            <Typography id="assistant-session-heading" component="h2" variant="subtitle1">
              Session history
            </Typography>
            {messages.length ? (
              <ul className="tw-m-0 tw-flex tw-max-h-32 tw-list-none tw-flex-col tw-overflow-y-auto tw-p-0 md:tw-max-h-dialog">
                {messages.map(
                  (message, index) =>
                    message.role === 'user' && (
                      <li key={turnId(index)} className="tw-min-w-0">
                        <Button
                          size="small"
                          className="tw-w-full !tw-justify-start !tw-text-left"
                          onClick={() => {
                            const turn = document.getElementById(turnId(index));
                            turn?.focus({ preventScroll: true });
                            turn?.scrollIntoView({ block: 'nearest' });
                          }}
                        >
                          <span className="tw-truncate">{message.text}</span>
                        </Button>
                      </li>
                    )
                )}
              </ul>
            ) : (
              <Typography variant="body2" color="text.secondary">
                No questions in this session yet.
              </Typography>
            )}
          </Paper>
          <div className="tw-flex tw-h-results-panel tw-max-h-overlay tw-min-h-panel tw-min-w-0 tw-flex-1">
            <AssistantChat />
          </div>
        </div>
        <Typography variant="body2" color="text.secondary">
          History stays in this tab until you reload. Search by an English Pokémon name, Pokédex number, move name, or
          tool.
        </Typography>
      </Paper>
    </Container>
  );
}
