import React, { memo, useEffect, useRef, useState } from 'react';
import { AccordionActions, Box } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MuiAccordion, { AccordionProps } from '@mui/material/Accordion';
import MuiAccordionSummary, { AccordionSummaryProps, accordionSummaryClasses } from '@mui/material/AccordionSummary';
import MuiAccordionDetails from '@mui/material/AccordionDetails';
import { styled } from '@mui/material/styles';
import { AccordionMuiComponent, IIDefaultOptionAccordion } from '../models/component.model';
import { combineClasses, isIncludeList, isNotEmpty, toNumber } from '../../../utils/extensions/extension';
import ButtonMui from '../Buttons/ButtonMui';
import CloseIcon from '@mui/icons-material/Close';

interface IAccordionSummaryProps extends AccordionSummaryProps {
  hideIcon?: boolean;
}

const AccordionComponent = React.forwardRef<HTMLDivElement, AccordionProps>((props, ref) => (
  <MuiAccordion disableGutters elevation={0} square {...props} ref={ref} />
));

AccordionComponent.displayName = 'AccordionComponent';

const Accordion = styled(AccordionComponent)(({ theme }) => ({
  border: `1px solid ${theme.palette.divider}`,
  '&:not(:last-child)': {
    borderBottom: 0,
  },
  '&::before': {
    display: 'none',
  },
}));

const AccordionSummary = styled((props: IAccordionSummaryProps) => {
  const { hideIcon, ...otherProps } = props;
  return <MuiAccordionSummary expandIcon={!hideIcon && <ExpandMoreIcon color="primary" />} {...otherProps} />;
})(({ theme }) => ({
  backgroundColor: 'rgba(0, 0, 0, .03)',
  [`& .${accordionSummaryClasses.content}`]: {
    marginLeft: theme.spacing(1),
  },
  ...theme.applyStyles('dark', {
    backgroundColor: 'rgba(255, 255, 255, .05)',
  }),
}));

const AccordionHeaderActions = styled('div')(({ theme }) => ({
  alignItems: 'center',
  backgroundColor: 'rgba(0, 0, 0, .03)',
  display: 'flex',
  flexShrink: 0,
  gap: theme.spacing(0.5),
  paddingRight: theme.spacing(1),
  transition: theme.transitions.create('background-color'),
  ...theme.applyStyles('dark', {
    backgroundColor: 'rgba(255, 255, 255, .05)',
  }),
}));

const AccordionHeader = ({
  headerActions,
  children,
  ...summaryProps
}: IAccordionSummaryProps & { headerActions: React.ReactNode }) => (
  <div className="tw-flex tw-items-stretch">
    <AccordionSummary {...summaryProps}>{children}</AccordionSummary>
    <AccordionHeaderActions className="accordion-header-actions">{headerActions}</AccordionHeaderActions>
  </div>
);

const AccordionDetails = styled(MuiAccordionDetails)(({ theme }) => ({
  padding: theme.spacing(2),
  borderTop: '1px solid rgba(0, 0, 0, .125)',
}));

const MemoizedAccordionContent = memo(
  <T,>({
    item,
    isShowAction,
    isHiding,
    handleClose,
    index,
  }: {
    item: IIDefaultOptionAccordion<T>;
    isShowAction: boolean | undefined;
    isHiding: boolean;
    handleClose: (value: T | undefined, index: number) => void;
    index: number;
  }) => (
    <>
      <AccordionDetails
        sx={{
          bgcolor: 'background.default',
          ...(item.noPadding ? { p: 0 } : {}),
          ...(item.sxDetails ? item.sxDetails : {}),
        }}
      >
        {item.renderChildren ? item.renderChildren() : item.children}
      </AccordionDetails>
      {(item.footer || isShowAction) && (
        <AccordionActions sx={{ backgroundColor: 'background.paper', ...(item.sxFooter ? item.sxFooter : {}) }}>
          {item.footer ? (
            item.footer
          ) : isShowAction ? (
            <ButtonMui
              variant="outlined"
              label="Close"
              endIcon={<CloseIcon color="error" />}
              onClick={() => (!isHiding ? handleClose(item.value, index) : undefined)}
            />
          ) : null}
        </AccordionActions>
      )}
    </>
  )
);

MemoizedAccordionContent.displayName = 'MemoizedAccordionContent';

const AccordionMui = <T,>(props: AccordionMuiComponent<T>) => {
  const [expanded, setExpanded] = useState<T>();
  const [multiExpanded, setMultiExpanded] = useState<T[]>([]);
  const [storeAccordions, setStoreAccordions] = useState<boolean[]>(() =>
    (props.items ?? []).map((item) => item.value === props.defaultValue)
  );
  const [isHiding, setIsHiding] = useState<boolean>(false);
  const accordionsRef = useRef<(HTMLDivElement | null)[]>([]);

  const clearItems = () => {
    setExpanded(undefined);
    setMultiExpanded([]);
    setStoreAccordions(Array(props.items?.length || 0).fill(false));
  };

  useEffect(() => {
    if (props.alwaysOpen) {
      setMultiExpanded(props.defaultValue ? [props.defaultValue] : []);
    } else {
      setExpanded(props.defaultValue);
    }
  }, [props.defaultValue, props.alwaysOpen]);

  useEffect(() => {
    if (!isNotEmpty(storeAccordions)) {
      clearItems();
    } else {
      setStoreAccordions((prev) => {
        const itemsLength = props.items?.length || 0;
        if (itemsLength > prev.length) {
          return [...prev, ...Array(itemsLength - prev.length).fill(false)];
        } else if (itemsLength < prev.length) {
          return prev.slice(0, itemsLength);
        }
        return prev;
      });
    }
  }, [props.items]);

  useEffect(() => {
    if (props.resetItemOnChange) {
      clearItems();
    }
  }, [props.resetItemOnChange]);

  const closeItem = (panel: T | undefined, index: number) => {
    if (props.alwaysOpen && panel) {
      if (isIncludeList(multiExpanded, panel)) {
        const updatedExpanded = multiExpanded.filter((item) => item !== panel);
        setMultiExpanded(updatedExpanded);
        props.onChange?.(updatedExpanded, index);
      } else {
        const updatedExpanded = [...multiExpanded, panel];
        setMultiExpanded(updatedExpanded);
        props.onChange?.(updatedExpanded, index);
      }
    }
  };

  const hidingAccordion = (index: number) => {
    const accordionRef = accordionsRef.current[index];
    const ref = accordionRef?.querySelector('.MuiCollapse-root') as HTMLDivElement;
    const refSummary = accordionRef?.querySelector('.MuiAccordionSummary-root') as HTMLDivElement;
    if (ref && refSummary) {
      const transitionDuration = toNumber(ref.style.transitionDuration?.replace('ms', '')) + refSummary.offsetHeight;
      setIsHiding(true);
      setTimeout(() => {
        setStoreAccordions((prevState) => {
          const newState = [...prevState];
          newState[index] = false;
          return newState;
        });
        setIsHiding(false);
      }, transitionDuration);
    }
  };

  const setHideAccordion = (index: number) => {
    if (!storeAccordions[index]) {
      if (!props.alwaysOpen) {
        const indexOpen = storeAccordions.findIndex((item, i) => item && i !== index);
        if (indexOpen > -1) {
          hidingAccordion(indexOpen);
        }
      }
      setStoreAccordions((prevState) => {
        const newState = [...prevState];
        newState[index] = true;
        return newState;
      });
    } else {
      hidingAccordion(index);
    }
  };

  const handleChange = (panel: T | undefined, index: number) => (_: React.SyntheticEvent, isExpanded: boolean) => {
    setHideAccordion(index);
    if (props.alwaysOpen) {
      closeItem(panel, index);
    } else {
      const result = isExpanded ? panel : undefined;
      setExpanded(result);
      props.onChange?.(result, index);
    }
  };

  const handleClose = (panel: T | undefined, index: number) => {
    setHideAccordion(index);
    if (props.alwaysOpen) {
      closeItem(panel, index);
    } else {
      setExpanded(undefined);
    }
  };

  const isExpanded = (panel: T | undefined) => {
    return (props.alwaysOpen && isIncludeList(multiExpanded, panel)) || expanded === panel;
  };

  return (
    <Box
      className={combineClasses('tw-w-full tw-overflow-y-auto', props.className)}
      sx={{ maxHeight: props.maxHeight }}
    >
      {props.items?.map((item, index) => (
        <Accordion
          key={index}
          ref={(el) => (accordionsRef.current[index] = el)}
          expanded={isExpanded(item.value)}
          onChange={!isHiding ? handleChange(item.value, index) : undefined}
          sx={{
            p: 0,
            ...(item.bgHeadColor ? { backgroundColor: `${item.bgHeadColor}.main` } : {}),
            ...(isExpanded(item.value)
              ? { backgroundColor: item.bgHeadColor ? `${item.bgHeadColor}.select` : 'background.default' }
              : {}),
            ...(item.sxHeader ? item.sxHeader : {}),
          }}
        >
          {item.headerActions ? (
            <AccordionHeader
              sx={{ minWidth: 0, flex: 1, ...(item.sxSummary ?? {}) }}
              aria-controls={`panel-bh-content-${index}`}
              id={`panel-bh-header-${index}`}
              hideIcon={item.hideIcon}
              headerActions={item.headerActions}
            >
              {item.label}
            </AccordionHeader>
          ) : (
            <AccordionSummary
              sx={item.sxSummary}
              aria-controls={`panel-bh-content-${index}`}
              id={`panel-bh-header-${index}`}
              hideIcon={item.hideIcon}
            >
              {item.label}
            </AccordionSummary>
          )}
          {(item.keepMounted || storeAccordions[index]) && (
            <MemoizedAccordionContent
              item={item}
              isShowAction={props.isShowAction}
              isHiding={isHiding}
              handleClose={() => handleClose(item.value, index)}
              index={index}
            />
          )}
        </Accordion>
      ))}
    </Box>
  );
};

export default AccordionMui;
