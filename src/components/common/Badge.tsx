import React from 'react';

interface BadgeProps {
  status?: string;
  variant?: 'purple' | 'blue' | 'green' | 'red' | 'amber' | 'orange' | 'gray' | 'emerald' | 'rose' | string;
  size?: 'sm' | 'md';
  className?: string;
  children?: React.ReactNode;
}

export default function Badge({ status, variant, size = 'sm', className = '', children }: BadgeProps) {
  let styles = 'glass-inset glass-subtext border-white/15';

  if (variant) {
    switch (variant.toLowerCase()) {
      case 'purple':
        styles = 'glass-tint-purple';
        break;
      case 'blue':
        styles = 'glass-tint-blue';
        break;
      case 'indigo':
        styles = 'glass-tint-indigo';
        break;
      case 'green':
      case 'emerald':
        styles = 'glass-tint-emerald';
        break;
      case 'red':
      case 'rose':
        styles = 'glass-tint-rose';
        break;
      case 'amber':
        styles = 'glass-tint-amber';
        break;
      case 'orange':
        styles = 'glass-tint-orange';
        break;
      case 'gray':
      default:
        styles = 'glass-inset glass-subtext';
    }
  } else {
    const norm = (status || '').toUpperCase().trim();

    if (norm === 'PAID' || norm === 'AVAILABLE' || norm === 'ACTIVE' || norm === 'RESOLVED' || norm === 'APPROVED') {
      styles = 'glass-tint-emerald';
    } else if (norm === 'PENDING' || norm === 'NOTICE_PERIOD' || norm === 'OPEN' || norm === 'HIGH' || norm === 'IMPORTANT') {
      styles = 'glass-tint-amber';
    } else if (norm === 'OVERDUE' || norm === 'EMERGENCY' || norm === 'URGENT' || norm === 'REJECTED') {
      styles = 'glass-tint-rose';
    } else if (norm === 'PARTIALLY_PAID' || norm === 'MEDIUM' || norm === 'NORMAL') {
      styles = 'glass-tint-blue';
    } else if (norm === 'OCCUPIED' || norm === 'IN_PROGRESS') {
      styles = 'glass-tint-indigo';
    } else if (norm === 'LEFT' || norm === 'LOW') {
      styles = 'glass-inset glass-muted';
    }
  }

  const sizeClasses = size === 'sm' ? 'px-2.5 py-0.5 text-[11px]' : 'px-3 py-1 text-xs font-semibold';
  const label = children !== undefined ? children : (status || '').toUpperCase().trim().replace(/_/g, ' ');

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full backdrop-blur-sm ${sizeClasses} ${styles} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-85" />
      {label}
    </span>
  );
}
