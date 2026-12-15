import React, { useEffect, useRef } from 'react';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  IconButton,
  InputBase,
  Paper,
  TextField,
  Typography,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import { LinkToTop } from '../Link/LinkToTop';
import { assistantUrl } from './config';
import { promptLimit, turnId, type AssistantMessage } from './conversation';
import { useAssistant } from './useAssistant';

function Message({
  message,
  compact,
  close,
  index,
}: {
  message: AssistantMessage;
  compact: boolean;
  close?: () => void;
  index?: number;
}) {
  const isUser = message.role === 'user';
  const content = (
    <>
      <Typography variant="subtitle2" className={compact ? 'tw-sr-only' : undefined}>
        {isUser ? 'You' : 'AI Assistance'}
      </Typography>
      <Typography variant={compact ? 'body2' : 'body1'} className="tw-whitespace-pre-wrap tw-break-words">
        {message.text}
      </Typography>
      {message.role === 'assistant' && message.links.length > 0 && (
        <div className="tw-mt-2 tw-flex tw-flex-wrap tw-gap-1">
          {message.links.map(({ path, label }) => (
            <Button key={path} size="small" variant="outlined" component={LinkToTop} to={path} funcOnClick={close}>
              {label}
            </Button>
          ))}
        </div>
      )}
    </>
  );
  const alignment = isUser ? 'tw-self-end' : 'tw-self-start';

  if (compact) {
    return (
      <Box
        data-message-role={message.role}
        className={`tw-w-5/6 tw-min-w-0 tw-max-w-max tw-rounded-2xl tw-px-3 tw-py-2 ${alignment} ${isUser ? 'tw-rounded-br-control tw-bg-primary' : 'tw-rounded-bl-control tw-bg-surface-selected tw-text-foreground-primary'}`}
        sx={isUser ? { color: 'primary.contrastText' } : undefined}
      >
        {content}
      </Box>
    );
  }

  return (
    <Paper
      id={index === undefined ? undefined : turnId(index)}
      tabIndex={index === undefined ? undefined : -1}
      variant="outlined"
      className={`tw-min-w-0 tw-max-w-full tw-p-3 ${alignment}`}
    >
      {content}
    </Paper>
  );
}

export default function AssistantChat({ close, compact = false }: { close?: () => void; compact?: boolean }) {
  const { messages, prompt, setPrompt, pending, coolingDown, sendingPrompt, error, send } = useAssistant();
  const history = useRef<HTMLDivElement>(null);
  const outgoing = compact ? sendingPrompt : '';

  useEffect(() => {
    const panel = history.current;
    if (panel) {
      panel.scrollTop = panel.scrollHeight;
    }
  }, [messages, outgoing]);

  const label = 'Ask about Pokémon or a tool';
  const inputDisabled = pending || !assistantUrl;
  const sendDisabled = inputDisabled || coolingDown || !prompt.trim();
  const sendIcon = pending ? <CircularProgress size={18} aria-label="Waiting for AI Assistance" /> : <SendIcon />;

  return (
    <div className={`tw-flex tw-min-h-0 tw-flex-1 tw-flex-col ${compact ? '' : 'tw-gap-3'}`}>
      {!assistantUrl && <Alert severity="info">AI Assistance is unavailable on this site.</Alert>}
      <div
        ref={history}
        role="log"
        aria-label="Conversation history"
        tabIndex={messages.length > 0 ? 0 : undefined}
        className={`tw-flex tw-min-h-0 tw-flex-1 tw-flex-col tw-overflow-y-auto ${compact ? 'tw-gap-2 tw-p-3' : 'tw-gap-3'}`}
      >
        {messages.map((message, index) => (
          // A conversation is append-only until reset or import replaces the whole list.
          <Message key={index} message={message} compact={compact} close={close} index={index} />
        ))}
        {outgoing && <Message message={{ role: 'user', text: outgoing }} compact={compact} />}
      </div>
      {error && <Alert severity="error">{error}</Alert>}
      <form
        className={
          compact
            ? 'tw-flex tw-shrink-0 tw-items-end tw-gap-2 tw-border-0 tw-border-t tw-border-solid tw-border-divider tw-p-3'
            : 'tw-flex tw-flex-wrap tw-items-end tw-gap-2 sm1:tw-flex-nowrap'
        }
        onSubmit={(event) => {
          event.preventDefault();
          void send();
        }}
      >
        {compact ? (
          <>
            <InputBase
              placeholder={label}
              value={outgoing ? '' : prompt}
              onChange={(event) => setPrompt(event.target.value)}
              multiline
              maxRows={4}
              disabled={inputDisabled}
              inputProps={{ 'aria-label': label, maxLength: promptLimit }}
              className="tw-min-h-10 tw-min-w-0 tw-flex-1 tw-rounded-2xl tw-bg-surface-selected !tw-px-4 !tw-py-2"
            />
            <IconButton aria-label="Send" color="primary" type="submit" disabled={sendDisabled}>
              {sendIcon}
            </IconButton>
          </>
        ) : (
          <>
            <TextField
              label={label}
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              multiline
              minRows={2}
              maxRows={4}
              fullWidth
              disabled={inputDisabled}
              inputProps={{ maxLength: promptLimit }}
            />
            <Button variant="contained" type="submit" disabled={sendDisabled} endIcon={sendIcon}>
              Send
            </Button>
          </>
        )}
      </form>
      {assistantUrl && (
        <Typography variant="caption" color="text.secondary" className={compact ? '!tw-px-3 !tw-pb-2' : undefined}>
          If enabled, Groq or Google Gemini may process short, unresolved questions. Avoid sharing personal information.
        </Typography>
      )}
    </div>
  );
}
