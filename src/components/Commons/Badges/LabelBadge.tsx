import type { ComponentPropsWithoutRef } from 'react';
import { combineClasses } from '../../../utils/extensions/extension';

const colors = {
  neutral: 'tw-bg-slate-200 tw-text-slate-900',
  info: 'tw-bg-sky-100 tw-text-sky-900',
  accent: 'tw-bg-violet-100 tw-text-violet-900',
  success: 'tw-bg-emerald-100 tw-text-emerald-900',
  warning: 'tw-bg-amber-100 tw-text-amber-900',
  error: 'tw-bg-rose-100 tw-text-rose-900',
};

interface LabelBadgeProps extends ComponentPropsWithoutRef<'span'> {
  tone?: keyof typeof colors;
}

const LabelBadge = ({ children, tone = 'neutral', className, ...props }: LabelBadgeProps) => (
  <span
    {...props}
    className={combineClasses(
      'tw-inline-block tw-max-w-full tw-whitespace-normal tw-rounded-control tw-px-1.5 tw-py-0.5 tw-text-center tw-align-middle tw-text-micro tw-font-bold',
      colors[tone],
      className
    )}
  >
    {children}
  </span>
);

export default LabelBadge;
