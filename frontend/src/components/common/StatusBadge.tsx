import React from 'react';
import { GlucoseStatus } from '../../types';

interface StatusBadgeProps {
  status: GlucoseStatus | 'low' | 'moderate' | 'high' | string;
  size?: 'sm' | 'md';
}

const statusConfig: Record<string, { label: string; className: string; dot: string }> = {
  very_low: {
    label: 'Very Low',
    className: 'bg-[#f7cfd5] text-[#8f3f4c] dark:bg-red-900/30 dark:text-red-200',
    dot: 'bg-[#c96f72]',
  },
  low: {
    label: 'Low',
    className: 'bg-[#FFF2B2] text-[#806725] dark:bg-yellow-900/30 dark:text-yellow-200',
    dot: 'bg-[#d99a28]',
  },
  normal: {
    label: 'Normal',
    className: 'bg-[#d8eee3] text-[#3f7563] dark:bg-emerald-900/30 dark:text-emerald-200',
    dot: 'bg-[#63b89a]',
  },
  high: {
    label: 'High',
    className: 'bg-[#f7ddd7] text-[#98584f] dark:bg-orange-900/30 dark:text-orange-200',
    dot: 'bg-[#e58b92]',
  },
  very_high: {
    label: 'Very High',
    className: 'bg-[#edc7d5] text-[#88465c] dark:bg-red-900/40 dark:text-red-200',
    dot: 'bg-[#bd718d]',
  },
  moderate: {
    label: 'Moderate',
    className: 'bg-[#FFF2B2] text-[#806725] dark:bg-yellow-900/30 dark:text-yellow-200',
    dot: 'bg-[#d99a28]',
  },
};

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'sm' }) => {
  const config = statusConfig[status] || {
    label: status,
    className: 'bg-[#edf1f2] text-[#65757d]',
    dot: 'bg-[#aebcc2]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-bold rounded-full ${config.className} ${
        size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {config.label}
    </span>
  );
};

export default StatusBadge;
