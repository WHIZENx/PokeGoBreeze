import React, { useState } from 'react';
import {
  Box,
  Dialog,
  DialogContent,
  DialogTitle,
  Fab,
  IconButton,
  useMediaQuery,
  useTheme,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import OpenInFullIcon from '@mui/icons-material/OpenInFull';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { LinkToTop } from '../Link/LinkToTop';
import { assistantPath, assistantUrl } from './config';
import { useAssistant } from './useAssistant';
import AssistantChat from './AssistantChat';

export default function AssistantLauncher({ pathname }: { pathname: string }) {
  const [open, setOpen] = useState(false);
  const { launcherHidden, setLauncherHidden } = useAssistant();
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('sm'));

  if (!assistantUrl || launcherHidden || pathname === assistantPath) {
    return null;
  }

  return (
    <>
      <Box className="tw-fixed tw-bottom-4 tw-right-4" sx={{ zIndex: 'fab' }}>
        <Fab
          aria-label="Open AI Assistance"
          aria-haspopup="dialog"
          color="primary"
          className="!tw-z-auto"
          onClick={() => setOpen(true)}
        >
          <AutoAwesomeIcon />
        </Fab>
        <IconButton
          aria-label="Hide AI Assistance launcher"
          size="small"
          className="!tw-absolute -tw-right-1 -tw-top-2 tw-z-1 !tw-bg-surface-paper !tw-text-default tw-shadow"
          onClick={() => {
            setOpen(false);
            setLauncherHidden(true);
          }}
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      </Box>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        fullScreen={mobile}
        fullWidth
        maxWidth="xs"
        aria-labelledby="assistant-dialog-title"
        classes={{ container: 'sm1:!tw-items-end sm1:!tw-justify-end' }}
      >
        <DialogTitle
          id="assistant-dialog-title"
          className="tw-flex tw-items-center tw-gap-2 tw-border-0 tw-border-b tw-border-solid tw-border-divider !tw-px-3 !tw-py-2"
        >
          <span className="tw-flex tw-h-9 tw-w-9 tw-shrink-0 tw-items-center tw-justify-center tw-rounded-full tw-bg-surface-selected tw-text-primary">
            <AutoAwesomeIcon fontSize="small" />
          </span>
          <Typography component="span" variant="subtitle1" className="tw-flex-1">
            AI Assistance
          </Typography>
          <IconButton
            aria-label="Open full chat"
            component={LinkToTop}
            to={assistantPath}
            funcOnClick={() => setOpen(false)}
          >
            <OpenInFullIcon fontSize="small" />
          </IconButton>
          <IconButton aria-label="Close AI Assistance" onClick={() => setOpen(false)}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </DialogTitle>
        <DialogContent className="tw-flex tw-min-h-0 tw-flex-col !tw-p-0">
          <div className="tw-flex tw-min-h-0 tw-flex-1 sm1:tw-h-96">
            <AssistantChat compact close={() => setOpen(false)} />
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
