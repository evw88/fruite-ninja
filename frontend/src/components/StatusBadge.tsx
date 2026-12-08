import React from 'react';

interface StatusBadgeProps {
  status: string;
  variant?: 'success' | 'danger' | 'warning' | 'info' | 'neutral';
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  variant = 'info',
  size = 'md'
}) => {
  let style = 'bg-blue-500/20 text-blue-400 border-blue-500/40';

  if (variant === 'success' || status.toLowerCase().includes('pass') || status.toLowerCase().includes('safe') || status === 'completed') {
    style = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
  } else if (variant === 'danger' || status.toLowerCase().includes('fail') || status.toLowerCase().includes('unsafe') || status === 'stopped') {
    style = 'bg-rose-500/20 text-rose-400 border-rose-500/40';
  } else if (variant === 'warning' || status === 'running' || status === 'pending') {
    style = 'bg-amber-500/20 text-amber-400 border-amber-500/40';
  } else if (variant === 'neutral' || status === 'idle') {
    style = 'bg-slate-500/20 text-slate-400 border-slate-500/30';
  }

  const sizeClass = size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-xs';

  return (
    <span className={`inline-flex items-center font-mono font-bold uppercase tracking-wider rounded-md border ${sizeClass} ${style}`}>
      {status}
    </span>
  );
};
