import { clsx } from 'clsx';

type BadgeVariant =
  | 'active' | 'paused' | 'ended' | 'draft'
  | 'stamp' | 'points'
  | 'success' | 'warning' | 'error' | 'info';

const styles: Record<BadgeVariant, string> = {
  active:  'bg-green-50 text-green-700',
  paused:  'bg-orange-50 text-orange-700',
  ended:   'bg-gray-100 text-gray-500',
  draft:   'bg-gray-50 text-gray-500 border border-gray-200',
  stamp:   'bg-teal-50 text-teal-700',
  points:  'bg-purple-50 text-purple-700',
  success: 'bg-green-50 text-green-700',
  warning: 'bg-amber-50 text-amber-700',
  error:   'bg-red-50 text-red-700',
  info:    'bg-blue-50 text-blue-700',
};

interface BadgeProps {
  variant?:  BadgeVariant;
  children:  React.ReactNode;
  className?: string;
}

export default function Badge({ variant = 'info', children, className }: BadgeProps) {
  return (
    <span className={clsx(
      'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold',
      styles[variant],
      className,
    )}>
      {children}
    </span>
  );
}
